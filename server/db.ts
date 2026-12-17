import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const defaultDataDir = path.resolve(process.cwd(), 'data');
export const DB_PATH = process.env.SQLITE_DB_PATH
  ? path.resolve(process.env.SQLITE_DB_PATH)
  : path.join(defaultDataDir, 'aic.sqlite');
export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(defaultDataDir, 'uploads');

const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'academician', 'industry', 'institution')),
      organization TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT '',
      graduation_year INTEGER,
      cgpa REAL,
      title TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      avatar_initials TEXT NOT NULL DEFAULT '',
      theme_preference TEXT NOT NULL DEFAULT 'dark',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS skills_catalog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL CHECK(category IN ('technical', 'soft')),
      industry_demand INTEGER NOT NULL,
      benchmark_score INTEGER NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      technical_scores TEXT NOT NULL,
      soft_scores TEXT NOT NULL,
      aptitude_score INTEGER NOT NULL,
      aptitude_total INTEGER NOT NULL,
      aptitude_answers TEXT NOT NULL,
      career_interests TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      overall_readiness INTEGER NOT NULL,
      strengths TEXT NOT NULL,
      skill_gaps TEXT NOT NULL,
      recommended_roles TEXT NOT NULL,
      ai_recommendations TEXT NOT NULL,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      provider_name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('training', 'certification', 'workshop', 'mentorship')),
      description TEXT NOT NULL,
      target_skills TEXT NOT NULL,
      duration TEXT NOT NULL,
      mode TEXT NOT NULL,
      certification_offered INTEGER NOT NULL DEFAULT 1,
      seats INTEGER NOT NULL DEFAULT 100,
      level TEXT NOT NULL DEFAULT 'Intermediate',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS program_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'enrolled' CHECK(status IN ('enrolled', 'in_progress', 'completed')),
      certificate_code TEXT,
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      UNIQUE(program_id, user_id),
      FOREIGN KEY (program_id) REFERENCES learning_programs(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('internship', 'project', 'apprenticeship', 'placement')),
      title TEXT NOT NULL,
      company_name TEXT NOT NULL,
      company_domain TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL,
      work_mode TEXT NOT NULL CHECK(work_mode IN ('Remote', 'Hybrid', 'On-site')),
      compensation TEXT NOT NULL,
      duration TEXT NOT NULL,
      min_readiness INTEGER NOT NULL DEFAULT 60,
      min_cgpa REAL NOT NULL DEFAULT 6.5,
      eligibility_criteria TEXT NOT NULL,
      required_skills TEXT NOT NULL,
      description TEXT NOT NULL,
      responsibilities TEXT NOT NULL DEFAULT '[]',
      deadline TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'closed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (company_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS saved_opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      opportunity_id INTEGER NOT NULL,
      saved_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, opportunity_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      opportunity_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'applied' CHECK(status IN ('applied', 'shortlisted', 'interview', 'offered', 'completed', 'rejected')),
      match_score INTEGER NOT NULL DEFAULT 0,
      cover_note TEXT NOT NULL DEFAULT '',
      progress_percent INTEGER NOT NULL DEFAULT 15,
      mentor_feedback TEXT NOT NULL DEFAULT '',
      completion_remarks TEXT NOT NULL DEFAULT '',
      resume_doc_id INTEGER,
      timeline TEXT NOT NULL DEFAULT '[]',
      applied_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(opportunity_id, student_id),
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS faculty_opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      posted_by INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('faculty_internship', 'industrial_training', 'fdp', 'consultancy', 'research_project')),
      title TEXT NOT NULL,
      organization TEXT NOT NULL,
      domain TEXT NOT NULL,
      duration TEXT NOT NULL,
      funding_or_honorarium TEXT NOT NULL,
      description TEXT NOT NULL,
      required_expertise TEXT NOT NULL,
      deadline TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'closed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (posted_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS faculty_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      faculty_opportunity_id INTEGER NOT NULL,
      academician_id INTEGER NOT NULL,
      proposal_summary TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted', 'under_review', 'approved', 'active', 'completed')),
      progress_notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(faculty_opportunity_id, academician_id),
      FOREIGN KEY (faculty_opportunity_id) REFERENCES faculty_opportunities(id) ON DELETE CASCADE,
      FOREIGN KEY (academician_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS collaborations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_id INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('mentorship', 'workshop', 'guest_lecture', 'innovation_challenge', 'live_project', 'research_partnership')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      host_org TEXT NOT NULL,
      target_audience TEXT NOT NULL CHECK(target_audience IN ('students', 'academicians', 'both')),
      event_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming' CHECK(status IN ('upcoming', 'active', 'completed')),
      seats INTEGER NOT NULL DEFAULT 50,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS collaboration_participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      collaboration_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      role_in_collab TEXT NOT NULL DEFAULT 'Participant',
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(collaboration_id, user_id),
      FOREIGN KEY (collaboration_id) REFERENCES collaborations(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS portfolio_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('skill', 'certification', 'project', 'internship', 'achievement')),
      title TEXT NOT NULL,
      issuer_or_org TEXT NOT NULL,
      date_label TEXT NOT NULL,
      description TEXT NOT NULL,
      tech_stack TEXT NOT NULL DEFAULT '[]',
      verified INTEGER NOT NULL DEFAULT 0,
      verified_by TEXT NOT NULL DEFAULT '',
      credential_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      doc_type TEXT NOT NULL CHECK(doc_type IN ('resume', 'certificate', 'internship_report', 'academic_record')),
      title TEXT NOT NULL,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      storage_path TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      verified_by TEXT NOT NULL DEFAULT '',
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS integration_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'connected',
      last_sync_at TEXT NOT NULL,
      synced_count INTEGER NOT NULL DEFAULT 0,
      details TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      session_id TEXT NOT NULL DEFAULT 'default',
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      attachments TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      read INTEGER NOT NULL DEFAULT 0,
      link_tab TEXT NOT NULL DEFAULT 'overview',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      proficiency_level TEXT NOT NULL CHECK(proficiency_level IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
      proficiency_score INTEGER NOT NULL DEFAULT 35,
      experience_duration TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'Self-declared' CHECK(verification_status IN ('Self-declared', 'Assessment verified', 'Certificate verified', 'Pending review')),
      verification_note TEXT NOT NULL DEFAULT '',
      certificate_doc_id INTEGER,
      verified_by TEXT NOT NULL DEFAULT '',
      date_added TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, name),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (certificate_doc_id) REFERENCES documents(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS skill_gap_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      target_role TEXT NOT NULL,
      readiness_score INTEGER NOT NULL,
      ai_provider TEXT NOT NULL DEFAULT 'rule-based',
      report_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Backward-compatible migrations for existing SQLite databases
  const userCols = new Set(
    (db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>).map((c) => c.name)
  );
  const ensureUserCol = (col: string, def: string) => {
    if (!userCols.has(col)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def};`);
    }
  };
  ensureUserCol('phone', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('linkedin_url', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('github_url', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('photo_url', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('university', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('degree', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('current_year', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('semester', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('career_interests', "TEXT NOT NULL DEFAULT '[]'");
  ensureUserCol('preferred_roles', "TEXT NOT NULL DEFAULT '[]'");
  ensureUserCol('preferred_industries', "TEXT NOT NULL DEFAULT '[]'");
  ensureUserCol('preferred_location', "TEXT NOT NULL DEFAULT ''");
  ensureUserCol('career_objective', "TEXT NOT NULL DEFAULT ''");
}
