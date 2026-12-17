# Career Match AI — Project Roadmap & Technical Audit

This roadmap prioritizes real bugs, gaps, security items, and next development stages identified directly in the current codebase.

## 1. Priority 0 — Security & Data Hardening

1. **Enforce Session Secret & Cookie Flags (`server/auth.ts`, `server/index.ts`)**:
   - Require `AIC_SESSION_SECRET` in production (`NODE_ENV === 'production'`) instead of using a development fallback string, and enable `secure: true` on `aic_session` cookies behind HTTPS.
2. **Restrict File Upload Types & Photo Access (`server/index.ts`)**:
   - Add a strict MIME-type and extension allowlist (`pdf`, `png`, `jpg`, `jpeg`, `webp`, `txt`, `docx`) to `multer` `fileFilter` for `/api/documents` and `/api/profile/photo`.
   - Authenticate or map `/api/profile/photo/:userId` to the user's stored `photo_url` rather than reading arbitrary `?f=` filenames from `UPLOADS_DIR`.
3. **Scope Public Portfolio Output (`GET /api/portfolio`)**:
   - Strip private `email`, `phone`, and non-public documents when `studentId !== req.user.id`.
4. **Rate Limiting & Demo Guard**:
   - Add request rate limiting on `/api/auth/login`, `/api/auth/register`, and `/api/skill-gap/analyze` (especially when `GEMINI_API_KEY` is active).
   - Gate `POST /api/auth/demo` behind an explicit environment flag (`ENABLE_DEMO_AUTH=true`) for non-demo production deployments.

## 2. Priority 1 — Existing Bugs & Functional Gaps

1. **Sync or Deprecate `app.py` / `python_engine.py`**:
   - Currently `app.py` and `python_engine.py` lack `student_skills`, `skill_gap_reports`, and extended `users` profile endpoints (`/api/skills`, `/api/skill-gap/*`, `/api/profile`). Either bring them to full parity with `server/index.ts` or archive them clearly so both runtimes do not diverge.
2. **Live Historical Analytics (`GET /api/analytics/institution`)**:
   - Months `Jul`–`Nov` in `employabilityTrend` are static baseline values (only `Dec` reflects live SQLite rows). Replace with time-bucketed queries against `assessments.completed_at` and `applications.updated_at`.
3. **Skill-Specific Assessment Quizzes**:
   - `POST /api/assessments` currently evaluates a fixed 12-skill catalog + 6 general aptitude questions. Add targeted per-skill micro-quizzes (e.g., C++, Python, RAG, React, Docker) so students can earn `Assessment verified` badges for custom skills directly.
4. **Live Browser / WebGL E2E Verification**:
   - Chrome DevTools could not connect on this host (`DevToolsActivePort` missing). Run Playwright or Chrome DevTools checks across desktop (`1440×900`) and mobile (`390×844`) viewports to verify zero WebGL or console warnings in production.

## 3. Priority 2 — AI & Feature Enhancements

1. **Upgrade AI Career Assistant to Gemini + Context Grounding (`POST /api/chat`)**:
   - Connect `generateAssistantReply()` to `gemini-2.0-flash` when `GEMINI_API_KEY` is present (keeping the rule-based responder as fallback) and parse attached document text instead of storing filenames only.
2. **Automated Resume Parser & Skill Extraction**:
   - Parse uploaded PDF/DOCX resumes (`documents` where `doc_type = 'resume'`) to suggest missing entries for **My Skills** and prefill **My Profile** (still marked `Self-declared` until verified).
3. **Real Forgot-Password & Email Notifications**:
   - Replace the informational modal in `AuthScreen.tsx` with signed single-use reset tokens and transactional email delivery.
4. **Real External Integrations**:
   - Replace simulated `integration_records` sync increments with OAuth/webhook adapters for campus SIS/ERP imports and verified MOOC badge verification.

## 4. Priority 3 — Performance & Maintainability

1. **Optimize Three.js Bundle Weight**:
   - `three-vendor` builds to `1,164.89 kB` (`322.13 kB` gzip). Although lazy-loaded (`NeuralSphereScene`, `ReadinessSphereWidget`), switching Drei imports or using pure `three` primitives where possible can shrink the 3D chunk further.
2. **Automated Test Suite**:
   - Add a Vitest / `node:test` integration test script (`npm test`) covering auth, ownership enforcement, skill verification state transitions, and skill-gap analysis against an isolated temporary SQLite database.
3. **Database Scaling Path**:
   - For multi-instance cloud hosting, abstract `server/db.ts` queries behind a repository layer so SQLite can transition to PostgreSQL when concurrent write scaling is required.
