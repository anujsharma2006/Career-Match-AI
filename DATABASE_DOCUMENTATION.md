# Career Match AI — Database Documentation

## Database Engine & Note on MongoDB

- **Actual Database Engine Used**: **SQLite** via Node.js 24 built-in `node:sqlite` (`DatabaseSync`), stored at `data/aic.sqlite` with `PRAGMA journal_mode = WAL;` and `PRAGMA foreign_keys = ON;`.
- **MongoDB Status**: **No MongoDB or Mongoose models exist** in this codebase. All data models are relational SQLite tables defined and migrated in `server/db.ts` and seeded idempotently in `server/seed.ts`.
- **Schema Evolution**: `initSchema()` creates tables with `CREATE TABLE IF NOT EXISTS` and runs `ensureUserCol()` via `PRAGMA table_info(users)` to append extended profile columns safely onto existing databases.

---

## Entity-Relationship Overview

```text
users (1) ──< (N) student_skills ──> (0..1) documents (certificate_doc_id)
users (1) ──< (N) assessments
users (1) ──< (N) skill_gap_reports
users (1) ──< (N) portfolio_items
users (1) ──< (N) documents
users (1) ──< (N) chat_messages
users (1) ──< (N) notifications
users (1) ──< (N) opportunities ──< (N) applications >── (1) users (student_id)
users (1) ──< (N) saved_opportunities >── (1) opportunities
users (1) ──< (N) learning_programs ──< (N) program_enrollments >── (1) users
users (1) ──< (N) faculty_opportunities ──< (N) faculty_applications >── (1) users
users (1) ──< (N) collaborations ──< (N) collaboration_participants >── (1) users
```

---

## Tables & Schemas (19 Tables)

### 1. `users`
Stores authentication credentials, role (`student`, `academician`, `industry`, `institution`), personal info, academic metadata, and career preferences.
- **Primary Key**: `id` (`INTEGER`)
- **Unique**: `email` (`TEXT`)
- **Core Fields**: `name`, `email`, `password_hash` (`scrypt` salt:hash), `role`, `organization` (college/company), `department`, `branch`, `graduation_year`, `cgpa`, `title`, `bio`, `location`, `avatar_initials`, `theme_preference` (`dark` | `light`), `created_at`
- **Extended Profile Columns** (added via migration): `phone`, `linkedin_url`, `github_url`, `photo_url`, `university`, `degree`, `current_year`, `semester`, `career_interests` (JSON), `preferred_roles` (JSON), `preferred_industries` (JSON), `preferred_location`, `career_objective`

### 2. `student_skills`
Stores each student's personal skill inventory and verification lifecycle.
- **Primary Key**: `id`
- **Foreign Keys**: `user_id → users(id) ON DELETE CASCADE`, `certificate_doc_id → documents(id) ON DELETE SET NULL`
- **Unique Constraint**: `UNIQUE(user_id, name)`
- **Fields**: `name`, `category`, `proficiency_level` (`Beginner` | `Intermediate` | `Advanced` | `Expert`), `proficiency_score` (`35` | `60` | `82` | `95`), `experience_duration`, `description`, `verification_status` (`Self-declared` | `Assessment verified` | `Certificate verified` | `Pending review`), `verification_note`, `certificate_doc_id`, `verified_by`, `date_added`, `updated_at`

### 3. `skills_catalog`
Reference benchmarks for the Skill Assessment module (`12` seeded technical and soft skills).
- **Fields**: `id`, `name` (`UNIQUE`), `category` (`technical` | `soft`), `industry_demand` (`0–100`), `benchmark_score` (`0–100`), `description`

### 4. `assessments`
Stores completed 4-step student skill and aptitude evaluations.
- **Foreign Key**: `user_id → users(id) ON DELETE CASCADE`
- **Fields**: `technical_scores` (JSON), `soft_scores` (JSON), `aptitude_score`, `aptitude_total`, `aptitude_answers` (JSON), `career_interests` (JSON), `duration_seconds`, `overall_readiness`, `strengths` (JSON), `skill_gaps` (JSON), `recommended_roles` (JSON), `ai_recommendations` (JSON), `completed_at`

### 5. `skill_gap_reports`
Stores generated role-specific gap analysis reports.
- **Foreign Key**: `user_id → users(id) ON DELETE CASCADE`
- **Fields**: `id`, `user_id`, `target_role`, `readiness_score`, `ai_provider` (`gemini` | `rule-based`), `report_json` (JSON), `created_at`

### 6. `learning_programs` & 7. `program_enrollments`
- **`learning_programs`**: `id`, `provider_id → users(id)`, `title`, `provider_name`, `type` (`training` | `certification` | `workshop` | `mentorship`), `description`, `target_skills` (JSON), `duration`, `mode`, `certification_offered`, `seats`, `level`, `created_at`
- **`program_enrollments`**: `id`, `program_id → learning_programs(id)`, `user_id → users(id)`, `progress` (`0–100`), `status` (`enrolled` | `in_progress` | `completed`), `certificate_code`, `enrolled_at`, `completed_at`, `UNIQUE(program_id, user_id)`

### 8. `opportunities`, 9. `saved_opportunities` & 10. `applications`
- **`opportunities`**: `id`, `company_id → users(id)`, `kind` (`internship` | `project` | `apprenticeship` | `placement`), `title`, `company_name`, `company_domain`, `location`, `work_mode` (`Remote` | `Hybrid` | `On-site`), `compensation`, `duration`, `min_readiness`, `min_cgpa`, `eligibility_criteria`, `required_skills` (JSON), `description`, `responsibilities` (JSON), `deadline`, `status` (`open` | `closed`), `created_at`
- **`saved_opportunities`**: `id`, `user_id → users(id)`, `opportunity_id → opportunities(id)`, `saved_at`, `UNIQUE(user_id, opportunity_id)`
- **`applications`**: `id`, `opportunity_id → opportunities(id)`, `student_id → users(id)`, `status` (`applied` | `shortlisted` | `interview` | `offered` | `completed` | `rejected`), `match_score`, `cover_note`, `progress_percent`, `mentor_feedback`, `completion_remarks`, `resume_doc_id`, `timeline` (JSON), `applied_at`, `updated_at`, `UNIQUE(opportunity_id, student_id)`

### 11. `faculty_opportunities` & 12. `faculty_applications`
- **`faculty_opportunities`**: `id`, `posted_by → users(id)`, `kind` (`faculty_internship` | `industrial_training` | `fdp` | `consultancy` | `research_project`), `title`, `organization`, `domain`, `duration`, `funding_or_honorarium`, `description`, `required_expertise` (JSON), `deadline`, `status`, `created_at`
- **`faculty_applications`**: `id`, `faculty_opportunity_id → faculty_opportunities(id)`, `academician_id → users(id)`, `proposal_summary`, `status` (`submitted` | `under_review` | `approved` | `active` | `completed`), `progress_notes`, `updated_at`, `UNIQUE(faculty_opportunity_id, academician_id)`

### 13. `collaborations` & 14. `collaboration_participants`
- **`collaborations`**: `id`, `creator_id → users(id)`, `kind` (`mentorship` | `workshop` | `guest_lecture` | `innovation_challenge` | `live_project` | `research_partnership`), `title`, `description`, `host_org`, `target_audience` (`students` | `academicians` | `both`), `event_date`, `status` (`upcoming` | `active` | `completed`), `seats`, `created_at`
- **`collaboration_participants`**: `id`, `collaboration_id → collaborations(id)`, `user_id → users(id)`, `role_in_collab`, `joined_at`, `UNIQUE(collaboration_id, user_id)`

### 15. `portfolio_items`
- `id`, `student_id → users(id)`, `kind` (`skill` | `certification` | `project` | `internship` | `achievement`), `title`, `issuer_or_org`, `date_label`, `description`, `tech_stack` (JSON), `verified` (`0`/`1`), `verified_by`, `credential_url`, `created_at`

### 16. `documents`
Metadata for files stored on disk in `data/uploads/`:
- `id`, `user_id → users(id)`, `doc_type` (`resume` | `certificate` | `internship_report` | `academic_record`), `title`, `file_name`, `mime_type`, `file_size`, `storage_path`, `verified` (`0`/`1`), `verified_by`, `uploaded_at`

### 17. `integration_records`, 18. `chat_messages` & 19. `notifications`
- **`integration_records`**: `id`, `provider_name` (`UNIQUE`), `category`, `status`, `last_sync_at`, `synced_count`, `details`
- **`chat_messages`**: `id`, `user_id → users(id)`, `session_id`, `role` (`user` | `assistant`), `content`, `attachments` (JSON), `created_at`
- **`notifications`**: `id`, `user_id → users(id)`, `title`, `message`, `type`, `read` (`0`/`1`), `link_tab`, `created_at`

---

## Key Data Flows

1. **Skill Verification Data Flow**:
   - Manual add (`POST /api/skills`) → inserts `student_skills` with `verification_status = 'Self-declared'`.
   - Assessment completion (`POST /api/assessments`) → inserts `assessments` and upgrades qualifying `Self-declared` rows in `student_skills` to `'Assessment verified'`.
   - Certificate upload (`POST /api/skills/:id/submit-certificate`) → writes file to `data/uploads/`, inserts `documents`, sets `student_skills.certificate_doc_id`, marks `verification_status = 'Pending review'`, and notifies `institution` admins. Admin review (`PATCH /api/skills/:id/review`) updates both `student_skills` and `documents` to verified.
2. **Completion → Portfolio Automation**:
   - Completing a learning program (`PATCH /api/programs/:id/progress` with `100`) or an internship (`PATCH /api/applications/:id` with `status: 'completed'`) automatically inserts a verified entry into `portfolio_items`.
