"""
Academia-Industry Connect (AIC) — Pure Python Standard-Library Full-Stack Server.
Zero external pip dependencies required: uses sqlite3, hashlib, hmac, json, and ThreadingHTTPServer.
Run with: python app.py
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import time
from email.parser import BytesParser
from email.policy import default as email_default_policy
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from python_engine import (
    APTITUDE_QUESTIONS,
    compute_opportunity_match,
    evaluate_assessment,
    generate_assistant_reply,
)

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
DIST_DIR = BASE_DIR / "dist"
DB_PATH = DATA_DIR / "aic.sqlite"

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

SESSION_COOKIE = "aic_session"
TOKEN_SECRET = os.environ.get("AIC_SESSION_SECRET", "aic-dev-signing-secret-2026").encode("utf-8")
PORT = int(os.environ.get("PORT", "8000"))


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


DB = get_conn()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=16384, r=8, p=1, dklen=64)
    return f"{salt}:{derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    if ":" not in stored_hash:
        return False
    salt, key_hex = stored_hash.split(":", 1)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=16384, r=8, p=1, dklen=64)
    try:
        stored_bytes = bytes.fromhex(key_hex)
    except ValueError:
        return False
    return hmac.compare_digest(derived, stored_bytes)


def sign_token(user_id: int) -> str:
    payload_bytes = json.dumps(
        {"uid": user_id, "iat": int(time.time() * 1000), "exp": int(time.time() * 1000) + 7 * 86400 * 1000}
    ).encode("utf-8")
    payload = base64.urlsafe_b64encode(payload_bytes).decode("ascii").rstrip("=")
    sig = base64.urlsafe_b64encode(hmac.new(TOKEN_SECRET, payload.encode("ascii"), hashlib.sha256).digest()).decode("ascii").rstrip("=")
    return f"{payload}.{sig}"


def verify_token(token: str) -> int | None:
    if "." not in token:
        return None
    payload, sig = token.split(".", 1)
    expected = base64.urlsafe_b64encode(hmac.new(TOKEN_SECRET, payload.encode("ascii"), hashlib.sha256).digest()).decode("ascii").rstrip("=")
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        padded = payload + "=" * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        if int(time.time() * 1000) > int(data["exp"]):
            return None
        return int(data["uid"])
    except Exception:
        return None


def parse_json(raw: str | None, fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def row_to_dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
    return dict(row) if row is not None else None


def get_user_by_id(user_id: int) -> dict[str, Any] | None:
    row = DB.execute(
        """SELECT id, name, email, role, organization, department, branch, graduation_year,
                  cgpa, title, bio, location, avatar_initials, theme_preference
           FROM users WHERE id = ?""",
        (user_id,),
    ).fetchone()
    return row_to_dict(row)


def get_latest_assessment(user_id: int) -> dict[str, Any] | None:
    row = DB.execute("SELECT * FROM assessments WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,)).fetchone()
    if not row:
        return None
    return {
        "id": row["id"],
        "userId": row["user_id"],
        "technicalScores": parse_json(row["technical_scores"], {}),
        "softScores": parse_json(row["soft_scores"], {}),
        "aptitudeScore": row["aptitude_score"],
        "aptitudeTotal": row["aptitude_total"],
        "aptitudeAnswers": parse_json(row["aptitude_answers"], {}),
        "careerInterests": parse_json(row["career_interests"], []),
        "durationSeconds": row["duration_seconds"],
        "overallReadiness": row["overall_readiness"],
        "strengths": parse_json(row["strengths"], []),
        "skillGaps": parse_json(row["skill_gaps"], []),
        "recommendedRoles": parse_json(row["recommended_roles"], []),
        "aiRecommendations": parse_json(row["ai_recommendations"], []),
        "completedAt": row["completed_at"],
    }


def init_schema() -> None:
    DB.executescript(
        """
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
        """
    )
    DB.commit()


def seed_if_empty() -> None:
    cnt = DB.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if cnt > 0:
        return
    pw = hash_password("Demo@2026")
    cur = DB.cursor()

    def add_user(*args: Any) -> int:
        cur.execute(
            """INSERT INTO users (name, email, password_hash, role, organization, department, branch,
                                  graduation_year, cgpa, title, bio, location, avatar_initials, theme_preference)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'dark')""",
            args,
        )
        return int(cur.lastrowid)

    s1 = add_user("Aarav Sharma", "student@aic.edu", pw, "student", "National Institute of Technology", "School of Computing", "Computer Science & Engineering", 2026, 8.8, "Final-Year B.Tech CS • Full-Stack & Cloud", "Building scalable developer tools and distributed web applications.", "Bengaluru, India", "AS")
    s2 = add_user("Priya Nair", "priya@aic.edu", pw, "student", "National Institute of Technology", "School of Computing", "AI & Data Science", 2026, 9.1, "B.Tech AI & DS • Applied ML Researcher", "Focused on LLM evaluation and tabular ML pipelines.", "Hyderabad, India", "PN")
    s3 = add_user("Rohan Verma", "rohan@aic.edu", pw, "student", "National Institute of Technology", "Electronics & Systems", "Electronics & Communication", 2027, 8.1, "Pre-Final Year ECE • Embedded & Cloud IoT", "Interested in edge computing and platform reliability.", "Pune, India", "RV")
    fac = add_user("Dr. Meera Kulkarni", "faculty@aic.edu", pw, "academician", "National Institute of Technology", "Computer Science & Engineering", "Distributed Systems Lab", None, None, "Associate Professor & Industry Research Lead", "Leading applied research in cloud-native telemetry and curriculum modernization.", "Bengaluru, India", "MK")
    ind1 = add_user("Elena Vance", "industry@aic.edu", pw, "industry", "LinearCloud Systems", "University Talent & Developer Relations", "", None, None, "Head of Early Careers & Academia Partnerships", "Partnering with leading engineering universities for internships and full-time hiring.", "Bengaluru / Remote", "EV")
    ind2 = add_user("Vikram Mehta", "vikram@quantumlattice.io", pw, "industry", "QuantumLattice AI", "Applied AI Engineering", "", None, None, "VP Engineering & Research Collaborations", "Hiring applied ML engineers and sponsoring faculty consultancy projects.", "Hyderabad, India", "VM")
    inst = add_user("Prof. Rajesh Iyer", "institution@aic.edu", pw, "institution", "National Institute of Technology", "Career Development & Industry Relations Cell", "", None, None, "Dean of Industry Relations & Placements", "Overseeing institutional skill readiness, campus placements, and academic verifications.", "Bengaluru, India", "RI")

    skills_seed = [
        ("TypeScript & React", "technical", 94, 75, "Modern component architecture and strict TypeScript web engineering."),
        ("Node.js & APIs", "technical", 90, 74, "REST/GraphQL service design, authentication, and observability."),
        ("Python & Data Science", "technical", 92, 75, "Data wrangling, scientific computing, and automation."),
        ("SQL & Databases", "technical", 88, 72, "Relational schema modeling, query optimization, and indexing."),
        ("Cloud & DevOps", "technical", 91, 72, "Containers, CI/CD automation, Linux, and cloud deployment."),
        ("Applied AI & ML", "technical", 95, 70, "Model evaluation, feature engineering, RAG workflows, and APIs."),
        ("Cybersecurity", "technical", 85, 68, "Application security, OWASP mitigation, and IAM."),
        ("Communication", "soft", 93, 75, "Structured technical writing and stakeholder updates."),
        ("Problem Solving", "soft", 96, 78, "Root-cause analysis and algorithmic decomposition."),
        ("Teamwork", "soft", 90, 75, "Cross-functional collaboration and code reviews."),
        ("Leadership", "soft", 82, 70, "Initiative ownership and mentoring peers."),
        ("Adaptability", "soft", 87, 74, "Rapidly ramping up on unfamiliar frameworks."),
    ]
    cur.executemany("INSERT INTO skills_catalog (name, category, industry_demand, benchmark_score, description) VALUES (?, ?, ?, ?, ?)", skills_seed)
    benchmarks = [{"name": s[0], "category": s[1], "demand": s[2], "benchmark": s[3]} for s in skills_seed]

    def save_assess(uid: int, tech: dict[str, int], soft: dict[str, int], ans: dict[str, int], interests: list[str], dur: int) -> None:
        ev = evaluate_assessment(tech, soft, ans, benchmarks, interests)
        cur.execute(
            """INSERT INTO assessments (user_id, technical_scores, soft_scores, aptitude_score, aptitude_total,
                                        aptitude_answers, career_interests, duration_seconds, overall_readiness,
                                        strengths, skill_gaps, recommended_roles, ai_recommendations)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                uid, json.dumps(tech), json.dumps(soft), ev["aptitudeScore"], ev["aptitudeTotal"],
                json.dumps(ans), json.dumps(interests), dur, ev["overallReadiness"],
                json.dumps(ev["strengths"]), json.dumps(ev["skillGaps"]), json.dumps(ev["recommendedRoles"]), json.dumps(ev["aiRecommendations"]),
            ),
        )

    save_assess(s1, {"TypeScript & React": 86, "Node.js & APIs": 82, "Python & Data Science": 71, "SQL & Databases": 79, "Cloud & DevOps": 58, "Applied AI & ML": 62, "Cybersecurity": 54}, {"Communication": 84, "Problem Solving": 88, "Teamwork": 82, "Leadership": 76, "Adaptability": 85}, {"apt-1": 2, "apt-2": 1, "apt-3": 1, "apt-4": 1, "apt-5": 2, "apt-6": 2}, ["Full-Stack Software Engineer"], 640)
    save_assess(s2, {"TypeScript & React": 70, "Node.js & APIs": 68, "Python & Data Science": 92, "SQL & Databases": 84, "Cloud & DevOps": 69, "Applied AI & ML": 90, "Cybersecurity": 60}, {"Communication": 86, "Problem Solving": 91, "Teamwork": 85, "Leadership": 81, "Adaptability": 88}, {"apt-1": 2, "apt-2": 1, "apt-3": 1, "apt-4": 1, "apt-5": 2, "apt-6": 2}, ["Applied AI / ML Engineer"], 590)
    save_assess(s3, {"TypeScript & React": 62, "Node.js & APIs": 65, "Python & Data Science": 74, "SQL & Databases": 64, "Cloud & DevOps": 79, "Applied AI & ML": 55, "Cybersecurity": 72}, {"Communication": 74, "Problem Solving": 79, "Teamwork": 80, "Leadership": 72, "Adaptability": 78}, {"apt-1": 2, "apt-2": 1, "apt-3": 1, "apt-4": 0, "apt-5": 2, "apt-6": 1}, ["Cloud & Platform Engineer"], 710)

    cur.execute("INSERT INTO learning_programs (provider_id, title, provider_name, type, description, target_skills, duration, mode, seats, level) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (ind1, "Production Cloud & Kubernetes Engineering", "LinearCloud Academy", "certification", "Hands-on Docker, CI/CD, Kubernetes, and observability certification.", json.dumps(["Cloud & DevOps", "Node.js & APIs"]), "4 Weeks", "Online", 120, "Intermediate"))
    p1 = cur.lastrowid
    cur.execute("INSERT INTO learning_programs (provider_id, title, provider_name, type, description, target_skills, duration, mode, seats, level) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (ind2, "Applied LLM & RAG Systems Bootcamp", "QuantumLattice Labs", "training", "Build and benchmark retrieval-augmented AI systems.", json.dumps(["Applied AI & ML", "Python & Data Science"]), "6 Weeks", "Hybrid", 80, "Intermediate"))
    cur.execute("INSERT INTO learning_programs (provider_id, title, provider_name, type, description, target_skills, duration, mode, seats, level) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (ind1, "Full-Stack TypeScript & System Design Mentorship", "LinearCloud Systems Team", "mentorship", "Weekly architecture reviews with staff engineers.", json.dumps(["TypeScript & React", "SQL & Databases"]), "5 Weeks", "Online", 40, "Advanced"))
    p4 = cur.lastrowid

    cur.execute("INSERT INTO program_enrollments (program_id, user_id, progress, status, certificate_code, completed_at) VALUES (?, ?, 100, 'completed', 'AIC-LC-2026-8841', datetime('now'))", (p4, s1))
    cur.execute("INSERT INTO program_enrollments (program_id, user_id, progress, status) VALUES (?, ?, 45, 'in_progress')", (p1, s1))

    cur.execute("INSERT INTO opportunities (company_id, kind, title, company_name, company_domain, location, work_mode, compensation, duration, min_readiness, min_cgpa, eligibility_criteria, required_skills, description, responsibilities, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (ind1, "internship", "Software Engineering Intern — Product Platform", "LinearCloud Systems", "Cloud SaaS", "Bengaluru, India", "Hybrid", "₹45,000 / month", "6 Months", 70, 7.5, "Final/Pre-Final CS/IT/ECE with CGPA >= 7.5", json.dumps(["TypeScript & React", "Node.js & APIs", "SQL & Databases", "Problem Solving"]), "Build real-time workflow telemetry and developer dashboards.", json.dumps(["Ship TypeScript + React features", "Optimize SQL query latency"]), "2026-12-30"))
    o1 = cur.lastrowid
    cur.execute("INSERT INTO opportunities (company_id, kind, title, company_name, company_domain, location, work_mode, compensation, duration, min_readiness, min_cgpa, eligibility_criteria, required_skills, description, responsibilities, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (ind2, "internship", "Applied AI & Data Engineering Intern", "QuantumLattice AI", "AI Infrastructure", "Hyderabad, India", "Remote", "₹50,000 / month", "4 Months", 72, 7.8, "Strong Python & ML evaluation; CGPA >= 7.8", json.dumps(["Python & Data Science", "Applied AI & ML", "SQL & Databases"]), "Build automated LLM evaluation harnesses and data pipelines.", json.dumps(["Design reproducible Python pipelines"]), "2027-01-12"))
    o2 = cur.lastrowid
    cur.execute("INSERT INTO opportunities (company_id, kind, title, company_name, company_domain, location, work_mode, compensation, duration, min_readiness, min_cgpa, eligibility_criteria, required_skills, description, responsibilities, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (ind1, "placement", "Associate Full-Stack Engineer (2026 Grad)", "LinearCloud Systems", "Cloud SaaS", "Bengaluru, India", "Hybrid", "₹16.5 LPA", "Full-Time", 75, 7.5, "2026 graduating cohort across CSE/IT/AI&DS", json.dumps(["TypeScript & React", "Node.js & APIs", "Cloud & DevOps", "SQL & Databases", "Communication"]), "Full-time entry-level role delivering scalable SaaS APIs.", json.dumps(["Own product verticals end-to-end"]), "2027-01-20"))
    o3 = cur.lastrowid

    cur.execute("INSERT INTO applications (opportunity_id, student_id, status, match_score, cover_note, progress_percent, mentor_feedback, timeline) VALUES (?, ?, 'interview', 85, 'Built distributed telemetry in TypeScript.', 65, 'Strong technical screen.', ?)", (o1, s1, json.dumps([{"stage": "Applied", "date": "2026-12-01", "note": "Submitted portfolio"}, {"stage": "Interview", "date": "2026-12-09", "note": "Technical round scheduled"}])))
    cur.execute("INSERT INTO applications (opportunity_id, student_id, status, match_score, cover_note, progress_percent, mentor_feedback, timeline) VALUES (?, ?, 'offered', 92, 'Published RAG benchmarking suite.', 90, 'Offer extended.', ?)", (o2, s2, json.dumps([{"stage": "Applied", "date": "2026-11-22", "note": "Submitted ML portfolio"}, {"stage": "Offered", "date": "2026-12-06", "note": "Offer letter issued"}])))
    cur.execute("INSERT INTO saved_opportunities (user_id, opportunity_id) VALUES (?, ?)", (s1, o3))

    cur.execute("INSERT INTO faculty_opportunities (posted_by, kind, title, organization, domain, duration, funding_or_honorarium, description, required_expertise, deadline) VALUES (?, 'faculty_internship', 'Summer Faculty Immersion in Distributed Cloud Systems', 'LinearCloud Systems', 'Cloud Architecture', '8 Weeks', '₹1,20,000 Fellowship', 'Co-design distributed systems labs with LinearCloud architects.', ?, '2027-02-01')", (ind1, json.dumps(["Distributed Systems", "Cloud Native"])))
    fo1 = cur.lastrowid
    cur.execute("INSERT INTO faculty_opportunities (posted_by, kind, title, organization, domain, duration, funding_or_honorarium, description, required_expertise, deadline) VALUES (?, 'fdp', 'National FDP: Integrating AI-Assisted Engineering', 'NIT Academic Innovation Center', 'Pedagogy & AI', '2 Weeks', 'AICTE Recognized', 'Equip educators with industry case studies and rubrics.', ?, '2027-01-15')", (inst, json.dumps(["Curriculum Modernization", "AI Tools"])))
    cur.execute("INSERT INTO faculty_applications (faculty_opportunity_id, academician_id, proposal_summary, status, progress_notes) VALUES (?, ?, 'Translate tracing case studies into 4-credit lab.', 'approved', 'Milestone 1 signed.')", (fo1, fac))

    cur.execute("INSERT INTO collaborations (creator_id, kind, title, description, host_org, target_audience, event_date, status, seats) VALUES (?, 'innovation_challenge', 'LinearCloud FinOps & Telemetry Hackathon 2026', '48-hour student-faculty challenge optimizing cloud latency.', 'LinearCloud Systems', 'both', '2026-12-22', 'upcoming', 120)", (ind1,))
    c1 = cur.lastrowid
    cur.execute("INSERT INTO collaboration_participants (collaboration_id, user_id, role_in_collab) VALUES (?, ?, 'Team Lead')", (c1, s1))

    cur.execute("INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, verified_by, credential_url) VALUES (?, 'project', 'PulseTrace — Distributed Latency Monitor', 'NIT Systems Capstone', 'Nov 2026', 'OpenTelemetry trace collector with interactive flamegraphs.', ?, 1, 'Dr. Meera Kulkarni', 'https://github.com/aarav-sharma/pulsetrace')", (s1, json.dumps(["TypeScript", "React", "Python"])))
    cur.execute("INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, verified_by, credential_url) VALUES (?, 'certification', 'Full-Stack TypeScript & System Design Mentorship', 'LinearCloud Systems Team', 'Dec 2026', 'Completed 5-week industry mentorship.', ?, 1, 'LinearCloud Systems', 'AIC-LC-2026-8841')", (s1, json.dumps(["TypeScript & React", "SQL & Databases"])))

    sample_resume = "AARAV SHARMA\nB.Tech CS (2026) | CGPA: 8.80\nSkills: Python, TypeScript, React, SQL, Docker\n"
    (UPLOADS_DIR / "aarav_sharma_resume.txt").write_text(sample_resume, encoding="utf-8")
    cur.execute("INSERT INTO documents (user_id, doc_type, title, file_name, mime_type, file_size, storage_path, verified, verified_by) VALUES (?, 'resume', 'Aarav Sharma — Software Engineering Resume', 'aarav_sharma_resume.txt', 'text/plain', ?, 'aarav_sharma_resume.txt', 1, 'NIT Placement Cell')", (s1, len(sample_resume.encode("utf-8"))))

    cur.executemany(
        "INSERT INTO integration_records (provider_name, category, status, last_sync_at, synced_count, details) VALUES (?, ?, 'connected', datetime('now'), ?, ?)",
        [
            ("Coursera & NPTEL Learning Sync", "Learning & MOOCs", 342, "Synchronizes MOOC credits into student portfolios."),
            ("Institutional Academic SIS / ERP", "Institutional Database", 1240, "Imports verified CGPA, branch, and cohort metadata."),
        ],
    )
    cur.execute("INSERT INTO notifications (user_id, title, message, type, link_tab) VALUES (?, 'Interview Scheduled', 'Software Engineering Intern moved to Technical Interview.', 'success', 'internships')", (s1,))
    cur.execute("INSERT INTO chat_messages (user_id, role, content) VALUES (?, 'assistant', 'Welcome back, **Aarav**. Ask me about closing your **Cloud & DevOps** gap or matched internships.')", (s1,))
    DB.commit()


class AICHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        return

    def send_json(self, status: int, data: Any, extra_headers: list[tuple[str, str]] | None = None) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def read_body(self) -> bytes:
        length = int(self.headers.get("Content-Length", "0"))
        return self.rfile.read(length) if length > 0 else b""

    def read_json(self) -> dict[str, Any]:
        raw = self.read_body()
        if not raw:
            return {}
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def get_current_user(self) -> dict[str, Any] | None:
        cookie_header = self.headers.get("Cookie", "")
        if not cookie_header:
            return None
        cookie = SimpleCookie()
        cookie.load(cookie_header)
        morsel = cookie.get(SESSION_COOKIE)
        if not morsel:
            return None
        uid = verify_token(morsel.value)
        return get_user_by_id(uid) if uid else None

    def require_user(self, roles: tuple[str, ...] | None = None) -> dict[str, Any] | None:
        user = self.get_current_user()
        if not user:
            self.send_json(401, {"error": "Authentication required"})
            return None
        if roles and user["role"] not in roles:
            self.send_json(403, {"error": f"Forbidden: requires {' or '.join(roles)} role"})
            return None
        return user

    def serve_static(self, req_path: str) -> None:
        if not DIST_DIR.exists():
            self.send_json(404, {"error": "Frontend build (dist/) not found"})
            return
        rel = req_path.lstrip("/") or "index.html"
        target = (DIST_DIR / rel).resolve()
        if not str(target).startswith(str(DIST_DIR.resolve())) or not target.is_file():
            target = DIST_DIR / "index.html"
        data = target.read_bytes()
        mime, _ = mimetypes.guess_type(str(target))
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if not path.startswith("/api/"):
            self.serve_static(path)
            return

        if path == "/api/health":
            self.send_json(200, {"ok": True, "runtime": "python-stdlib", "service": "academia-industry-connect"})
            return

        if path == "/api/auth/me":
            user = self.require_user()
            if user:
                self.send_json(200, {"user": user})
            return

        if path == "/api/notifications":
            user = self.require_user()
            if not user:
                return
            rows = [dict(r) for r in DB.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20", (user["id"],)).fetchall()]
            self.send_json(200, {"notifications": rows})
            return

        if path == "/api/search":
            user = self.require_user()
            if not user:
                return
            q = (qs.get("q", [""])[0]).strip()
            if not q:
                self.send_json(200, {"results": []})
                return
            like = f"%{q}%"
            opps = [dict(r) for r in DB.execute("SELECT id, title, company_name as subtitle, kind as category, 'opportunities' as tab FROM opportunities WHERE title LIKE ? OR company_name LIKE ? LIMIT 5", (like, like)).fetchall()]
            progs = [dict(r) for r in DB.execute("SELECT id, title, provider_name as subtitle, type as category, 'programs' as tab FROM learning_programs WHERE title LIKE ? OR provider_name LIKE ? LIMIT 4", (like, like)).fetchall()]
            collabs = [dict(r) for r in DB.execute("SELECT id, title, host_org as subtitle, kind as category, 'collaboration' as tab FROM collaborations WHERE title LIKE ? OR host_org LIKE ? LIMIT 4", (like, like)).fetchall()]
            self.send_json(200, {"results": opps + progs + collabs})
            return

        if path == "/api/skills/catalog":
            user = self.require_user()
            if not user:
                return
            skills = [dict(r) for r in DB.execute("SELECT * FROM skills_catalog ORDER BY category ASC, industry_demand DESC").fetchall()]
            safe_qs = [{k: q[k] for k in ("id", "category", "question", "options")} for q in APTITUDE_QUESTIONS]
            self.send_json(200, {"skills": skills, "aptitudeQuestions": safe_qs})
            return

        if path == "/api/assessments/latest":
            user = self.require_user()
            if user:
                self.send_json(200, {"assessment": get_latest_assessment(user["id"])})
            return

        if path == "/api/opportunities":
            user = self.require_user()
            if not user:
                return
            assess = get_latest_assessment(user["id"])
            scores = {**assess["technicalScores"], **assess["softScores"]} if assess else {}
            readiness = assess["overallReadiness"] if assess else 60
            saved = {r[0] for r in DB.execute("SELECT opportunity_id FROM saved_opportunities WHERE user_id = ?", (user["id"],)).fetchall()}
            apps = {r[0]: r[1] for r in DB.execute("SELECT opportunity_id, status FROM applications WHERE student_id = ?", (user["id"],)).fetchall()}
            rows = DB.execute("SELECT o.*, (SELECT COUNT(*) FROM applications a WHERE a.opportunity_id = o.id) as applicant_count FROM opportunities o ORDER BY o.id DESC").fetchall()
            out = []
            for r in rows:
                d = dict(r)
                req_skills = parse_json(d["required_skills"], [])
                m = compute_opportunity_match(req_skills, d["min_readiness"], d["min_cgpa"], scores, readiness, user["cgpa"])
                d["required_skills"] = req_skills
                d["responsibilities"] = parse_json(d["responsibilities"], [])
                d.update(m)
                d["saved"] = d["id"] in saved
                d["applicationStatus"] = apps.get(d["id"])
                out.append(d)
            self.send_json(200, {"opportunities": out})
            return

        if path == "/api/applications":
            user = self.require_user()
            if not user:
                return
            if user["role"] == "student":
                rows = DB.execute("SELECT a.*, o.title as opportunity_title, o.company_name, o.kind, o.location, o.work_mode, o.compensation, o.duration, o.deadline FROM applications a JOIN opportunities o ON o.id = a.opportunity_id WHERE a.student_id = ? ORDER BY a.id DESC", (user["id"],)).fetchall()
            elif user["role"] == "industry":
                rows = DB.execute("SELECT a.*, o.title as opportunity_title, o.company_name, o.kind, o.location, o.work_mode, u.name as student_name, u.email as student_email, u.branch as student_branch, u.cgpa as student_cgpa, u.graduation_year, u.avatar_initials FROM applications a JOIN opportunities o ON o.id = a.opportunity_id JOIN users u ON u.id = a.student_id WHERE o.company_id = ? ORDER BY a.match_score DESC, a.id DESC", (user["id"],)).fetchall()
            else:
                rows = DB.execute("SELECT a.*, o.title as opportunity_title, o.company_name, o.kind, u.name as student_name, u.branch as student_branch, u.cgpa as student_cgpa FROM applications a JOIN opportunities o ON o.id = a.opportunity_id JOIN users u ON u.id = a.student_id ORDER BY a.id DESC").fetchall()
            out = []
            for r in rows:
                d = dict(r)
                d["timeline"] = parse_json(d["timeline"], [])
                out.append(d)
            self.send_json(200, {"applications": out})
            return

        if path == "/api/programs":
            user = self.require_user()
            if not user:
                return
            enrolls = {r["program_id"]: dict(r) for r in DB.execute("SELECT program_id, progress, status, certificate_code FROM program_enrollments WHERE user_id = ?", (user["id"],)).fetchall()}
            out = []
            for r in DB.execute("SELECT * FROM learning_programs ORDER BY id DESC").fetchall():
                d = dict(r)
                d["target_skills"] = parse_json(d["target_skills"], [])
                d["certification_offered"] = bool(d["certification_offered"])
                d["enrollment"] = enrolls.get(d["id"])
                out.append(d)
            self.send_json(200, {"programs": out})
            return

        if path == "/api/portfolio":
            user = self.require_user()
            if not user:
                return
            target_id = int(qs.get("studentId", [str(user["id"])])[0])
            student = get_user_by_id(target_id)
            if not student:
                self.send_json(404, {"error": "Student not found"})
                return
            items = []
            for r in DB.execute("SELECT * FROM portfolio_items WHERE student_id = ? ORDER BY verified DESC, id DESC", (target_id,)).fetchall():
                d = dict(r)
                d["tech_stack"] = parse_json(d["tech_stack"], [])
                d["verified"] = bool(d["verified"])
                items.append(d)
            docs = [dict(r) for r in DB.execute("SELECT id, doc_type, title, file_name, verified, verified_by, uploaded_at FROM documents WHERE user_id = ? ORDER BY id DESC", (target_id,)).fetchall()]
            self.send_json(200, {"student": student, "assessment": get_latest_assessment(target_id), "items": items, "documents": docs})
            return

        if path == "/api/faculty/opportunities":
            user = self.require_user()
            if not user:
                return
            apps = {r[0]: r[1] for r in DB.execute("SELECT faculty_opportunity_id, status FROM faculty_applications WHERE academician_id = ?", (user["id"],)).fetchall()}
            out = []
            for r in DB.execute("SELECT * FROM faculty_opportunities ORDER BY id DESC").fetchall():
                d = dict(r)
                d["required_expertise"] = parse_json(d["required_expertise"], [])
                d["applicationStatus"] = apps.get(d["id"])
                out.append(d)
            self.send_json(200, {"opportunities": out})
            return

        if path == "/api/faculty/applications":
            user = self.require_user()
            if not user:
                return
            if user["role"] == "academician":
                rows = DB.execute("SELECT fa.*, fo.title, fo.organization, fo.kind, fo.duration, fo.funding_or_honorarium FROM faculty_applications fa JOIN faculty_opportunities fo ON fo.id = fa.faculty_opportunity_id WHERE fa.academician_id = ? ORDER BY fa.id DESC", (user["id"],)).fetchall()
            else:
                rows = DB.execute("SELECT fa.*, fo.title, fo.organization, fo.kind, u.name as academician_name, u.department FROM faculty_applications fa JOIN faculty_opportunities fo ON fo.id = fa.faculty_opportunity_id JOIN users u ON u.id = fa.academician_id ORDER BY fa.id DESC").fetchall()
            self.send_json(200, {"applications": [dict(r) for r in rows]})
            return

        if path == "/api/collaborations":
            user = self.require_user()
            if not user:
                return
            joined = {r[0] for r in DB.execute("SELECT collaboration_id FROM collaboration_participants WHERE user_id = ?", (user["id"],)).fetchall()}
            out = []
            for r in DB.execute("SELECT c.*, (SELECT COUNT(*) FROM collaboration_participants cp WHERE cp.collaboration_id = c.id) as participant_count FROM collaborations c ORDER BY c.id DESC").fetchall():
                d = dict(r)
                d["joined"] = d["id"] in joined
                out.append(d)
            self.send_json(200, {"collaborations": out})
            return

        if path == "/api/documents":
            user = self.require_user()
            if not user:
                return
            if user["role"] == "institution":
                rows = DB.execute("SELECT d.*, u.name as owner_name, u.role as owner_role, u.branch as owner_branch FROM documents d JOIN users u ON u.id = d.user_id ORDER BY d.id DESC").fetchall()
            else:
                rows = DB.execute("SELECT * FROM documents WHERE user_id = ? ORDER BY id DESC", (user["id"],)).fetchall()
            self.send_json(200, {"documents": [dict(r) for r in rows]})
            return

        m_dl = re.fullmatch(r"/api/documents/(\d+)/download", path)
        if m_dl:
            user = self.require_user()
            if not user:
                return
            doc = DB.execute("SELECT * FROM documents WHERE id = ?", (int(m_dl.group(1)),)).fetchone()
            if not doc:
                self.send_json(404, {"error": "Document not found"})
                return
            if doc["user_id"] != user["id"] and user["role"] not in ("institution", "industry"):
                self.send_json(403, {"error": "Access denied"})
                return
            fp = (UPLOADS_DIR / Path(doc["storage_path"]).name).resolve()
            if not fp.is_file():
                self.send_json(404, {"error": "Stored file missing"})
                return
            data = fp.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", doc["mime_type"] or "application/octet-stream")
            self.send_header("Content-Disposition", f'attachment; filename="{doc["file_name"]}"')
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if path == "/api/chat":
            user = self.require_user()
            if not user:
                return
            out = []
            for r in DB.execute("SELECT * FROM chat_messages WHERE user_id = ? ORDER BY id ASC LIMIT 60", (user["id"],)).fetchall():
                d = dict(r)
                d["attachments"] = parse_json(d["attachments"], [])
                out.append(d)
            self.send_json(200, {"messages": out})
            return

        if path == "/api/analytics/student":
            user = self.require_user()
            if not user:
                return
            assess = get_latest_assessment(user["id"])
            verified_port = DB.execute("SELECT COUNT(*) FROM portfolio_items WHERE student_id = ? AND verified = 1", (user["id"],)).fetchone()[0]
            active_apps = DB.execute("SELECT COUNT(*) FROM applications WHERE student_id = ? AND status NOT IN ('rejected','completed')", (user["id"],)).fetchone()[0]
            enrolls = [r[0] for r in DB.execute("SELECT progress FROM program_enrollments WHERE user_id = ?", (user["id"],)).fetchall()]
            deadlines = [dict(r) for r in DB.execute("SELECT id, title, company_name, kind, deadline FROM opportunities WHERE status = 'open' ORDER BY deadline ASC LIMIT 4").fetchall()]
            self.send_json(
                200,
                {
                    "readinessScore": assess["overallReadiness"] if assess else 0,
                    "skillsVerified": (len(assess["strengths"]) if assess else 0) + verified_port,
                    "activeApplications": active_apps,
                    "learningProgress": round(sum(enrolls) / len(enrolls)) if enrolls else 0,
                    "deadlines": deadlines,
                },
            )
            return

        if path == "/api/analytics/industry":
            user = self.require_user(("industry", "institution"))
            if not user:
                return
            is_all = user["role"] == "institution"
            opp_cnt = DB.execute("SELECT COUNT(*) FROM opportunities WHERE status = 'open'" if is_all else "SELECT COUNT(*) FROM opportunities WHERE company_id = ? AND status = 'open'", () if is_all else (user["id"],)).fetchone()[0]
            apps = DB.execute("SELECT status, match_score FROM applications" if is_all else "SELECT a.status, a.match_score FROM applications a JOIN opportunities o ON o.id = a.opportunity_id WHERE o.company_id = ?", () if is_all else (user["id"],)).fetchall()
            shortlisted = sum(1 for a in apps if a["status"] in ("shortlisted", "interview", "offered", "completed"))
            offered = sum(1 for a in apps if a["status"] in ("offered", "completed"))
            cands = []
            for s in DB.execute("SELECT id, name, email, branch, cgpa, graduation_year, location, avatar_initials, title FROM users WHERE role = 'student' ORDER BY cgpa DESC").fetchall():
                d = dict(s)
                a = get_latest_assessment(d["id"])
                d["readiness"] = a["overallReadiness"] if a else 55
                d["topRole"] = a["recommendedRoles"][0]["role"] if a and a["recommendedRoles"] else "General Engineering"
                d["strengths"] = [x["skill"] for x in a["strengths"][:3]] if a else []
                d["technicalScores"] = a["technicalScores"] if a else {}
                cands.append(d)
            skill_demand = []
            for sk in DB.execute("SELECT name, industry_demand FROM skills_catalog WHERE category = 'technical'").fetchall():
                vals = [c["technicalScores"].get(sk["name"], 60) for c in cands]
                skill_demand.append({"skill": sk["name"].replace(" & ", "/"), "demand": sk["industry_demand"], "supply": round(sum(vals) / len(vals)) if vals else 65})
            self.send_json(
                200,
                {
                    "activePostings": opp_cnt,
                    "totalApplicants": len(apps),
                    "shortlistedCandidates": shortlisted,
                    "offersExtended": offered,
                    "funnelData": [
                        {"stage": "Applied", "count": len(apps)},
                        {"stage": "Shortlisted", "count": shortlisted},
                        {"stage": "Interview", "count": sum(1 for a in apps if a["status"] in ("interview", "offered", "completed"))},
                        {"stage": "Offered", "count": offered},
                    ],
                    "skillDemandData": skill_demand,
                    "candidates": cands,
                },
            )
            return

        if path == "/api/analytics/institution":
            user = self.require_user(("institution", "academician"))
            if not user:
                return
            students = [dict(r) for r in DB.execute("SELECT id, name, branch, cgpa, graduation_year FROM users WHERE role = 'student'").fetchall()]
            partners = DB.execute("SELECT COUNT(DISTINCT organization) FROM users WHERE role = 'industry'").fetchone()[0]
            apps = [dict(r) for r in DB.execute("SELECT student_id, status FROM applications").fetchall()]
            placed = {a["student_id"] for a in apps if a["status"] in ("offered", "completed")}
            interns = {a["student_id"] for a in apps}
            assessed = [(s, get_latest_assessment(s["id"])) for s in students]
            avg_r = round(sum((a["overallReadiness"] if a else 65) for _, a in assessed) / len(assessed)) if assessed else 75
            branches: dict[str, dict[str, int]] = {}
            for s, a in assessed:
                b = s["branch"] or "General"
                cur_b = branches.setdefault(b, {"total": 0, "sum": 0, "placed": 0})
                cur_b["total"] += 1
                cur_b["sum"] += a["overallReadiness"] if a else 65
                if s["id"] in placed:
                    cur_b["placed"] += 1
            branch_analytics = [{"branch": k.replace(" & ", "/").replace("Computer Science/Engineering", "CSE"), "students": v["total"], "avgReadiness": round(v["sum"] / v["total"]), "placementRate": round((v["placed"] / v["total"]) * 100)} for k, v in branches.items()]
            gap_overview = []
            for sk in DB.execute("SELECT name, benchmark_score FROM skills_catalog LIMIT 7").fetchall():
                vals = [({**a["technicalScores"], **a["softScores"]} if a else {}).get(sk["name"], 65) for _, a in assessed]
                avg = round(sum(vals) / len(vals)) if vals else 65
                gap_overview.append({"skill": sk["name"].replace(" & ", "/"), "cohortAvg": avg, "benchmark": sk["benchmark_score"], "gap": max(0, sk["benchmark_score"] - avg)})
            self.send_json(
                200,
                {
                    "totalStudents": len(students),
                    "placementRate": round((len(placed) / max(1, len(students))) * 100),
                    "industryPartnerships": partners + 6,
                    "internshipParticipation": round((len(interns) / max(1, len(students))) * 100),
                    "avgReadiness": avg_r,
                    "branchAnalytics": branch_analytics,
                    "skillGapOverview": gap_overview,
                    "employabilityTrend": [
                        {"month": "Jul", "readiness": 64, "internships": 38, "placements": 22},
                        {"month": "Aug", "readiness": 69, "internships": 49, "placements": 31},
                        {"month": "Sep", "readiness": 73, "internships": 58, "placements": 42},
                        {"month": "Oct", "readiness": 77, "internships": 68, "placements": 54},
                        {"month": "Nov", "readiness": 81, "internships": 76, "placements": 63},
                        {"month": "Dec", "readiness": avg_r, "internships": round((len(interns) / max(1, len(students))) * 100), "placements": round((len(placed) / max(1, len(students))) * 100)},
                    ],
                    "integrations": [dict(r) for r in DB.execute("SELECT * FROM integration_records ORDER BY id ASC").fetchall()],
                },
            )
            return

        self.send_json(404, {"error": "Endpoint not found"})

    def do_POST(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/auth/login":
            body = self.read_json()
            email = str(body.get("email", "")).strip().lower()
            pw = str(body.get("password", ""))
            row = DB.execute("SELECT id, password_hash FROM users WHERE email = ?", (email,)).fetchone()
            if not row or not verify_password(pw, row["password_hash"]):
                self.send_json(401, {"error": "Invalid email or password"})
                return
            token = sign_token(row["id"])
            self.send_json(200, {"user": get_user_by_id(row["id"])}, [("Set-Cookie", f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax")])
            return

        if path == "/api/auth/demo":
            body = self.read_json()
            demo_map = {"student": "student@aic.edu", "academician": "faculty@aic.edu", "industry": "industry@aic.edu", "institution": "institution@aic.edu"}
            target = demo_map.get(str(body.get("role", "")))
            if not target:
                self.send_json(400, {"error": "Invalid demo role"})
                return
            row = DB.execute("SELECT id FROM users WHERE email = ?", (target,)).fetchone()
            token = sign_token(row["id"])
            self.send_json(200, {"user": get_user_by_id(row["id"])}, [("Set-Cookie", f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax")])
            return

        if path == "/api/auth/register":
            body = self.read_json()
            name = str(body.get("name", "")).strip()
            email = str(body.get("email", "")).strip().lower()
            pw = str(body.get("password", ""))
            role = str(body.get("role", "student"))
            if not name or not email or len(pw) < 6:
                self.send_json(400, {"error": "Name, valid email, and password (6+ chars) required"})
                return
            if role not in ("student", "academician", "industry", "institution"):
                role = "student"
            if DB.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
                self.send_json(409, {"error": "Account already exists"})
                return
            initials = "".join(p[0].upper() for p in name.split()[:2]) or "AC"
            cur = DB.execute(
                "INSERT INTO users (name, email, password_hash, role, organization, branch, graduation_year, cgpa, title, avatar_initials) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (name, email, hash_password(pw), role, str(body.get("organization", "Partner Institution")), str(body.get("branch", "Computer Science & Engineering")), 2027 if role == "student" else None, 8.0 if role == "student" else None, role.title(), initials),
            )
            DB.commit()
            uid = int(cur.lastrowid)
            token = sign_token(uid)
            self.send_json(201, {"user": get_user_by_id(uid)}, [("Set-Cookie", f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax")])
            return

        if path == "/api/auth/logout":
            self.send_json(200, {"ok": True}, [("Set-Cookie", f"{SESSION_COOKIE}=; Path=/; Max-Age=0")])
            return

        if path == "/api/notifications/read-all":
            user = self.require_user()
            if user:
                DB.execute("UPDATE notifications SET read = 1 WHERE user_id = ?", (user["id"],))
                DB.commit()
                self.send_json(200, {"ok": True})
            return

        if path == "/api/assessments":
            user = self.require_user()
            if not user:
                return
            body = self.read_json()
            tech = body.get("technicalScores")
            soft = body.get("softScores")
            if not isinstance(tech, dict) or not isinstance(soft, dict):
                self.send_json(400, {"error": "Technical and soft scores required"})
                return
            bms = [{"name": r["name"], "category": r["category"], "demand": r["industry_demand"], "benchmark": r["benchmark_score"]} for r in DB.execute("SELECT * FROM skills_catalog").fetchall()]
            ev = evaluate_assessment(tech, soft, body.get("aptitudeAnswers", {}), bms, body.get("careerInterests", []))
            DB.execute(
                """INSERT INTO assessments (user_id, technical_scores, soft_scores, aptitude_score, aptitude_total,
                                            aptitude_answers, career_interests, duration_seconds, overall_readiness,
                                            strengths, skill_gaps, recommended_roles, ai_recommendations)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (user["id"], json.dumps(tech), json.dumps(soft), ev["aptitudeScore"], ev["aptitudeTotal"], json.dumps(body.get("aptitudeAnswers", {})), json.dumps(body.get("careerInterests", [])), int(body.get("durationSeconds", 0)), ev["overallReadiness"], json.dumps(ev["strengths"]), json.dumps(ev["skillGaps"]), json.dumps(ev["recommendedRoles"]), json.dumps(ev["aiRecommendations"])),
            )
            DB.commit()
            self.send_json(201, {"assessment": get_latest_assessment(user["id"])})
            return

        if path == "/api/opportunities":
            user = self.require_user(("industry", "institution"))
            if not user:
                return
            b = self.read_json()
            cur = DB.execute(
                "INSERT INTO opportunities (company_id, kind, title, company_name, company_domain, location, work_mode, compensation, duration, min_readiness, min_cgpa, eligibility_criteria, required_skills, description, responsibilities, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (user["id"], b.get("kind", "internship"), b.get("title", ""), b.get("company_name") or user["organization"], "Technology", b.get("location", "Remote"), b.get("work_mode", "Hybrid"), b.get("compensation", "Competitive"), b.get("duration", "6 Months"), 65, 7.0, "Open to eligible students", json.dumps(b.get("required_skills", [])), b.get("description", ""), "[]", b.get("deadline", "2027-02-15")),
            )
            DB.commit()
            self.send_json(201, {"id": cur.lastrowid})
            return

        m_save = re.fullmatch(r"/api/opportunities/(\d+)/save", path)
        if m_save:
            user = self.require_user()
            if not user:
                return
            oid = int(m_save.group(1))
            ex = DB.execute("SELECT id FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?", (user["id"], oid)).fetchone()
            if ex:
                DB.execute("DELETE FROM saved_opportunities WHERE id = ?", (ex["id"],))
                DB.commit()
                self.send_json(200, {"saved": False})
            else:
                DB.execute("INSERT INTO saved_opportunities (user_id, opportunity_id) VALUES (?, ?)", (user["id"], oid))
                DB.commit()
                self.send_json(200, {"saved": True})
            return

        m_apply = re.fullmatch(r"/api/opportunities/(\d+)/apply", path)
        if m_apply:
            user = self.require_user(("student",))
            if not user:
                return
            oid = int(m_apply.group(1))
            opp = DB.execute("SELECT * FROM opportunities WHERE id = ?", (oid,)).fetchone()
            if not opp:
                self.send_json(404, {"error": "Opportunity not found"})
                return
            if DB.execute("SELECT id FROM applications WHERE opportunity_id = ? AND student_id = ?", (oid, user["id"])).fetchone():
                self.send_json(409, {"error": "Already applied"})
                return
            b = self.read_json()
            assess = get_latest_assessment(user["id"])
            scores = {**assess["technicalScores"], **assess["softScores"]} if assess else {}
            m = compute_opportunity_match(parse_json(opp["required_skills"], []), opp["min_readiness"], opp["min_cgpa"], scores, assess["overallReadiness"] if assess else 60, user["cgpa"])
            tl = [{"stage": "Applied", "date": time.strftime("%Y-%m-%d"), "note": "Submitted with verified skill profile"}]
            cur = DB.execute(
                "INSERT INTO applications (opportunity_id, student_id, status, match_score, cover_note, progress_percent, resume_doc_id, timeline) VALUES (?, ?, 'applied', ?, ?, 20, ?, ?)",
                (oid, user["id"], m["matchScore"], str(b.get("coverNote", "")).strip(), b.get("resumeDocId"), json.dumps(tl)),
            )
            DB.commit()
            self.send_json(201, {"id": cur.lastrowid, "matchScore": m["matchScore"]})
            return

        if path == "/api/programs":
            user = self.require_user(("industry", "institution"))
            if not user:
                return
            b = self.read_json()
            cur = DB.execute(
                "INSERT INTO learning_programs (provider_id, title, provider_name, type, description, target_skills, duration, mode, seats, level) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (user["id"], b.get("title", ""), user["organization"] or user["name"], b.get("type", "training"), b.get("description", ""), json.dumps(b.get("target_skills", [])), b.get("duration", "4 Weeks"), b.get("mode", "Online"), int(b.get("seats", 100)), b.get("level", "Intermediate")),
            )
            DB.commit()
            self.send_json(201, {"id": cur.lastrowid})
            return

        m_enroll = re.fullmatch(r"/api/programs/(\d+)/enroll", path)
        if m_enroll:
            user = self.require_user()
            if not user:
                return
            pid = int(m_enroll.group(1))
            if DB.execute("SELECT id FROM program_enrollments WHERE program_id = ? AND user_id = ?", (pid, user["id"])).fetchone():
                self.send_json(409, {"error": "Already enrolled"})
                return
            DB.execute("INSERT INTO program_enrollments (program_id, user_id, progress, status) VALUES (?, ?, 15, 'in_progress')", (pid, user["id"]))
            DB.commit()
            self.send_json(201, {"ok": True})
            return

        if path == "/api/portfolio":
            user = self.require_user()
            if not user:
                return
            b = self.read_json()
            cur = DB.execute(
                "INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, credential_url) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)",
                (user["id"], b.get("kind", "project"), b.get("title", ""), b.get("issuer_or_org", "Independent"), b.get("date_label", ""), b.get("description", ""), json.dumps(b.get("tech_stack", [])), b.get("credential_url", "")),
            )
            DB.commit()
            self.send_json(201, {"id": cur.lastrowid})
            return

        if path == "/api/faculty/opportunities":
            user = self.require_user(("industry", "institution"))
            if not user:
                return
            b = self.read_json()
            cur = DB.execute(
                "INSERT INTO faculty_opportunities (posted_by, kind, title, organization, domain, duration, funding_or_honorarium, description, required_expertise, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (user["id"], b.get("kind", "fdp"), b.get("title", ""), user["organization"] or user["name"], b.get("domain", ""), b.get("duration", "4 Weeks"), b.get("funding_or_honorarium", "Sponsored"), b.get("description", ""), json.dumps(b.get("required_expertise", [])), b.get("deadline", "2027-02-20")),
            )
            DB.commit()
            self.send_json(201, {"id": cur.lastrowid})
            return

        m_fac = re.fullmatch(r"/api/faculty/opportunities/(\d+)/apply", path)
        if m_fac:
            user = self.require_user(("academician",))
            if not user:
                return
            b = self.read_json()
            DB.execute("INSERT INTO faculty_applications (faculty_opportunity_id, academician_id, proposal_summary, status, progress_notes) VALUES (?, ?, ?, 'submitted', 'Queued for review.')", (int(m_fac.group(1)), user["id"], str(b.get("proposalSummary", "")).strip()))
            DB.commit()
            self.send_json(201, {"ok": True})
            return

        if path == "/api/collaborations":
            user = self.require_user(("industry", "academician", "institution"))
            if not user:
                return
            b = self.read_json()
            cur = DB.execute("INSERT INTO collaborations (creator_id, kind, title, description, host_org, target_audience, event_date, status, seats) VALUES (?, ?, ?, ?, ?, ?, ?, 'upcoming', ?)", (user["id"], b.get("kind", "workshop"), b.get("title", ""), b.get("description", ""), user["organization"] or user["name"], b.get("target_audience", "both"), b.get("event_date", "2027-01-25"), int(b.get("seats", 60))))
            DB.commit()
            self.send_json(201, {"id": cur.lastrowid})
            return

        m_join = re.fullmatch(r"/api/collaborations/(\d+)/join", path)
        if m_join:
            user = self.require_user()
            if not user:
                return
            cid = int(m_join.group(1))
            ex = DB.execute("SELECT id FROM collaboration_participants WHERE collaboration_id = ? AND user_id = ?", (cid, user["id"])).fetchone()
            if ex:
                DB.execute("DELETE FROM collaboration_participants WHERE id = ?", (ex["id"],))
                DB.commit()
                self.send_json(200, {"joined": False})
            else:
                DB.execute("INSERT INTO collaboration_participants (collaboration_id, user_id, role_in_collab) VALUES (?, ?, 'Participant')", (cid, user["id"]))
                DB.commit()
                self.send_json(200, {"joined": True})
            return

        if path == "/api/documents":
            user = self.require_user()
            if not user:
                return
            raw = self.read_body()
            ctype = self.headers.get("Content-Type", "")
            msg = BytesParser(policy=email_default_policy).parsebytes(f"Content-Type: {ctype}\r\nMIME-Version: 1.0\r\n\r\n".encode("utf-8") + raw)
            fields: dict[str, str] = {}
            file_bytes = b""
            file_name = "upload.bin"
            file_mime = "application/octet-stream"
            if msg.is_multipart():
                for part in msg.iter_parts():
                    cd_name = part.get_param("name", header="Content-Disposition")
                    cd_file = part.get_filename()
                    if cd_file:
                        file_name = Path(cd_file).name
                        file_mime = part.get_content_type()
                        file_bytes = part.get_payload(decode=True) or b""
                    elif cd_name:
                        fields[cd_name] = part.get_content()
            if not file_bytes:
                self.send_json(400, {"error": "File is required"})
                return
            safe_name = f"{int(time.time())}-{secrets.token_hex(4)}{Path(file_name).suffix}"
            (UPLOADS_DIR / safe_name).write_bytes(file_bytes)
            cur = DB.execute(
                "INSERT INTO documents (user_id, doc_type, title, file_name, mime_type, file_size, storage_path) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (user["id"], fields.get("doc_type", "resume"), fields.get("title", file_name), file_name, file_mime, len(file_bytes), safe_name),
            )
            DB.commit()
            self.send_json(201, {"id": cur.lastrowid})
            return

        if path == "/api/chat":
            user = self.require_user()
            if not user:
                return
            b = self.read_json()
            message = str(b.get("message", "")).strip()
            attachments = b.get("attachments", [])
            if not message:
                self.send_json(400, {"error": "Message cannot be empty"})
                return
            DB.execute("INSERT INTO chat_messages (user_id, role, content, attachments) VALUES (?, 'user', ?, ?)", (user["id"], message, json.dumps(attachments)))
            assess = get_latest_assessment(user["id"])
            scores = {**assess["technicalScores"], **assess["softScores"]} if assess else {}
            readiness = assess["overallReadiness"] if assess else 72
            opps = [dict(r) for r in DB.execute("SELECT title, company_name, kind, required_skills, min_readiness, min_cgpa FROM opportunities WHERE status = 'open'").fetchall()]
            ranked = sorted(
                [{"title": o["title"], "company_name": o["company_name"], "kind": o["kind"], "matchScore": compute_opportunity_match(parse_json(o["required_skills"], []), o["min_readiness"], o["min_cgpa"], scores, readiness, user["cgpa"])["matchScore"]} for o in opps],
                key=lambda x: x["matchScore"],
                reverse=True,
            )
            progs = [dict(r) for r in DB.execute("SELECT title, provider_name, duration FROM learning_programs ORDER BY id DESC").fetchall()]
            reply = generate_assistant_reply(user["name"], user["role"], user["organization"], message, readiness, assess["strengths"] if assess else [], assess["skillGaps"] if assess else [], assess["recommendedRoles"][0] if assess and assess["recommendedRoles"] else None, ranked, progs)
            cur = DB.execute("INSERT INTO chat_messages (user_id, role, content) VALUES (?, 'assistant', ?)", (user["id"], reply))
            DB.commit()
            self.send_json(201, {"reply": {"id": cur.lastrowid, "role": "assistant", "content": reply, "attachments": [], "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ")}})
            return

        m_sync = re.fullmatch(r"/api/integrations/(\d+)/sync", path)
        if m_sync:
            user = self.require_user(("institution",))
            if not user:
                return
            iid = int(m_sync.group(1))
            row = DB.execute("SELECT synced_count FROM integration_records WHERE id = ?", (iid,)).fetchone()
            if not row:
                self.send_json(404, {"error": "Integration not found"})
                return
            nxt = int(row["synced_count"]) + 7
            DB.execute("UPDATE integration_records SET synced_count = ?, last_sync_at = datetime('now') WHERE id = ?", (nxt, iid))
            DB.commit()
            self.send_json(200, {"ok": True, "synced_count": nxt})
            return

        self.send_json(404, {"error": "Endpoint not found"})

    def do_PATCH(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/profile":
            user = self.require_user()
            if not user:
                return
            b = self.read_json()
            name = str(b.get("name") or user["name"]).strip()
            initials = "".join(p[0].upper() for p in name.split()[:2]) or user["avatar_initials"]
            theme = b.get("theme_preference") if b.get("theme_preference") in ("dark", "light") else user["theme_preference"]
            DB.execute(
                "UPDATE users SET name=?, organization=?, department=?, branch=?, graduation_year=?, cgpa=?, title=?, bio=?, location=?, avatar_initials=?, theme_preference=? WHERE id=?",
                (name, b.get("organization", user["organization"]), b.get("department", user["department"]), b.get("branch", user["branch"]), b.get("graduation_year", user["graduation_year"]), b.get("cgpa", user["cgpa"]), b.get("title", user["title"]), b.get("bio", user["bio"]), b.get("location", user["location"]), initials, theme, user["id"]),
            )
            DB.commit()
            self.send_json(200, {"user": get_user_by_id(user["id"])})
            return

        m_app = re.fullmatch(r"/api/applications/(\d+)", path)
        if m_app:
            user = self.require_user(("industry", "institution"))
            if not user:
                return
            aid = int(m_app.group(1))
            ex = DB.execute("SELECT a.*, o.title as opp_title, o.company_name, o.kind FROM applications a JOIN opportunities o ON o.id = a.opportunity_id WHERE a.id = ?", (aid,)).fetchone()
            if not ex:
                self.send_json(404, {"error": "Not found"})
                return
            b = self.read_json()
            nxt_status = b.get("status", ex["status"])
            tl = parse_json(ex["timeline"], [])
            if b.get("status") and b["status"] != ex["status"]:
                tl.append({"stage": nxt_status.title(), "date": time.strftime("%Y-%m-%d"), "note": b.get("mentor_feedback") or f"Updated to {nxt_status}"})
            DB.execute(
                "UPDATE applications SET status=?, progress_percent=?, mentor_feedback=?, completion_remarks=?, timeline=?, updated_at=datetime('now') WHERE id=?",
                (nxt_status, int(b.get("progress_percent", ex["progress_percent"])), b.get("mentor_feedback", ex["mentor_feedback"]), b.get("completion_remarks", ex["completion_remarks"]), json.dumps(tl), aid),
            )
            if nxt_status == "completed" and ex["status"] != "completed":
                DB.execute("INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, verified_by) VALUES (?, 'internship', ?, ?, ?, ?, '[]', 1, ?)", (ex["student_id"], ex["opp_title"], ex["company_name"], time.strftime("%Y-%m"), b.get("completion_remarks") or "Completed with mentor sign-off.", ex["company_name"]))
            DB.commit()
            self.send_json(200, {"ok": True})
            return

        m_prog = re.fullmatch(r"/api/programs/(\d+)/progress", path)
        if m_prog:
            user = self.require_user()
            if not user:
                return
            pid = int(m_prog.group(1))
            prog = DB.execute("SELECT * FROM learning_programs WHERE id = ?", (pid,)).fetchone()
            if not prog:
                self.send_json(404, {"error": "Program not found"})
                return
            b = self.read_json()
            pct = min(100, max(0, int(b.get("progress", 0))))
            status = "completed" if pct >= 100 else "in_progress"
            cert = f"AIC-{pid}-{user['id']}-{secrets.token_hex(2).upper()}" if status == "completed" else None
            DB.execute("UPDATE program_enrollments SET progress=?, status=?, certificate_code=COALESCE(certificate_code, ?) WHERE program_id=? AND user_id=?", (pct, status, cert, pid, user["id"]))
            if status == "completed":
                DB.execute("INSERT OR IGNORE INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, verified_by, credential_url) VALUES (?, 'certification', ?, ?, ?, 'Completed industry program.', ?, 1, ?, ?)", (user["id"], prog["title"], prog["provider_name"], time.strftime("%Y-%m"), prog["target_skills"], prog["provider_name"], cert or ""))
            DB.commit()
            self.send_json(200, {"progress": pct, "status": status, "certificateCode": cert})
            return

        m_pv = re.fullmatch(r"/api/portfolio/(\d+)/verify", path)
        if m_pv:
            user = self.require_user(("institution", "industry", "academician"))
            if user:
                DB.execute("UPDATE portfolio_items SET verified = 1, verified_by = ? WHERE id = ?", (f"{user['name']} ({user['organization']})", int(m_pv.group(1))))
                DB.commit()
                self.send_json(200, {"ok": True})
            return

        m_fa = re.fullmatch(r"/api/faculty/applications/(\d+)", path)
        if m_fa:
            user = self.require_user(("industry", "institution"))
            if user:
                b = self.read_json()
                DB.execute("UPDATE faculty_applications SET status=?, progress_notes=COALESCE(?, progress_notes), updated_at=datetime('now') WHERE id=?", (b.get("status", "approved"), b.get("progress_notes"), int(m_fa.group(1))))
                DB.commit()
                self.send_json(200, {"ok": True})
            return

        m_dv = re.fullmatch(r"/api/documents/(\d+)/verify", path)
        if m_dv:
            user = self.require_user(("institution", "industry"))
            if user:
                DB.execute("UPDATE documents SET verified = 1, verified_by = ? WHERE id = ?", (f"{user['name']} ({user['organization']})", int(m_dv.group(1))))
                DB.commit()
                self.send_json(200, {"ok": True})
            return

        self.send_json(404, {"error": "Endpoint not found"})

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/chat":
            user = self.require_user()
            if user:
                DB.execute("DELETE FROM chat_messages WHERE user_id = ?", (user["id"],))
                DB.commit()
                self.send_json(200, {"ok": True})
            return

        m_p = re.fullmatch(r"/api/portfolio/(\d+)", path)
        if m_p:
            user = self.require_user()
            if user:
                DB.execute("DELETE FROM portfolio_items WHERE id = ? AND student_id = ?", (int(m_p.group(1)), user["id"]))
                DB.commit()
                self.send_json(200, {"ok": True})
            return

        m_d = re.fullmatch(r"/api/documents/(\d+)", path)
        if m_d:
            user = self.require_user()
            if not user:
                return
            did = int(m_d.group(1))
            doc = DB.execute("SELECT storage_path, user_id FROM documents WHERE id = ?", (did,)).fetchone()
            if doc and (doc["user_id"] == user["id"] or user["role"] == "institution"):
                fp = UPLOADS_DIR / Path(doc["storage_path"]).name
                if fp.is_file():
                    fp.unlink()
                DB.execute("DELETE FROM documents WHERE id = ?", (did,))
                DB.commit()
            self.send_json(200, {"ok": True})
            return

        self.send_json(404, {"error": "Endpoint not found"})


if __name__ == "__main__":
    init_schema()
    seed_if_empty()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), AICHandler)
    print(f"AIC Python Server listening on http://127.0.0.1:{PORT}")
    server.serve_forever()
