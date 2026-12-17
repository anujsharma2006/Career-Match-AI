import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

export type UserRole = 'student' | 'academician' | 'industry' | 'institution';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  department: string;
  branch: string;
  graduation_year: number | null;
  cgpa: number | null;
  title: string;
  bio: string;
  location: string;
  avatar_initials: string;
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
  profile_completion: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const TOKEN_SECRET = process.env.AIC_SESSION_SECRET || 'aic-dev-signing-secret-2026';
export const SESSION_COOKIE = 'aic_session';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signSessionToken(userId: number): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now(), exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string): { uid: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid: number;
      exp: number;
    };
    if (!parsed.uid || Date.now() > parsed.exp) return null;
    return { uid: parsed.uid };
  } catch {
    return null;
  }
}

function parseJsonArray(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function computeProfileCompletion(u: Omit<AuthUser, 'profile_completion'>): number {
  const checks: boolean[] = [
    Boolean(u.name.trim()),
    Boolean(u.email.trim()),
    Boolean(u.phone.trim()),
    Boolean(u.location.trim()),
    Boolean(u.linkedin_url.trim()),
    Boolean(u.github_url.trim()),
    Boolean(u.organization.trim()),
    Boolean(u.university.trim()),
    Boolean(u.degree.trim()),
    Boolean(u.branch.trim()),
    Boolean(u.current_year.trim()),
    Boolean(u.semester.trim()),
    u.cgpa !== null && u.cgpa > 0,
    u.graduation_year !== null && u.graduation_year > 2000,
    u.career_interests.length > 0,
    u.preferred_roles.length > 0,
    u.preferred_industries.length > 0,
    Boolean(u.preferred_location.trim()),
    Boolean(u.career_objective.trim()),
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

export function getUserById(id: number): AuthUser | null {
  const row = db
    .prepare(
      `SELECT id, name, email, role, organization, department, branch, graduation_year, cgpa,
              title, bio, location, avatar_initials, theme_preference,
              phone, linkedin_url, github_url, photo_url, university, degree, current_year, semester,
              career_interests, preferred_roles, preferred_industries, preferred_location, career_objective
       FROM users WHERE id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;

  const base: Omit<AuthUser, 'profile_completion'> = {
    id: Number(row.id),
    name: String(row.name || ''),
    email: String(row.email || ''),
    role: row.role as UserRole,
    organization: String(row.organization || ''),
    department: String(row.department || ''),
    branch: String(row.branch || ''),
    graduation_year: row.graduation_year !== null && row.graduation_year !== undefined ? Number(row.graduation_year) : null,
    cgpa: row.cgpa !== null && row.cgpa !== undefined ? Number(row.cgpa) : null,
    title: String(row.title || ''),
    bio: String(row.bio || ''),
    location: String(row.location || ''),
    avatar_initials: String(row.avatar_initials || ''),
    theme_preference: row.theme_preference === 'light' ? 'light' : 'dark',
    phone: String(row.phone || ''),
    linkedin_url: String(row.linkedin_url || ''),
    github_url: String(row.github_url || ''),
    photo_url: String(row.photo_url || ''),
    university: String(row.university || ''),
    degree: String(row.degree || ''),
    current_year: String(row.current_year || ''),
    semester: String(row.semester || ''),
    career_interests: parseJsonArray(row.career_interests),
    preferred_roles: parseJsonArray(row.preferred_roles),
    preferred_industries: parseJsonArray(row.preferred_industries),
    preferred_location: String(row.preferred_location || ''),
    career_objective: String(row.career_objective || ''),
  };

  return {
    ...base,
    profile_completion: computeProfileCompletion(base),
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
  const authHeader = req.headers.authorization;
  const bearerToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : undefined;
  const token = cookieToken || bearerToken;
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  const user = getUserById(verified.uid);
  if (!user) {
    res.status(401).json({ error: 'User account not found' });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: `Forbidden: requires ${roles.join(' or ')} role` });
      return;
    }
    next();
  };
}
