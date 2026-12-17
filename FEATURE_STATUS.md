# Career Match AI — Feature Status Audit

This audit reflects the verified state of `server/`, `src/`, `tests/`, and `dist/` after final hardening and automated integration testing.

| Feature / Module | Classification | Implementation Details & Notes |
|---|---|---|
| **Email/Password Registration & Login** | **Fully functional** | `scrypt` salted password hashing, duplicate check, rate-limited auth endpoints, HMAC-signed `HttpOnly` cookie (`secure` in production), demo role switcher. |
| **Role-Based Access Control (RBAC)** | **Fully functional** | `requireAuth` and `requireRole(...)` enforced on backend endpoints; verified `401`/`403` responses in `npm test`. |
| **Forgot Password** | **Frontend only** | Opens a guidance modal (`AuthScreen.tsx`) explaining institutional SSO and demo credentials; no SMTP reset email flow exists. |
| **Google / OAuth Login** | **Not implemented** | No external OAuth provider is configured. |
| **3D Landing Page (`LandingPage.tsx`)** | **Needs testing** | React Three Fiber (`NeuralSphereScene`) + scroll parallax + 8 sections; Vite production build passed cleanly, live browser WebGL rendering unverified on this host due to unavailable Chrome remote debugging. |
| **3D Split-Screen Login (`AuthScreen.tsx`)** | **Needs testing** | Interactive 3D neural sphere + glassmorphism login/register panel with mobile/WebGL fallback; auth APIs tested, visual WebGL rendering awaits direct browser inspection. |
| **Student Dashboard & 3D Readiness Sphere** | **Fully functional** *(3D widget: Needs testing)* | 8 live SQLite KPIs + real `student_skills` bar chart verified via `npm test`. |
| **My Profile (`MyProfileView.tsx`)** | **Fully functional** | Personal, Academic, and Career fields, tag editors, image-validated photo upload (`POST /api/profile/photo`), CGPA validation (`0–10`), and completion %. |
| **My Skills (`MySkillsView.tsx`)** | **Fully functional** | Add, edit, delete, search, filter across 11 predefined + custom categories, `Beginner`–`Expert` proficiency levels, and strict user ownership checks (`404` on cross-student access). |
| **Skill Verification System** | **Fully functional** | Enforces `Self-declared` on manual add; supports general Assessment auto-verification, Per-Skill 3-question Quiz verification (`Assessment verified`), and Certificate upload (`Pending review`) → Institution/Industry review (`Certificate verified`). |
| **Skill Assessment & Radar Chart** | **Fully functional** | 4-step timed evaluation + server-graded aptitude quiz + Radar results + auto-verification hook. |
| **AI Skill Gap Analysis (`AISkillGapView.tsx`)** | **Partially functional** | 8 target roles, visual charts, missing-skill explanations, and roadmap verified via `rule-based` fallback. Real Gemini (`gemini-2.0-flash`) path runs when `GEMINI_API_KEY` is configured. |
| **Career Recommendations** | **Fully functional** | Compatibility scores, matched vs. missing skills, salary bands, and linked certifications from SQLite. |
| **Internships, Placements & Application Tracker** | **Fully functional** | Search, filters, bookmark toggle, 1-click apply with resume attachment, timeline stages, and mentor feedback. |
| **Industry Learning Programs** | **Fully functional** | Browse, publish, enroll, update progress, and auto-issue verified credential codes into student portfolios. |
| **Digital Portfolio & Public Preview** | **Fully functional** | Verified skills/items CRUD, public preview toggle, print-to-PDF CSS, and privacy scoping (hides private email/phone and unverified docs from non-owners). |
| **Academician Portal & Collaboration Hub** | **Fully functional** | Faculty internships/FDPs/consultancy/research proposals and cross-campus collaboration events. |
| **AI Career Assistant Chatbot** | **Partially functional** | SQLite history, prompt chips, document context attachment reading, and optional Gemini (`gemini-2.0-flash`) integration with rule-based fallback (`rule-based` active when `GEMINI_API_KEY` is unset). |
| **Resume Skill Extraction** | **Fully functional** | Extracts recognized technical/soft skills from uploaded resumes (`POST /api/documents/:id/extract-skills`) and imports missing skills into **My Skills** as `Self-declared`. |
| **Document Management Vault** | **Fully functional** | Multipart upload with strict extension filtering (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.txt`, `.md`, `.csv`, `.doc`, `.docx`), gated download, delete, and admin verification. |
| **Industry & Institution Dashboards** | **Fully functional** | Live SQLite KPIs, funnel/skill-demand charts, branch readiness, cohort skill gaps, and SQLite-derived `employabilityTrend`. |
| **External Integrations (MOOCs / SIS)** | **Partially functional** | `Sync Now` updates local `integration_records` in SQLite; no live external Coursera/AWS/ERP API calls are made. |
| **RAG / Vector DB / Embeddings** | **Not implemented** | No vector store or embedding pipeline exists in the repository. |
| **Automated Test Suite (`npm test`)** | **Fully functional** | `tests/api.test.ts` (`node --test`) passes `9/9` integration tests covering auth, RBAC, validation, skill CRUD, quiz/cert verification, upload filter, resume skill extraction, and portfolio privacy. |
| **Deployment Config** | **Fully functional** | Includes `Dockerfile` and `.env.example`. |
