import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import multer from 'multer';
import {
  getUserById,
  hashPassword,
  requireAuth,
  requireRole,
  SESSION_COOKIE,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
  type UserRole,
} from './auth.ts';
import { db, initSchema, UPLOADS_DIR } from './db.ts';
import {
  APTITUDE_QUESTIONS,
  computeOpportunityMatch,
  evaluateAssessment,
  extractSkillsFromText,
  generateAssistantReplyAsync,
  getSkillQuizQuestions,
  gradeSkillQuiz,
  PROFICIENCY_SCORE_MAP,
  SKILL_CATEGORIES,
  TARGET_ROLE_BLUEPRINTS,
  analyzeSkillGapWithAI,
  type StudentSkillRow,
} from './engine.ts';
import { seedDatabaseIfEmpty } from './seed.ts';

initSchema();
seedDatabaseIfEmpty();

export const app = express();
const PORT = Number(process.env.PORT || 3001);

app.set('trust proxy', 1);

if (process.env.NODE_ENV === 'production' && !process.env.AIC_SESSION_SECRET) {
  console.warn('Warning: AIC_SESSION_SECRET is not set in production environment.');
}

const ALLOWED_ORIGINS = new Set(
  (process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:3001')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)
);

app.use((req, res, next) => {
  const origin = req.headers.origin?.replace(/\/+$/, '');
  if (origin && (ALLOWED_ORIGINS.has(origin) || process.env.NODE_ENV !== 'production')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

const ALLOWED_DOC_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt', '.md', '.csv', '.doc', '.docx']);
const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_DOC_EXTS.has(ext)) {
      cb(new Error('Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, TXT, MD, CSV, DOC, DOCX'));
      return;
    }
    cb(null, true);
  },
});

const photoUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
      cb(new Error('Profile photo must be PNG, JPG, or WEBP'));
      return;
    }
    cb(null, true);
  },
});

const authBuckets = new Map<string, number[]>();
function rateLimitAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const key = req.ip || 'local';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const recent = (authBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 40) {
    res.status(429).json({ error: 'Too many authentication attempts. Please try again later.' });
    return;
  }
  recent.push(now);
  authBuckets.set(key, recent);
  next();
}

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getLatestAssessment(userId: number) {
  const row = db
    .prepare('SELECT * FROM assessments WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(userId) as
    | {
        id: number;
        user_id: number;
        technical_scores: string;
        soft_scores: string;
        aptitude_score: number;
        aptitude_total: number;
        aptitude_answers: string;
        career_interests: string;
        duration_seconds: number;
        overall_readiness: number;
        strengths: string;
        skill_gaps: string;
        recommended_roles: string;
        ai_recommendations: string;
        completed_at: string;
      }
    | undefined;

  if (!row) return null;

  return {
    id: row.id,
    userId: row.user_id,
    technicalScores: parseJson<Record<string, number>>(row.technical_scores, {}),
    softScores: parseJson<Record<string, number>>(row.soft_scores, {}),
    aptitudeScore: row.aptitude_score,
    aptitudeTotal: row.aptitude_total,
    aptitudeAnswers: parseJson<Record<string, number>>(row.aptitude_answers, {}),
    careerInterests: parseJson<string[]>(row.career_interests, []),
    durationSeconds: row.duration_seconds,
    overallReadiness: row.overall_readiness,
    strengths: parseJson<Array<{ skill: string; score: number; benchmark: number; category: string }>>(row.strengths, []),
    skillGaps: parseJson<
      Array<{ skill: string; score: number; benchmark: number; gap: number; priority: string; category: string }>
    >(row.skill_gaps, []),
    recommendedRoles: parseJson<
      Array<{
        role: string;
        industry: string;
        compatibility: number;
        salaryRange: string;
        demandGrowth: string;
        matchedSkills: string[];
        missingSkills: string[];
      }>
    >(row.recommended_roles, []),
    aiRecommendations: parseJson<Array<{ title: string; impact: string; timeframe: string; action: string }>>(
      row.ai_recommendations,
      []
    ),
    completedAt: row.completed_at,
  };
}

function getSkillBenchmarks() {
  const rows = db
    .prepare('SELECT name, category, industry_demand as demand, benchmark_score as benchmark FROM skills_catalog')
    .all() as Array<{ name: string; category: 'technical' | 'soft'; demand: number; benchmark: number }>;
  return rows;
}

function setSessionCookie(res: express.Response, userId: number): string {
  const token = signSessionToken(userId);
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  return token;
}

// Health
app.get('/api/health', (_req, res) => {
  try {
    db.prepare('SELECT 1').get();
    res.json({ ok: true, service: 'career-match-ai', db: 'sqlite', time: new Date().toISOString() });
  } catch {
    res.status(500).json({ ok: false, service: 'career-match-ai', db: 'error' });
  }
});

// Auth routes
app.post('/api/auth/login', rateLimitAuth, (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email.trim().toLowerCase()) as
    | { id: number; password_hash: string }
    | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  const user = getUserById(row.id);
  const token = setSessionCookie(res, row.id);
  res.json({ user, token });
});

app.post('/api/auth/demo', (req, res) => {
  const { role } = req.body as { role?: UserRole };
  const demoEmails: Record<UserRole, string> = {
    student: 'student@aic.edu',
    academician: 'faculty@aic.edu',
    industry: 'industry@aic.edu',
    institution: 'institution@aic.edu',
  };
  const targetEmail = role ? demoEmails[role] : undefined;
  if (!targetEmail) {
    res.status(400).json({ error: 'Invalid demo role' });
    return;
  }
  const row = db.prepare('SELECT id FROM users WHERE email = ?').get(targetEmail) as { id: number } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Demo user not found' });
    return;
  }
  const user = getUserById(row.id);
  const token = setSessionCookie(res, row.id);
  res.json({ user, token });
});

app.post('/api/auth/register', rateLimitAuth, (req, res) => {
  const { name, email, password, role, organization, department, branch } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
    organization?: string;
    department?: string;
    branch?: string;
  };
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required' });
    return;
  }
  const validRoles: UserRole[] = ['student', 'academician', 'industry', 'institution'];
  const assignedRole: UserRole = role && validRoles.includes(role) ? role : 'student';
  const normalizedEmail = email.trim().toLowerCase();

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, organization, department, branch, graduation_year, cgpa, title, avatar_initials)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name.trim(),
      normalizedEmail,
      hashPassword(password),
      assignedRole,
      organization?.trim() || 'Partner Institution',
      department?.trim() || 'Engineering',
      branch?.trim() || 'Computer Science & Engineering',
      assignedRole === 'student' ? 2027 : null,
      assignedRole === 'student' ? 8.0 : null,
      assignedRole === 'student'
        ? 'Undergraduate Candidate'
        : assignedRole === 'academician'
          ? 'Faculty Researcher'
          : assignedRole === 'industry'
            ? 'Talent & Partnerships'
            : 'Academic Administrator',
      initials || 'AC'
    );

  const userId = Number(result.lastInsertRowid);
  const user = getUserById(userId);
  const token = setSessionCookie(res, userId);
  res.status(201).json({ user, token });
});

app.post('/api/auth/logout', (_req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(SESSION_COOKIE, {
    path: '/',
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
  });
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

app.get('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const body = req.body as Partial<{
    name: string;
    organization: string;
    department: string;
    branch: string;
    graduation_year: number | null;
    cgpa: number | null;
    title: string;
    bio: string;
    location: string;
    theme_preference: 'dark' | 'light';
    phone: string;
    linkedin_url: string;
    github_url: string;
    photo_url: string;
    university: string;
    degree: string;
    current_year: string;
    semester: string;
    career_interests: string[];
    preferred_roles: string[];
    preferred_industries: string[];
    preferred_location: string;
    career_objective: string;
  }>;

  if (body.cgpa !== undefined && body.cgpa !== null && (Number.isNaN(Number(body.cgpa)) || Number(body.cgpa) < 0 || Number(body.cgpa) > 10)) {
    res.status(400).json({ error: 'CGPA must be between 0 and 10' });
    return;
  }

  const updatedName = body.name?.trim() || user.name;
  const initials = updatedName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const toJsonArr = (val: unknown, fallback: string[]) =>
    Array.isArray(val) ? JSON.stringify(val.map((x) => String(x).trim()).filter(Boolean)) : JSON.stringify(fallback);

  db.prepare(
    `UPDATE users
     SET name = ?, organization = ?, department = ?, branch = ?, graduation_year = ?, cgpa = ?,
         title = ?, bio = ?, location = ?, avatar_initials = ?, theme_preference = ?,
         phone = ?, linkedin_url = ?, github_url = ?, photo_url = ?, university = ?, degree = ?,
         current_year = ?, semester = ?, career_interests = ?, preferred_roles = ?,
         preferred_industries = ?, preferred_location = ?, career_objective = ?
     WHERE id = ?`
  ).run(
    updatedName,
    body.organization ?? user.organization,
    body.department ?? user.department,
    body.branch ?? user.branch,
    body.graduation_year !== undefined ? body.graduation_year : user.graduation_year,
    body.cgpa !== undefined ? body.cgpa : user.cgpa,
    body.title ?? user.title,
    body.bio ?? user.bio,
    body.location ?? user.location,
    initials || user.avatar_initials,
    body.theme_preference === 'light' || body.theme_preference === 'dark'
      ? body.theme_preference
      : user.theme_preference,
    body.phone ?? user.phone,
    body.linkedin_url ?? user.linkedin_url,
    body.github_url ?? user.github_url,
    body.photo_url ?? user.photo_url,
    body.university ?? user.university,
    body.degree ?? user.degree,
    body.current_year ?? user.current_year,
    body.semester ?? user.semester,
    toJsonArr(body.career_interests, user.career_interests),
    toJsonArr(body.preferred_roles, user.preferred_roles),
    toJsonArr(body.preferred_industries, user.preferred_industries),
    body.preferred_location ?? user.preferred_location,
    body.career_objective ?? user.career_objective,
    user.id
  );

  res.json({ user: getUserById(user.id) });
});

app.post('/api/profile/photo', requireAuth, photoUpload.single('photo'), (req: AuthenticatedRequest, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Please choose an image file' });
    return;
  }
  const photoUrl = `/api/profile/photo/${req.user!.id}?v=${Date.now()}`;
  db.prepare('UPDATE users SET photo_url = ? WHERE id = ?').run(
    `${photoUrl}&file=${encodeURIComponent(file.filename)}`,
    req.user!.id
  );
  res.json({ photo_url: photoUrl, user: getUserById(req.user!.id) });
});

app.get('/api/profile/photo/:userId', requireAuth, (req, res) => {
  const targetUserId = Number(req.params.userId);
  const row = db.prepare('SELECT photo_url FROM users WHERE id = ?').get(targetUserId) as
    | { photo_url: string }
    | undefined;
  if (!row || !row.photo_url) {
    res.status(404).end();
    return;
  }
  const match = /[?&]file=([^&]+)/.exec(row.photo_url);
  const fname = match ? decodeURIComponent(match[1]) : '';
  if (!fname) {
    res.status(404).end();
    return;
  }
  const safePath = path.resolve(UPLOADS_DIR, path.basename(fname));
  if (!fs.existsSync(safePath)) {
    res.status(404).end();
    return;
  }
  res.sendFile(safePath);
});

// Notifications
app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20')
    .all(req.user!.id);
  res.json({ notifications: rows });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});

// Global search
app.get('/api/search', requireAuth, (req: AuthenticatedRequest, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    res.json({ results: [] });
    return;
  }
  const like = `%${q}%`;
  const opps = db
    .prepare(
      `SELECT id, title, company_name as subtitle, kind as category, 'opportunities' as tab
       FROM opportunities WHERE title LIKE ? OR company_name LIKE ? OR required_skills LIKE ? LIMIT 5`
    )
    .all(like, like, like) as Array<{ id: number; title: string; subtitle: string; category: string; tab: string }>;

  const progs = db
    .prepare(
      `SELECT id, title, provider_name as subtitle, type as category, 'programs' as tab
       FROM learning_programs WHERE title LIKE ? OR provider_name LIKE ? OR target_skills LIKE ? LIMIT 4`
    )
    .all(like, like, like) as Array<{ id: number; title: string; subtitle: string; category: string; tab: string }>;

  const collabs = db
    .prepare(
      `SELECT id, title, host_org as subtitle, kind as category, 'collaboration' as tab
       FROM collaborations WHERE title LIKE ? OR host_org LIKE ? LIMIT 4`
    )
    .all(like, like) as Array<{ id: number; title: string; subtitle: string; category: string; tab: string }>;

  res.json({ results: [...opps, ...progs, ...collabs] });
});

// Skills & Assessments
app.get('/api/skills/catalog', requireAuth, (_req, res) => {
  const skills = db.prepare('SELECT * FROM skills_catalog ORDER BY category ASC, industry_demand DESC').all();
  const safeQuestions = APTITUDE_QUESTIONS.map(({ id, category, question, options }) => ({
    id,
    category,
    question,
    options,
  }));
  res.json({ skills, aptitudeQuestions: safeQuestions });
});

app.get('/api/assessments/latest', requireAuth, (req: AuthenticatedRequest, res) => {
  const assessment = getLatestAssessment(req.user!.id);
  res.json({ assessment });
});

app.post('/api/assessments', requireAuth, (req: AuthenticatedRequest, res) => {
  const { technicalScores, softScores, aptitudeAnswers, careerInterests, durationSeconds } = req.body as {
    technicalScores?: Record<string, number>;
    softScores?: Record<string, number>;
    aptitudeAnswers?: Record<string, number>;
    careerInterests?: string[];
    durationSeconds?: number;
  };

  if (!technicalScores || !softScores) {
    res.status(400).json({ error: 'Technical and soft skill evaluations are required' });
    return;
  }

  const benchmarks = getSkillBenchmarks();
  const evaluated = evaluateAssessment(
    technicalScores,
    softScores,
    aptitudeAnswers || {},
    benchmarks,
    careerInterests || []
  );

  db.prepare(
    `INSERT INTO assessments (
      user_id, technical_scores, soft_scores, aptitude_score, aptitude_total,
      aptitude_answers, career_interests, duration_seconds, overall_readiness,
      strengths, skill_gaps, recommended_roles, ai_recommendations
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    req.user!.id,
    JSON.stringify(technicalScores),
    JSON.stringify(softScores),
    evaluated.aptitudeScore,
    evaluated.aptitudeTotal,
    JSON.stringify(aptitudeAnswers || {}),
    JSON.stringify(careerInterests || []),
    durationSeconds || 0,
    evaluated.overallReadiness,
    JSON.stringify(evaluated.strengths),
    JSON.stringify(evaluated.skillGaps),
    JSON.stringify(evaluated.recommendedRoles),
    JSON.stringify(evaluated.aiRecommendations)
  );

  // Upgrade matching Self-declared student_skills to 'Assessment verified' when score >= 70
  const combinedScores: Record<string, number> = { ...technicalScores, ...softScores };
  const studentSkills = db
    .prepare('SELECT id, name, category, verification_status FROM student_skills WHERE user_id = ?')
    .all(req.user!.id) as Array<{ id: number; name: string; category: string; verification_status: string }>;

  let verifiedUpdatedCount = 0;
  for (const sk of studentSkills) {
    if (sk.verification_status === 'Certificate verified') continue;
    const skLower = sk.name.toLowerCase();
    const catLower = sk.category.toLowerCase();
    let matchedScore = 0;
    for (const [evalName, val] of Object.entries(combinedScores)) {
      const eLower = evalName.toLowerCase();
      if (
        eLower.includes(skLower) ||
        skLower.includes(eLower.split('&')[0].trim()) ||
        (catLower.includes('web') && (eLower.includes('react') || eLower.includes('node'))) ||
        (catLower.includes('database') && eLower.includes('sql')) ||
        (catLower.includes('cloud') && eLower.includes('cloud')) ||
        (catLower.includes('artificial intelligence') && eLower.includes('ai')) ||
        (catLower.includes('generative ai') && eLower.includes('ai')) ||
        (catLower.includes('cybersecurity') && eLower.includes('cybersecurity')) ||
        (catLower.includes('programming') && (eLower.includes('python') || eLower.includes('typescript'))) ||
        (catLower.includes('soft') && (eLower.includes('communication') || eLower.includes('teamwork') || eLower.includes('problem')))
      ) {
        matchedScore = Math.max(matchedScore, val);
      }
    }
    if (matchedScore >= 70 && evaluated.aptitudeScore >= 3) {
      db.prepare(
        `UPDATE student_skills
         SET verification_status = 'Assessment verified',
             verification_note = ?,
             verified_by = 'Career Match AI Assessment',
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(`Verified via Skill Assessment (${matchedScore}% score)`, sk.id, req.user!.id);
      verifiedUpdatedCount += 1;
    }
  }

  db.prepare(
    `INSERT INTO notifications (user_id, title, message, type, link_tab)
     VALUES (?, ?, ?, 'success', 'recommendations')`
  ).run(
    req.user!.id,
    `Skill Profile Updated — ${evaluated.overallReadiness}% Readiness`,
    `Top match: ${evaluated.recommendedRoles[0]?.role ?? 'Software Engineer'} (${evaluated.recommendedRoles[0]?.compatibility ?? 80}% compatibility).`
  );

  res.status(201).json({ assessment: getLatestAssessment(req.user!.id), verifiedUpdatedCount });
});

// My Skills & Skill Verification APIs
app.get('/api/skills', requireAuth, (req: AuthenticatedRequest, res) => {
  const category = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();

  const rows = db
    .prepare(
      `SELECT s.*, d.file_name as certificate_file_name, d.title as certificate_title
       FROM student_skills s
       LEFT JOIN documents d ON d.id = s.certificate_doc_id
       WHERE s.user_id = ?
       ORDER BY s.id DESC`
    )
    .all(req.user!.id) as unknown as Array<
    StudentSkillRow & { certificate_file_name?: string; certificate_title?: string }
  >;

  const filtered = rows.filter((r) => {
    if (category && category !== 'All' && r.category !== category) return false;
    if (q && !r.name.toLowerCase().includes(q) && !r.category.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  res.json({ skills: filtered, categories: SKILL_CATEGORIES });
});

app.post('/api/skills', requireAuth, (req: AuthenticatedRequest, res) => {
  const { name, category, proficiency_level, experience_duration, description } = req.body as {
    name?: string;
    category?: string;
    proficiency_level?: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
    experience_duration?: string;
    description?: string;
  };

  if (!name?.trim() || !category?.trim()) {
    res.status(400).json({ error: 'Skill name and category are required' });
    return;
  }

  const validLevel =
    proficiency_level && proficiency_level in PROFICIENCY_SCORE_MAP ? proficiency_level : 'Beginner';
  const score = PROFICIENCY_SCORE_MAP[validLevel];

  const dup = db
    .prepare('SELECT id FROM student_skills WHERE user_id = ? AND lower(name) = lower(?)')
    .get(req.user!.id, name.trim());
  if (dup) {
    res.status(409).json({ error: 'You already added this skill' });
    return;
  }

  // Never allow manually added skills to start as verified
  const result = db
    .prepare(
      `INSERT INTO student_skills (
        user_id, name, category, proficiency_level, proficiency_score,
        experience_duration, description, verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Self-declared')`
    )
    .run(
      req.user!.id,
      name.trim(),
      category.trim(),
      validLevel,
      score,
      experience_duration?.trim() || 'Less than 6 months',
      description?.trim() || ''
    );

  const created = db.prepare('SELECT * FROM student_skills WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ skill: created });
});

app.patch('/api/skills/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const skillId = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM student_skills WHERE id = ? AND user_id = ?')
    .get(skillId, req.user!.id) as StudentSkillRow | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Skill not found or access denied' });
    return;
  }

  const { name, category, proficiency_level, experience_duration, description } = req.body as Partial<{
    name: string;
    category: string;
    proficiency_level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
    experience_duration: string;
    description: string;
  }>;

  const nextLevel =
    proficiency_level && proficiency_level in PROFICIENCY_SCORE_MAP ? proficiency_level : existing.proficiency_level;
  const nextScore = PROFICIENCY_SCORE_MAP[nextLevel];

  db.prepare(
    `UPDATE student_skills
     SET name = ?, category = ?, proficiency_level = ?, proficiency_score = ?,
         experience_duration = ?, description = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  ).run(
    name?.trim() || existing.name,
    category?.trim() || existing.category,
    nextLevel,
    nextScore,
    experience_duration !== undefined ? experience_duration.trim() : existing.experience_duration,
    description !== undefined ? description.trim() : existing.description,
    skillId,
    req.user!.id
  );

  const updated = db.prepare('SELECT * FROM student_skills WHERE id = ?').get(skillId);
  res.json({ skill: updated });
});

app.delete('/api/skills/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const skillId = Number(req.params.id);
  const info = db.prepare('DELETE FROM student_skills WHERE id = ? AND user_id = ?').run(skillId, req.user!.id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Skill not found or access denied' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/skills/:id/submit-certificate', requireAuth, upload.single('file'), (req: AuthenticatedRequest, res) => {
  const skillId = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM student_skills WHERE id = ? AND user_id = ?')
    .get(skillId, req.user!.id) as StudentSkillRow | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Skill not found or access denied' });
    return;
  }
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Please upload a certificate file for verification' });
    return;
  }

  const { title, issuer } = req.body as { title?: string; issuer?: string };
  const docTitle = title?.trim() || `${existing.name} Certificate`;

  const docRes = db
    .prepare(
      `INSERT INTO documents (user_id, doc_type, title, file_name, mime_type, file_size, storage_path, verified)
       VALUES (?, 'certificate', ?, ?, ?, ?, ?, 0)`
    )
    .run(
      req.user!.id,
      docTitle,
      file.originalname,
      file.mimetype || 'application/octet-stream',
      file.size,
      file.filename
    );

  const docId = Number(docRes.lastInsertRowid);
  db.prepare(
    `UPDATE student_skills
     SET verification_status = 'Pending review',
         verification_note = ?,
         certificate_doc_id = ?,
         updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  ).run(
    `Certificate "${docTitle}" (${issuer?.trim() || 'Uploaded'}) awaiting institution review.`,
    docId,
    skillId,
    req.user!.id
  );

  // Notify institution admins
  const admins = db.prepare("SELECT id FROM users WHERE role = 'institution'").all() as Array<{ id: number }>;
  for (const adm of admins) {
    db.prepare(
      `INSERT INTO notifications (user_id, title, message, type, link_tab)
       VALUES (?, ?, ?, 'warning', 'documents')`
    ).run(
      adm.id,
      `Skill Certificate Pending Review — ${existing.name}`,
      `${req.user!.name} submitted "${docTitle}" for skill verification.`
    );
  }

  const updated = db.prepare('SELECT * FROM student_skills WHERE id = ?').get(skillId);
  res.json({ skill: updated });
});

app.get('/api/skills/verification-queue', requireAuth, requireRole('institution', 'industry'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, u.name as student_name, u.email as student_email, u.branch as student_branch,
              d.title as certificate_title, d.file_name as certificate_file_name
       FROM student_skills s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN documents d ON d.id = s.certificate_doc_id
       WHERE s.verification_status = 'Pending review'
       ORDER BY s.updated_at DESC`
    )
    .all();
  res.json({ queue: rows });
});

app.patch('/api/skills/:id/review', requireAuth, requireRole('institution', 'industry'), (req: AuthenticatedRequest, res) => {
  const skillId = Number(req.params.id);
  const { decision, note } = req.body as { decision?: 'approve' | 'reject'; note?: string };
  const existing = db.prepare('SELECT * FROM student_skills WHERE id = ?').get(skillId) as StudentSkillRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Skill submission not found' });
    return;
  }

  if (decision === 'approve') {
    const reviewer = `${req.user!.name} (${req.user!.organization || req.user!.role})`;
    db.prepare(
      `UPDATE student_skills
       SET verification_status = 'Certificate verified',
           verification_note = ?,
           verified_by = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(note?.trim() || `Certificate verified by ${reviewer}`, reviewer, skillId);

    if (existing.certificate_doc_id) {
      db.prepare('UPDATE documents SET verified = 1, verified_by = ? WHERE id = ?').run(
        reviewer,
        existing.certificate_doc_id
      );
    }

    db.prepare(
      `INSERT INTO notifications (user_id, title, message, type, link_tab)
       VALUES (?, ?, ?, 'success', 'skills')`
    ).run(
      existing.user_id,
      `Skill Verified — ${existing.name}`,
      `Your certificate for ${existing.name} was approved by ${reviewer}.`
    );
  } else {
    db.prepare(
      `UPDATE student_skills
       SET verification_status = 'Self-declared',
           verification_note = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(note?.trim() || 'Certificate review returned: please upload an official verifiable credential.', skillId);
  }

  res.json({ ok: true });
});

app.get('/api/skills/:id/quiz', requireAuth, (req: AuthenticatedRequest, res) => {
  const skillId = Number(req.params.id);
  const existing = db
    .prepare('SELECT id, name, category FROM student_skills WHERE id = ? AND user_id = ?')
    .get(skillId, req.user!.id) as { id: number; name: string; category: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Skill not found or access denied' });
    return;
  }
  res.json({
    skillId: existing.id,
    skillName: existing.name,
    questions: getSkillQuizQuestions(existing.name, existing.category),
  });
});

app.post('/api/skills/:id/verify-quiz', requireAuth, (req: AuthenticatedRequest, res) => {
  const skillId = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM student_skills WHERE id = ? AND user_id = ?')
    .get(skillId, req.user!.id) as StudentSkillRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Skill not found or access denied' });
    return;
  }

  const { answers } = req.body as { answers?: Record<string, number> };
  const result = gradeSkillQuiz(existing.name, existing.category, answers || {});

  if (result.passed && existing.verification_status !== 'Certificate verified') {
    db.prepare(
      `UPDATE student_skills
       SET verification_status = 'Assessment verified',
           verification_note = ?,
           verified_by = 'Career Match AI Skill Quiz',
           updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`
    ).run(`Passed skill verification quiz (${result.correctCount}/${result.total}, ${result.scorePercent}%)`, skillId, req.user!.id);
  }

  const updated = db.prepare('SELECT * FROM student_skills WHERE id = ?').get(skillId);
  res.json({ ...result, skill: updated });
});

// AI Skill Gap Analysis APIs
app.get('/api/skill-gap/roles', requireAuth, (_req, res) => {
  res.json({
    roles: TARGET_ROLE_BLUEPRINTS.map((b) => ({
      role: b.role,
      summary: b.summary,
      avgSalary: b.avgSalary,
      demandTrend: b.demandTrend,
      requiredCount: b.requirements.length,
    })),
  });
});

app.get('/api/skill-gap/latest', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare('SELECT * FROM skill_gap_reports WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(req.user!.id) as { report_json: string; created_at: string } | undefined;
  if (!row) {
    res.json({ report: null });
    return;
  }
  res.json({ report: { ...parseJson(row.report_json, {}), generatedAt: row.created_at } });
});

app.post('/api/skill-gap/analyze', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const { targetRole } = req.body as { targetRole?: string };
  const chosenRole = targetRole?.trim() || user.preferred_roles[0] || 'Full Stack Developer';

  const studentSkills = db
    .prepare('SELECT * FROM student_skills WHERE user_id = ? ORDER BY proficiency_score DESC')
    .all(user.id) as unknown as StudentSkillRow[];

  const assessment = getLatestAssessment(user.id);
  const assessmentScores = assessment ? { ...assessment.technicalScores, ...assessment.softScores } : {};

  const programs = (
    db.prepare('SELECT title, provider_name, duration, target_skills FROM learning_programs ORDER BY id DESC').all() as Array<{
      title: string;
      provider_name: string;
      duration: string;
      target_skills: string;
    }>
  ).map((p) => ({
    ...p,
    target_skills: parseJson<string[]>(p.target_skills, []),
  }));

  const report = await analyzeSkillGapWithAI({
    user,
    targetRole: chosenRole,
    studentSkills,
    assessmentScores,
    availablePrograms: programs,
  });

  db.prepare(
    `INSERT INTO skill_gap_reports (user_id, target_role, readiness_score, ai_provider, report_json)
     VALUES (?, ?, ?, ?, ?)`
  ).run(user.id, report.targetRole, report.roleReadiness, report.aiProvider, JSON.stringify(report));

  res.status(201).json({ report: { ...report, generatedAt: new Date().toISOString() } });
});

// Opportunities
app.get('/api/opportunities', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const assessment = getLatestAssessment(user.id);
  const combinedScores: Record<string, number> = assessment
    ? { ...assessment.technicalScores, ...assessment.softScores }
    : {};
  const readiness = assessment?.overallReadiness ?? 60;

  const rows = db
    .prepare(
      `SELECT o.*,
        (SELECT COUNT(*) FROM applications a WHERE a.opportunity_id = o.id) as applicant_count
       FROM opportunities o
       ORDER BY o.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const savedSet = new Set(
    (
      db.prepare('SELECT opportunity_id FROM saved_opportunities WHERE user_id = ?').all(user.id) as Array<{
        opportunity_id: number;
      }>
    ).map((r) => r.opportunity_id)
  );

  const appMap = new Map(
    (
      db
        .prepare('SELECT opportunity_id, status FROM applications WHERE student_id = ?')
        .all(user.id) as Array<{ opportunity_id: number; status: string }>
    ).map((r) => [r.opportunity_id, r.status])
  );

  const opportunities = rows.map((row) => {
    const reqSkills = parseJson<string[]>(row.required_skills as string, []);
    const match = computeOpportunityMatch(
      reqSkills,
      Number(row.min_readiness),
      Number(row.min_cgpa),
      combinedScores,
      readiness,
      user.cgpa
    );
    return {
      ...row,
      required_skills: reqSkills,
      responsibilities: parseJson<string[]>(row.responsibilities as string, []),
      matchScore: match.matchScore,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      eligible: match.eligible,
      saved: savedSet.has(Number(row.id)),
      applicationStatus: appMap.get(Number(row.id)) || null,
    };
  });

  res.json({ opportunities });
});

app.post('/api/opportunities', requireAuth, requireRole('industry', 'institution'), (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const body = req.body as {
    kind: 'internship' | 'project' | 'apprenticeship' | 'placement';
    title: string;
    company_name?: string;
    company_domain?: string;
    location: string;
    work_mode: 'Remote' | 'Hybrid' | 'On-site';
    compensation: string;
    duration: string;
    min_readiness?: number;
    min_cgpa?: number;
    eligibility_criteria?: string;
    required_skills: string[];
    description: string;
    responsibilities?: string[];
    deadline: string;
  };

  if (!body.title?.trim() || !body.description?.trim() || !body.kind) {
    res.status(400).json({ error: 'Title, kind, and description are required' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO opportunities (
        company_id, kind, title, company_name, company_domain, location, work_mode,
        compensation, duration, min_readiness, min_cgpa, eligibility_criteria,
        required_skills, description, responsibilities, deadline
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      body.kind,
      body.title.trim(),
      body.company_name?.trim() || user.organization || 'Partner Enterprise',
      body.company_domain?.trim() || 'Technology',
      body.location?.trim() || 'Remote',
      body.work_mode || 'Hybrid',
      body.compensation?.trim() || 'Competitive',
      body.duration?.trim() || '6 Months',
      Number(body.min_readiness ?? 65),
      Number(body.min_cgpa ?? 7.0),
      body.eligibility_criteria?.trim() || 'Open to eligible pre-final/final year students',
      JSON.stringify(body.required_skills || []),
      body.description.trim(),
      JSON.stringify(body.responsibilities || []),
      body.deadline || '2027-02-15'
    );

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.post('/api/opportunities/:id/save', requireAuth, (req: AuthenticatedRequest, res) => {
  const oppId = Number(req.params.id);
  const existing = db
    .prepare('SELECT id FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?')
    .get(req.user!.id, oppId) as { id: number } | undefined;

  if (existing) {
    db.prepare('DELETE FROM saved_opportunities WHERE id = ?').run(existing.id);
    res.json({ saved: false });
  } else {
    db.prepare('INSERT INTO saved_opportunities (user_id, opportunity_id) VALUES (?, ?)').run(req.user!.id, oppId);
    res.json({ saved: true });
  }
});

app.post('/api/opportunities/:id/apply', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
  const oppId = Number(req.params.id);
  const user = req.user!;
  const { coverNote, resumeDocId } = req.body as { coverNote?: string; resumeDocId?: number | null };

  const opp = db.prepare('SELECT * FROM opportunities WHERE id = ?').get(oppId) as
    | { id: number; title: string; company_id: number; required_skills: string; min_readiness: number; min_cgpa: number }
    | undefined;
  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found' });
    return;
  }

  const already = db
    .prepare('SELECT id FROM applications WHERE opportunity_id = ? AND student_id = ?')
    .get(oppId, user.id);
  if (already) {
    res.status(409).json({ error: 'You have already applied to this opportunity' });
    return;
  }

  const assessment = getLatestAssessment(user.id);
  const scores = assessment ? { ...assessment.technicalScores, ...assessment.softScores } : {};
  const match = computeOpportunityMatch(
    parseJson<string[]>(opp.required_skills, []),
    opp.min_readiness,
    opp.min_cgpa,
    scores,
    assessment?.overallReadiness ?? 60,
    user.cgpa
  );

  const timeline = [
    {
      stage: 'Applied',
      date: new Date().toISOString().slice(0, 10),
      note: 'Application submitted with verified skill profile',
    },
  ];

  const result = db
    .prepare(
      `INSERT INTO applications (opportunity_id, student_id, status, match_score, cover_note, progress_percent, resume_doc_id, timeline)
       VALUES (?, ?, 'applied', ?, ?, 20, ?, ?)`
    )
    .run(
      oppId,
      user.id,
      match.matchScore,
      coverNote?.trim() || 'Excited to apply with my verified skill portfolio.',
      resumeDocId ?? null,
      JSON.stringify(timeline)
    );

  db.prepare(
    `INSERT INTO notifications (user_id, title, message, type, link_tab)
     VALUES (?, ?, ?, 'info', 'candidates')`
  ).run(opp.company_id, `New Applicant — ${opp.title}`, `${user.name} applied (${match.matchScore}% skill match).`);

  res.status(201).json({ id: Number(result.lastInsertRowid), matchScore: match.matchScore });
});

app.get('/api/applications', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  let rows: Array<Record<string, unknown>> = [];

  if (user.role === 'student') {
    rows = db
      .prepare(
        `SELECT a.*, o.title as opportunity_title, o.company_name, o.kind, o.location, o.work_mode, o.compensation, o.duration, o.deadline
         FROM applications a
         JOIN opportunities o ON o.id = a.opportunity_id
         WHERE a.student_id = ?
         ORDER BY a.id DESC`
      )
      .all(user.id) as Array<Record<string, unknown>>;
  } else if (user.role === 'industry') {
    rows = db
      .prepare(
        `SELECT a.*, o.title as opportunity_title, o.company_name, o.kind, o.location, o.work_mode,
                u.name as student_name, u.email as student_email, u.branch as student_branch,
                u.cgpa as student_cgpa, u.graduation_year, u.avatar_initials
         FROM applications a
         JOIN opportunities o ON o.id = a.opportunity_id
         JOIN users u ON u.id = a.student_id
         WHERE o.company_id = ?
         ORDER BY a.match_score DESC, a.id DESC`
      )
      .all(user.id) as Array<Record<string, unknown>>;
  } else {
    rows = db
      .prepare(
        `SELECT a.*, o.title as opportunity_title, o.company_name, o.kind,
                u.name as student_name, u.branch as student_branch, u.cgpa as student_cgpa
         FROM applications a
         JOIN opportunities o ON o.id = a.opportunity_id
         JOIN users u ON u.id = a.student_id
         ORDER BY a.id DESC`
      )
      .all() as Array<Record<string, unknown>>;
  }

  const applications = rows.map((r) => ({
    ...r,
    timeline: parseJson<Array<{ stage: string; date: string; note: string }>>(r.timeline as string, []),
  }));
  res.json({ applications });
});

app.patch('/api/applications/:id', requireAuth, requireRole('industry', 'institution'), (req: AuthenticatedRequest, res) => {
  const appId = Number(req.params.id);
  const { status, progress_percent, mentor_feedback, completion_remarks } = req.body as {
    status?: 'applied' | 'shortlisted' | 'interview' | 'offered' | 'completed' | 'rejected';
    progress_percent?: number;
    mentor_feedback?: string;
    completion_remarks?: string;
  };

  const existing = db
    .prepare(
      `SELECT a.*, o.title as opp_title, o.company_name, o.kind
       FROM applications a JOIN opportunities o ON o.id = a.opportunity_id
       WHERE a.id = ?`
    )
    .get(appId) as
    | {
        id: number;
        student_id: number;
        status: string;
        progress_percent: number;
        mentor_feedback: string;
        completion_remarks: string;
        timeline: string;
        opp_title: string;
        company_name: string;
        kind: string;
      }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }

  const nextStatus = status || existing.status;
  const nextProgress = progress_percent !== undefined ? Math.min(100, Math.max(0, progress_percent)) : existing.progress_percent;
  const timeline = parseJson<Array<{ stage: string; date: string; note: string }>>(existing.timeline, []);

  if (status && status !== existing.status) {
    timeline.push({
      stage: status.charAt(0).toUpperCase() + status.slice(1),
      date: new Date().toISOString().slice(0, 10),
      note: mentor_feedback?.trim() || `Status updated to ${status}`,
    });
  }

  db.prepare(
    `UPDATE applications
     SET status = ?, progress_percent = ?, mentor_feedback = ?, completion_remarks = ?, timeline = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    nextStatus,
    nextProgress,
    mentor_feedback !== undefined ? mentor_feedback : existing.mentor_feedback,
    completion_remarks !== undefined ? completion_remarks : existing.completion_remarks,
    JSON.stringify(timeline),
    appId
  );

  if (nextStatus === 'completed' && existing.status !== 'completed') {
    db.prepare(
      `INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, verified_by)
       VALUES (?, 'internship', ?, ?, ?, ?, '[]', 1, ?)`
    ).run(
      existing.student_id,
      existing.opp_title,
      existing.company_name,
      new Date().toISOString().slice(0, 7),
      completion_remarks || `Successfully completed ${existing.kind} with verified mentor sign-off.`,
      existing.company_name
    );
  }

  db.prepare(
    `INSERT INTO notifications (user_id, title, message, type, link_tab)
     VALUES (?, ?, ?, ?, 'applications')`
  ).run(
    existing.student_id,
    `Application Update — ${existing.opp_title}`,
    `Your application at ${existing.company_name} is now ${nextStatus.toUpperCase()}.`,
    nextStatus === 'rejected' ? 'warning' : 'success'
  );

  res.json({ ok: true });
});

// Learning Programs
app.get('/api/programs', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db.prepare('SELECT * FROM learning_programs ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const enrollments = db
    .prepare('SELECT * FROM program_enrollments WHERE user_id = ?')
    .all(req.user!.id) as Array<{
    program_id: number;
    progress: number;
    status: string;
    certificate_code: string | null;
  }>;
  const enrollMap = new Map(enrollments.map((e) => [e.program_id, e]));

  const programs = rows.map((r) => {
    const enroll = enrollMap.get(Number(r.id));
    return {
      ...r,
      target_skills: parseJson<string[]>(r.target_skills as string, []),
      certification_offered: Boolean(r.certification_offered),
      enrollment: enroll ?? null,
    };
  });
  res.json({ programs });
});

app.post('/api/programs', requireAuth, requireRole('industry', 'institution'), (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const body = req.body as {
    title: string;
    type: 'training' | 'certification' | 'workshop' | 'mentorship';
    description: string;
    target_skills: string[];
    duration: string;
    mode: string;
    level?: string;
    seats?: number;
  };
  if (!body.title?.trim() || !body.description?.trim()) {
    res.status(400).json({ error: 'Title and description are required' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO learning_programs (provider_id, title, provider_name, type, description, target_skills, duration, mode, seats, level)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      body.title.trim(),
      user.organization || user.name,
      body.type || 'training',
      body.description.trim(),
      JSON.stringify(body.target_skills || []),
      body.duration || '4 Weeks',
      body.mode || 'Online',
      Number(body.seats || 100),
      body.level || 'Intermediate'
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.post('/api/programs/:id/enroll', requireAuth, (req: AuthenticatedRequest, res) => {
  const progId = Number(req.params.id);
  const existing = db
    .prepare('SELECT id FROM program_enrollments WHERE program_id = ? AND user_id = ?')
    .get(progId, req.user!.id);
  if (existing) {
    res.status(409).json({ error: 'Already enrolled' });
    return;
  }
  db.prepare(
    `INSERT INTO program_enrollments (program_id, user_id, progress, status)
     VALUES (?, ?, 15, 'in_progress')`
  ).run(progId, req.user!.id);
  res.status(201).json({ ok: true });
});

app.patch('/api/programs/:id/progress', requireAuth, (req: AuthenticatedRequest, res) => {
  const progId = Number(req.params.id);
  const { progress } = req.body as { progress: number };
  const clamped = Math.min(100, Math.max(0, Number(progress)));
  const status = clamped >= 100 ? 'completed' : 'in_progress';
  const prog = db.prepare('SELECT * FROM learning_programs WHERE id = ?').get(progId) as
    | { id: number; title: string; provider_name: string; target_skills: string }
    | undefined;
  if (!prog) {
    res.status(404).json({ error: 'Program not found' });
    return;
  }

  let certCode: string | null = null;
  if (status === 'completed') {
    certCode = `AIC-${progId}-${req.user!.id}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  }

  db.prepare(
    `UPDATE program_enrollments
     SET progress = ?, status = ?, certificate_code = COALESCE(certificate_code, ?),
         completed_at = CASE WHEN ? = 'completed' THEN datetime('now') ELSE completed_at END
     WHERE program_id = ? AND user_id = ?`
  ).run(clamped, status, certCode, status, progId, req.user!.id);

  if (status === 'completed') {
    const existingItem = db
      .prepare("SELECT id FROM portfolio_items WHERE student_id = ? AND kind = 'certification' AND title = ?")
      .get(req.user!.id, prog.title);
    if (!existingItem) {
      db.prepare(
        `INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, verified_by, credential_url)
         VALUES (?, 'certification', ?, ?, ?, ?, ?, 1, ?, ?)`
      ).run(
        req.user!.id,
        prog.title,
        prog.provider_name,
        new Date().toISOString().slice(0, 7),
        'Completed industry learning program & skill verification checkpoint.',
        prog.target_skills,
        prog.provider_name,
        certCode || ''
      );
    }
  }

  res.json({ progress: clamped, status, certificateCode: certCode });
});

// Digital Portfolio
app.get('/api/portfolio', requireAuth, (req: AuthenticatedRequest, res) => {
  const targetId = req.query.studentId ? Number(req.query.studentId) : req.user!.id;
  const student = getUserById(targetId);
  if (!student) {
    res.status(404).json({ error: 'Student portfolio not found' });
    return;
  }
  const isOwner = targetId === req.user!.id;
  const safeStudent = isOwner
    ? student
    : {
        ...student,
        email: '',
        phone: '',
      };

  const assessment = getLatestAssessment(targetId);
  const items = (
    db.prepare('SELECT * FROM portfolio_items WHERE student_id = ? ORDER BY verified DESC, id DESC').all(targetId) as Array<
      Record<string, unknown>
    >
  ).map((item) => ({
    ...item,
    tech_stack: parseJson<string[]>(item.tech_stack as string, []),
    verified: Boolean(item.verified),
  }));

  const docs = isOwner
    ? db
        .prepare('SELECT id, doc_type, title, file_name, verified, verified_by, uploaded_at FROM documents WHERE user_id = ? ORDER BY id DESC')
        .all(targetId)
    : db
        .prepare('SELECT id, doc_type, title, file_name, verified, verified_by, uploaded_at FROM documents WHERE user_id = ? AND verified = 1 ORDER BY id DESC')
        .all(targetId);

  res.json({ student: safeStudent, assessment, items, documents: docs });
});

app.post('/api/portfolio', requireAuth, (req: AuthenticatedRequest, res) => {
  const { kind, title, issuer_or_org, date_label, description, tech_stack, credential_url } = req.body as {
    kind: 'skill' | 'certification' | 'project' | 'internship' | 'achievement';
    title: string;
    issuer_or_org: string;
    date_label: string;
    description: string;
    tech_stack?: string[];
    credential_url?: string;
  };
  if (!title?.trim() || !description?.trim()) {
    res.status(400).json({ error: 'Title and description are required' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, credential_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
    )
    .run(
      req.user!.id,
      kind || 'project',
      title.trim(),
      issuer_or_org?.trim() || 'Independent',
      date_label?.trim() || new Date().toISOString().slice(0, 7),
      description.trim(),
      JSON.stringify(tech_stack || []),
      credential_url?.trim() || ''
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.delete('/api/portfolio/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM portfolio_items WHERE id = ? AND student_id = ?').run(id, req.user!.id);
  res.json({ ok: true });
});

app.patch('/api/portfolio/:id/verify', requireAuth, requireRole('institution', 'industry', 'academician'), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE portfolio_items SET verified = 1, verified_by = ? WHERE id = ?').run(
    `${req.user!.name} (${req.user!.organization})`,
    id
  );
  res.json({ ok: true });
});

// Faculty Opportunities & Applications
app.get('/api/faculty/opportunities', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db.prepare('SELECT * FROM faculty_opportunities ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const myApps = db
    .prepare('SELECT faculty_opportunity_id, status FROM faculty_applications WHERE academician_id = ?')
    .all(req.user!.id) as Array<{ faculty_opportunity_id: number; status: string }>;
  const map = new Map(myApps.map((a) => [a.faculty_opportunity_id, a.status]));

  const opportunities = rows.map((r) => ({
    ...r,
    required_expertise: parseJson<string[]>(r.required_expertise as string, []),
    applicationStatus: map.get(Number(r.id)) || null,
  }));
  res.json({ opportunities });
});

app.post('/api/faculty/opportunities', requireAuth, requireRole('industry', 'institution'), (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const body = req.body as {
    kind: 'faculty_internship' | 'industrial_training' | 'fdp' | 'consultancy' | 'research_project';
    title: string;
    domain: string;
    duration: string;
    funding_or_honorarium: string;
    description: string;
    required_expertise: string[];
    deadline: string;
  };
  if (!body.title?.trim() || !body.description?.trim()) {
    res.status(400).json({ error: 'Title and description are required' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO faculty_opportunities (posted_by, kind, title, organization, domain, duration, funding_or_honorarium, description, required_expertise, deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      body.kind || 'fdp',
      body.title.trim(),
      user.organization || user.name,
      body.domain || 'Engineering & AI',
      body.duration || '4 Weeks',
      body.funding_or_honorarium || 'Sponsored',
      body.description.trim(),
      JSON.stringify(body.required_expertise || []),
      body.deadline || '2027-02-20'
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.post('/api/faculty/opportunities/:id/apply', requireAuth, requireRole('academician'), (req: AuthenticatedRequest, res) => {
  const oppId = Number(req.params.id);
  const { proposalSummary } = req.body as { proposalSummary?: string };
  if (!proposalSummary?.trim()) {
    res.status(400).json({ error: 'Proposal summary is required' });
    return;
  }
  const existing = db
    .prepare('SELECT id FROM faculty_applications WHERE faculty_opportunity_id = ? AND academician_id = ?')
    .get(oppId, req.user!.id);
  if (existing) {
    res.status(409).json({ error: 'Proposal already submitted' });
    return;
  }
  db.prepare(
    `INSERT INTO faculty_applications (faculty_opportunity_id, academician_id, proposal_summary, status, progress_notes)
     VALUES (?, ?, ?, 'submitted', 'Proposal queued for partner review.')`
  ).run(oppId, req.user!.id, proposalSummary.trim());
  res.status(201).json({ ok: true });
});

app.get('/api/faculty/applications', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const rows =
    user.role === 'academician'
      ? db
          .prepare(
            `SELECT fa.*, fo.title, fo.organization, fo.kind, fo.duration, fo.funding_or_honorarium
             FROM faculty_applications fa
             JOIN faculty_opportunities fo ON fo.id = fa.faculty_opportunity_id
             WHERE fa.academician_id = ?
             ORDER BY fa.id DESC`
          )
          .all(user.id)
      : db
          .prepare(
            `SELECT fa.*, fo.title, fo.organization, fo.kind, u.name as academician_name, u.department
             FROM faculty_applications fa
             JOIN faculty_opportunities fo ON fo.id = fa.faculty_opportunity_id
             JOIN users u ON u.id = fa.academician_id
             ORDER BY fa.id DESC`
          )
          .all();
  res.json({ applications: rows });
});

app.patch('/api/faculty/applications/:id', requireAuth, requireRole('industry', 'institution'), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const { status, progress_notes } = req.body as { status: string; progress_notes?: string };
  db.prepare(
    `UPDATE faculty_applications SET status = ?, progress_notes = COALESCE(?, progress_notes), updated_at = datetime('now') WHERE id = ?`
  ).run(status, progress_notes ?? null, id);
  res.json({ ok: true });
});

// Collaborations
app.get('/api/collaborations', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM collaboration_participants cp WHERE cp.collaboration_id = c.id) as participant_count
       FROM collaborations c ORDER BY c.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const joinedSet = new Set(
    (
      db
        .prepare('SELECT collaboration_id FROM collaboration_participants WHERE user_id = ?')
        .all(req.user!.id) as Array<{ collaboration_id: number }>
    ).map((r) => r.collaboration_id)
  );

  res.json({
    collaborations: rows.map((r) => ({ ...r, joined: joinedSet.has(Number(r.id)) })),
  });
});

app.post('/api/collaborations', requireAuth, requireRole('industry', 'academician', 'institution'), (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const body = req.body as {
    kind: 'mentorship' | 'workshop' | 'guest_lecture' | 'innovation_challenge' | 'live_project' | 'research_partnership';
    title: string;
    description: string;
    target_audience: 'students' | 'academicians' | 'both';
    event_date: string;
    seats?: number;
  };
  if (!body.title?.trim() || !body.description?.trim()) {
    res.status(400).json({ error: 'Title and description are required' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO collaborations (creator_id, kind, title, description, host_org, target_audience, event_date, status, seats)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'upcoming', ?)`
    )
    .run(
      user.id,
      body.kind || 'workshop',
      body.title.trim(),
      body.description.trim(),
      user.organization || user.name,
      body.target_audience || 'both',
      body.event_date || '2027-01-25',
      Number(body.seats || 60)
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.post('/api/collaborations/:id/join', requireAuth, (req: AuthenticatedRequest, res) => {
  const collabId = Number(req.params.id);
  const existing = db
    .prepare('SELECT id FROM collaboration_participants WHERE collaboration_id = ? AND user_id = ?')
    .get(collabId, req.user!.id) as { id: number } | undefined;

  if (existing) {
    db.prepare('DELETE FROM collaboration_participants WHERE id = ?').run(existing.id);
    res.json({ joined: false });
  } else {
    db.prepare('INSERT INTO collaboration_participants (collaboration_id, user_id, role_in_collab) VALUES (?, ?, ?)').run(
      collabId,
      req.user!.id,
      req.user!.role === 'industry' ? 'Mentor' : req.user!.role === 'academician' ? 'Faculty Co-Lead' : 'Participant'
    );
    res.json({ joined: true });
  }
});

// Documents
app.get('/api/documents', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const rows =
    user.role === 'institution'
      ? db
          .prepare(
            `SELECT d.*, u.name as owner_name, u.role as owner_role, u.branch as owner_branch
             FROM documents d JOIN users u ON u.id = d.user_id ORDER BY d.id DESC`
          )
          .all()
      : db.prepare('SELECT * FROM documents WHERE user_id = ? ORDER BY id DESC').all(user.id);
  res.json({ documents: rows });
});

app.post('/api/documents', requireAuth, upload.single('file'), (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const file = req.file;
  const { doc_type, title } = req.body as {
    doc_type?: 'resume' | 'certificate' | 'internship_report' | 'academic_record';
    title?: string;
  };
  if (!file) {
    res.status(400).json({ error: 'Please select a file to upload' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO documents (user_id, doc_type, title, file_name, mime_type, file_size, storage_path)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      doc_type || 'resume',
      title?.trim() || file.originalname,
      file.originalname,
      file.mimetype || 'application/octet-stream',
      file.size,
      file.filename
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.get('/api/documents/:id/download', requireAuth, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id) as
    | { id: number; user_id: number; file_name: string; mime_type: string; storage_path: string }
    | undefined;
  if (!doc) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }
  const user = req.user!;
  if (doc.user_id !== user.id && user.role !== 'institution' && user.role !== 'industry') {
    res.status(403).json({ error: 'Access denied' });
    return;
  }
  const safePath = path.resolve(UPLOADS_DIR, path.basename(doc.storage_path));
  if (!fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Stored file missing on disk' });
    return;
  }
  res.download(safePath, doc.file_name);
});

app.patch('/api/documents/:id/verify', requireAuth, requireRole('institution', 'industry'), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE documents SET verified = 1, verified_by = ? WHERE id = ?').run(
    `${req.user!.name} (${req.user!.organization})`,
    id
  );
  res.json({ ok: true });
});

app.delete('/api/documents/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const doc = db.prepare('SELECT storage_path, user_id FROM documents WHERE id = ?').get(id) as
    | { storage_path: string; user_id: number }
    | undefined;
  if (!doc) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }
  if (doc.user_id !== req.user!.id && req.user!.role !== 'institution') {
    res.status(403).json({ error: 'Access denied' });
    return;
  }
  const filePath = path.resolve(UPLOADS_DIR, path.basename(doc.storage_path));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/documents/:id/extract-skills', requireAuth, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const doc = db.prepare('SELECT * FROM documents WHERE id = ? AND user_id = ?').get(id, req.user!.id) as
    | { id: number; file_name: string; storage_path: string; mime_type: string }
    | undefined;
  if (!doc) {
    res.status(404).json({ error: 'Document not found or access denied' });
    return;
  }
  const filePath = path.resolve(UPLOADS_DIR, path.basename(doc.storage_path));
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Stored file missing on disk' });
    return;
  }
  const rawBytes = fs.readFileSync(filePath);
  const extractedText = rawBytes.toString('utf8').replace(/[^\x20-\x7E\n\r]/g, ' ');
  const detected = extractSkillsFromText(extractedText);
  const existingNames = new Set(
    (
      db.prepare('SELECT lower(name) as lname FROM student_skills WHERE user_id = ?').all(req.user!.id) as Array<{
        lname: string;
      }>
    ).map((r) => r.lname)
  );

  res.json({
    documentId: doc.id,
    fileName: doc.file_name,
    detectedSkills: detected.map((d) => ({
      ...d,
      alreadyAdded: existingNames.has(d.name.toLowerCase()),
    })),
  });
});

// AI Career Assistant Chat
app.get('/api/chat', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM chat_messages WHERE user_id = ? ORDER BY id ASC LIMIT 60')
    .all(req.user!.id) as Array<Record<string, unknown>>;
  res.json({
    messages: rows.map((r) => ({ ...r, attachments: parseJson<string[]>(r.attachments as string, []) })),
  });
});

app.post('/api/chat', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const { message, attachments } = req.body as { message?: string; attachments?: string[] };
  if (!message?.trim()) {
    res.status(400).json({ error: 'Message cannot be empty' });
    return;
  }

  const safeAttachments = Array.isArray(attachments) ? attachments.map(String) : [];
  db.prepare('INSERT INTO chat_messages (user_id, role, content, attachments) VALUES (?, ?, ?, ?)').run(
    user.id,
    'user',
    message.trim(),
    JSON.stringify(safeAttachments)
  );

  const assessment = getLatestAssessment(user.id);
  const scores = assessment ? { ...assessment.technicalScores, ...assessment.softScores } : {};
  const readiness = assessment?.overallReadiness ?? 72;

  const opps = db.prepare('SELECT * FROM opportunities WHERE status = ?').all('open') as Array<{
    title: string;
    company_name: string;
    kind: string;
    required_skills: string;
    min_readiness: number;
    min_cgpa: number;
  }>;

  const rankedOpps = opps
    .map((o) => ({
      title: o.title,
      company_name: o.company_name,
      kind: o.kind,
      matchScore: computeOpportunityMatch(
        parseJson<string[]>(o.required_skills, []),
        o.min_readiness,
        o.min_cgpa,
        scores,
        readiness,
        user.cgpa
      ).matchScore,
    }))
    .sort((a, b) => b.matchScore - a.matchScore);

  const programs = db.prepare('SELECT title, provider_name, duration FROM learning_programs ORDER BY id DESC').all() as Array<{
    title: string;
    provider_name: string;
    duration: string;
  }>;

  const studentSkills = db
    .prepare('SELECT name, proficiency_level, verification_status FROM student_skills WHERE user_id = ?')
    .all(user.id) as Array<{ name: string; proficiency_level: string; verification_status: string }>;

  let attachmentContext = '';
  for (const attName of safeAttachments) {
    const docRow = db
      .prepare('SELECT storage_path FROM documents WHERE user_id = ? AND file_name = ? LIMIT 1')
      .get(user.id, attName) as { storage_path: string } | undefined;
    if (docRow) {
      const p = path.resolve(UPLOADS_DIR, path.basename(docRow.storage_path));
      if (fs.existsSync(p)) {
        attachmentContext += `${attName}: ${fs.readFileSync(p, 'utf8').slice(0, 600)}\n`;
      }
    }
  }

  const { content: reply } = await generateAssistantReplyAsync({
    user,
    prompt: message.trim(),
    readiness,
    strengths: assessment?.strengths ?? [],
    gaps: assessment?.skillGaps ?? [],
    topRole: assessment?.recommendedRoles[0] ?? null,
    topOpportunities: rankedOpps,
    recommendedPrograms: programs,
    studentSkills,
    attachmentContext,
  });

  const saved = db
    .prepare('INSERT INTO chat_messages (user_id, role, content) VALUES (?, ?, ?)')
    .run(user.id, 'assistant', reply);

  res.status(201).json({
    reply: {
      id: Number(saved.lastInsertRowid),
      role: 'assistant',
      content: reply,
      attachments: [],
      created_at: new Date().toISOString(),
    },
  });
});

app.delete('/api/chat', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM chat_messages WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});

// Analytics & Dashboards
app.get('/api/analytics/student', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const assessment = getLatestAssessment(user.id);
  const studentSkills = db
    .prepare('SELECT * FROM student_skills WHERE user_id = ? ORDER BY proficiency_score DESC')
    .all(user.id) as unknown as StudentSkillRow[];

  const totalSkills = studentSkills.length;
  const verifiedSkillsCount = studentSkills.filter(
    (s) => s.verification_status === 'Assessment verified' || s.verification_status === 'Certificate verified'
  ).length;
  const skillsRequiringImprovement = studentSkills.filter((s) => s.proficiency_score < 70).length;

  const activeApps = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM applications WHERE student_id = ? AND status NOT IN ('rejected', 'completed')")
      .get(user.id) as { cnt: number }
  ).cnt;
  const enrollments = db
    .prepare('SELECT progress, status FROM program_enrollments WHERE user_id = ?')
    .all(user.id) as Array<{ progress: number; status: string }>;
  const avgProgress = enrollments.length
    ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
    : 0;

  const deadlines = db
    .prepare("SELECT id, title, company_name, kind, deadline FROM opportunities WHERE status = 'open' ORDER BY deadline ASC LIMIT 4")
    .all();

  const skillChartData = studentSkills.slice(0, 8).map((sk) => ({
    skill: sk.name.length > 14 ? `${sk.name.slice(0, 12)}…` : sk.name,
    fullName: sk.name,
    actualProficiency: sk.proficiency_score,
    targetProficiency: 80,
    verificationStatus: sk.verification_status,
  }));

  const computedReadiness = assessment?.overallReadiness ??
    (studentSkills.length
      ? Math.round(studentSkills.reduce((sum, s) => sum + s.proficiency_score, 0) / studentSkills.length)
      : 0);

  res.json({
    readinessScore: computedReadiness,
    skillsVerified: verifiedSkillsCount,
    totalSkills,
    skillsRequiringImprovement,
    profileCompletion: user.profile_completion,
    activeApplications: activeApps,
    learningProgress: avgProgress,
    skillChartData,
    deadlines,
  });
});

app.get('/api/analytics/industry', requireAuth, requireRole('industry', 'institution'), (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const isAll = user.role === 'institution';

  const oppCount = (
    isAll
      ? db.prepare("SELECT COUNT(*) as cnt FROM opportunities WHERE status = 'open'").get()
      : db.prepare("SELECT COUNT(*) as cnt FROM opportunities WHERE company_id = ? AND status = 'open'").get(user.id)
  ) as { cnt: number };

  const apps = (
    isAll
      ? db.prepare('SELECT status, match_score FROM applications').all()
      : db
          .prepare(
            `SELECT a.status, a.match_score FROM applications a
             JOIN opportunities o ON o.id = a.opportunity_id
             WHERE o.company_id = ?`
          )
          .all(user.id)
  ) as Array<{ status: string; match_score: number }>;

  const shortlistedCount = apps.filter((a) => ['shortlisted', 'interview', 'offered', 'completed'].includes(a.status)).length;
  const offeredCount = apps.filter((a) => ['offered', 'completed'].includes(a.status)).length;

  const students = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.branch, u.cgpa, u.graduation_year, u.location, u.avatar_initials, u.title
       FROM users u WHERE u.role = 'student' ORDER BY u.cgpa DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const candidateDirectory = students.map((s) => {
    const assess = getLatestAssessment(Number(s.id));
    return {
      ...s,
      readiness: assess?.overallReadiness ?? 55,
      topRole: assess?.recommendedRoles[0]?.role ?? 'General Engineering',
      strengths: assess?.strengths.slice(0, 3).map((st) => st.skill) ?? [],
      technicalScores: assess?.technicalScores ?? {},
    };
  });

  const skills = db.prepare('SELECT name, industry_demand, benchmark_score FROM skills_catalog WHERE category = ?').all('technical') as Array<{
    name: string;
    industry_demand: number;
    benchmark_score: number;
  }>;

  const skillDemandData = skills.map((sk) => {
    const supplyVals = candidateDirectory.map((c) => Number((c.technicalScores as Record<string, number>)[sk.name] ?? 60));
    const avgSupply = supplyVals.length ? Math.round(supplyVals.reduce((a, b) => a + b, 0) / supplyVals.length) : 65;
    return {
      skill: sk.name.replace(' & ', '/'),
      demand: sk.industry_demand,
      supply: avgSupply,
    };
  });

  const funnelData = [
    { stage: 'Applied', count: apps.length },
    { stage: 'Shortlisted', count: shortlistedCount },
    { stage: 'Interview', count: apps.filter((a) => ['interview', 'offered', 'completed'].includes(a.status)).length },
    { stage: 'Offered', count: offeredCount },
  ];

  res.json({
    activePostings: oppCount.cnt,
    totalApplicants: apps.length,
    shortlistedCandidates: shortlistedCount,
    offersExtended: offeredCount,
    funnelData,
    skillDemandData,
    candidates: candidateDirectory,
  });
});

app.get('/api/analytics/institution', requireAuth, requireRole('institution', 'academician'), (_req, res) => {
  const students = db
    .prepare("SELECT id, name, branch, cgpa, graduation_year FROM users WHERE role = 'student'")
    .all() as Array<{ id: number; name: string; branch: string; cgpa: number | null; graduation_year: number | null }>;

  const industryPartners = (
    db.prepare("SELECT COUNT(DISTINCT organization) as cnt FROM users WHERE role = 'industry'").get() as { cnt: number }
  ).cnt;

  const apps = db.prepare('SELECT student_id, status FROM applications').all() as Array<{
    student_id: number;
    status: string;
  }>;

  const placedOrOffered = new Set(apps.filter((a) => ['offered', 'completed'].includes(a.status)).map((a) => a.student_id));
  const activeInterns = new Set(apps.map((a) => a.student_id));

  const assessments = students.map((s) => ({ student: s, assessment: getLatestAssessment(s.id) }));
  const avgReadiness = assessments.length
    ? Math.round(
        assessments.reduce((sum, x) => sum + (x.assessment?.overallReadiness ?? 65), 0) / assessments.length
      )
    : 75;

  const branchGroups = new Map<string, { total: number; readinessSum: number; placed: number }>();
  for (const item of assessments) {
    const b = item.student.branch || 'General';
    const curr = branchGroups.get(b) || { total: 0, readinessSum: 0, placed: 0 };
    curr.total += 1;
    curr.readinessSum += item.assessment?.overallReadiness ?? 65;
    if (placedOrOffered.has(item.student.id)) curr.placed += 1;
    branchGroups.set(b, curr);
  }

  const branchAnalytics = Array.from(branchGroups.entries()).map(([branch, stats]) => ({
    branch: branch.replace(' & ', '/').replace('Computer Science/Engineering', 'CSE'),
    students: stats.total,
    avgReadiness: Math.round(stats.readinessSum / stats.total),
    placementRate: Math.round((stats.placed / stats.total) * 100),
  }));

  const skills = db.prepare('SELECT name, benchmark_score, industry_demand FROM skills_catalog').all() as Array<{
    name: string;
    benchmark_score: number;
    industry_demand: number;
  }>;

  const skillGapOverview = skills.slice(0, 7).map((sk) => {
    const scores = assessments.map((a) => {
      const all = a.assessment ? { ...a.assessment.technicalScores, ...a.assessment.softScores } : {};
      return Number(all[sk.name] ?? 65);
    });
    const avg = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : 65;
    return {
      skill: sk.name.replace(' & ', '/'),
      cohortAvg: avg,
      benchmark: sk.benchmark_score,
      gap: Math.max(0, sk.benchmark_score - avg),
    };
  });

  const assessHistory = db
    .prepare("SELECT strftime('%Y-%m', completed_at) as ym, ROUND(AVG(overall_readiness)) as avg_r FROM assessments GROUP BY ym ORDER BY ym ASC LIMIT 6")
    .all() as Array<{ ym: string; avg_r: number }>;

  const appHistory = db
    .prepare("SELECT strftime('%Y-%m', updated_at) as ym, COUNT(DISTINCT student_id) as interns, COUNT(DISTINCT CASE WHEN status IN ('offered','completed') THEN student_id END) as placed FROM applications GROUP BY ym ORDER BY ym ASC LIMIT 6")
    .all() as Array<{ ym: string; interns: number; placed: number }>;

  const appByYm = new Map(appHistory.map((a) => [a.ym, a]));
  const totalStud = Math.max(1, students.length);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const employabilityTrend =
    assessHistory.length > 1
      ? assessHistory.map((row) => {
          const [, mm] = row.ym.split('-');
          const mIdx = Math.max(0, Math.min(11, Number(mm) - 1));
          const appRow = appByYm.get(row.ym);
          return {
            month: monthNames[mIdx] || row.ym,
            readiness: Number(row.avg_r),
            internships: appRow ? Math.round((appRow.interns / totalStud) * 100) : Math.round((activeInterns.size / totalStud) * 100),
            placements: appRow ? Math.round((appRow.placed / totalStud) * 100) : Math.round((placedOrOffered.size / totalStud) * 100),
          };
        })
      : [
          {
            month: 'Current Cohort',
            readiness: avgReadiness,
            internships: Math.round((activeInterns.size / totalStud) * 100),
            placements: Math.round((placedOrOffered.size / totalStud) * 100),
          },
        ];

  const integrations = db.prepare('SELECT * FROM integration_records ORDER BY id ASC').all();

  res.json({
    totalStudents: students.length,
    placementRate: Math.round((placedOrOffered.size / Math.max(1, students.length)) * 100),
    industryPartnerships: industryPartners + 6,
    internshipParticipation: Math.round((activeInterns.size / Math.max(1, students.length)) * 100),
    avgReadiness,
    branchAnalytics,
    skillGapOverview,
    employabilityTrend,
    integrations,
  });
});

app.post('/api/integrations/:id/sync', requireAuth, requireRole('institution'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT synced_count FROM integration_records WHERE id = ?').get(id) as
    | { synced_count: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Integration not found' });
    return;
  }
  const nextCount = existing.synced_count + Math.floor(Math.random() * 14) + 3;
  db.prepare("UPDATE integration_records SET status = 'connected', last_sync_at = datetime('now'), synced_count = ? WHERE id = ?").run(
    nextCount,
    id
  );
  res.json({ ok: true, synced_count: nextCount });
});

// Centralized upload & validation error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err) {
    res.status(400).json({ error: err.message || 'Invalid request' });
    return;
  }
});

// Serve static build in production if present
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*path}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

if (process.env.AIC_NO_LISTEN !== '1') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Career Match AI Server listening on http://0.0.0.0:${PORT}`);
  });
}
