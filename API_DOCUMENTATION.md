# Career Match AI — REST API Documentation

All endpoints are served by Express (`server/index.ts`) under `/api`. Authentication uses an `HttpOnly` signed cookie (`aic_session`) set on login/register/demo sign-in.

## 1. Health & Authentication

| Method | Endpoint | Auth / Role | Purpose | Request Body | Response (`200` / `201`) |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Public | Server health check | — | `{ ok: true, service, time }` |
| `POST` | `/api/auth/login` | Public | Email & password sign-in | `{ email, password }` | `{ user }` + sets `aic_session` cookie |
| `POST` | `/api/auth/demo` | Public | One-click demo role sign-in | `{ role: 'student' \| 'academician' \| 'industry' \| 'institution' }` | `{ user }` + sets `aic_session` cookie |
| `POST` | `/api/auth/register` | Public | Create new user account | `{ name, email, password, role?, organization?, department?, branch? }` | `{ user }` (`201`) + sets cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie | — | `{ ok: true }` |
| `GET` | `/api/auth/me` | `requireAuth` | Fetch current authenticated user | — | `{ user }` |

## 2. Profile & Notifications & Search

| Method | Endpoint | Auth / Role | Purpose | Request Body / Query | Response |
|---|---|---|---|---|---|
| `GET` | `/api/profile` | `requireAuth` | Get full profile + completion % | — | `{ user }` |
| `PATCH` | `/api/profile` | `requireAuth` | Update personal, academic, career, or theme fields | `{ name?, phone?, location?, linkedin_url?, github_url?, organization?, university?, degree?, branch?, current_year?, semester?, cgpa?, graduation_year?, career_interests?, preferred_roles?, preferred_industries?, preferred_location?, career_objective?, theme_preference? }` | `{ user }` |
| `POST` | `/api/profile/photo` | `requireAuth` | Upload profile image | `multipart/form-data` (`photo` file) | `{ photo_url, user }` |
| `GET` | `/api/profile/photo/:userId` | `requireAuth` | Serve user's stored profile photo safely from `users.photo_url` | — | Image binary file |
| `GET` | `/api/notifications` | `requireAuth` | Fetch latest 20 notifications | — | `{ notifications: NotificationItem[] }` |
| `POST` | `/api/notifications/read-all` | `requireAuth` | Mark all user notifications read | — | `{ ok: true }` |
| `GET` | `/api/search` | `requireAuth` | Global search across opportunities, programs, collaborations | Query `?q=<term>` | `{ results: SearchResult[] }` |

## 3. My Skills & Skill Verification

| Method | Endpoint | Auth / Role | Purpose | Request Body / Query | Response |
|---|---|---|---|---|---|
| `GET` | `/api/skills` | `requireAuth` | List authenticated user's skills | Query `?category=&q=` | `{ skills: StudentSkill[], categories: string[] }` |
| `POST` | `/api/skills` | `requireAuth` | Add new skill (forced `Self-declared`) | `{ name, category, proficiency_level, experience_duration?, description? }` | `{ skill }` (`201`) |
| `PATCH` | `/api/skills/:id` | `requireAuth` (owner) | Update own skill details | `{ name?, category?, proficiency_level?, experience_duration?, description? }` | `{ skill }` |
| `DELETE` | `/api/skills/:id` | `requireAuth` (owner) | Delete own skill | — | `{ ok: true }` |
| `POST` | `/api/skills/:id/submit-certificate` | `requireAuth` (owner) | Upload certificate; sets status `Pending review` | `multipart/form-data` (`file`, `title?`, `issuer?`) | `{ skill }` |
| `GET` | `/api/skills/verification-queue` | `institution`, `industry` | List pending certificate verification requests | — | `{ queue: StudentSkill[] }` |
| `PATCH` | `/api/skills/:id/review` | `institution`, `industry` | Approve (`Certificate verified`) or reject (`Self-declared`) | `{ decision: 'approve' \| 'reject', note? }` | `{ ok: true }` |
| `GET` | `/api/skills/:id/quiz` | `requireAuth` (owner) | Fetch 3 domain-aware verification questions for a skill | — | `{ skillId, skillName, questions }` |
| `POST` | `/api/skills/:id/verify-quiz` | `requireAuth` (owner) | Grade quiz (`>= 2/3` upgrades skill to `Assessment verified`) | `{ answers }` | `{ passed, scorePercent, correctCount, total, skill }` |

## 4. Skill Assessment & AI Skill Gap Analysis

| Method | Endpoint | Auth / Role | Purpose | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/skills/catalog` | `requireAuth` | Fetch benchmark skills & aptitude questions (without answers) | — | `{ skills, aptitudeQuestions }` |
| `GET` | `/api/assessments/latest` | `requireAuth` | Fetch latest assessment result | — | `{ assessment }` |
| `POST` | `/api/assessments` | `requireAuth` | Score assessment, generate role matches, auto-verify qualifying skills | `{ technicalScores, softScores, aptitudeAnswers?, careerInterests?, durationSeconds? }` | `{ assessment, verifiedUpdatedCount }` (`201`) |
| `GET` | `/api/skill-gap/roles` | `requireAuth` | List 8 target career role blueprints | — | `{ roles }` |
| `GET` | `/api/skill-gap/latest` | `requireAuth` | Fetch student's latest saved gap report | — | `{ report }` |
| `POST` | `/api/skill-gap/analyze` | `requireAuth` | Analyze student's actual skills vs target role | `{ targetRole }` | `{ report }` (`201`) |

## 5. Opportunities, Applications & Learning Programs

| Method | Endpoint | Auth / Role | Purpose | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/opportunities` | `requireAuth` | List openings with personalized match score & save/apply flags | — | `{ opportunities }` |
| `POST` | `/api/opportunities` | `industry`, `institution` | Publish internship, project, apprenticeship, or placement | `{ kind, title, location, work_mode, compensation, duration, required_skills, description, deadline, ... }` | `{ id }` (`201`) |
| `POST` | `/api/opportunities/:id/save` | `requireAuth` | Toggle saved bookmark | — | `{ saved: boolean }` |
| `POST` | `/api/opportunities/:id/apply` | `student` | Submit application with optional resume doc | `{ coverNote?, resumeDocId? }` | `{ id, matchScore }` (`201`) |
| `GET` | `/api/applications` | `requireAuth` | List own apps (`student`), company apps (`industry`), or all | — | `{ applications }` |
| `PATCH` | `/api/applications/:id` | `industry`, `institution` | Update stage, progress %, mentor feedback; `completed` adds portfolio item | `{ status?, progress_percent?, mentor_feedback?, completion_remarks? }` | `{ ok: true }` |
| `GET` | `/api/programs` | `requireAuth` | List learning programs + enrollment progress | — | `{ programs }` |
| `POST` | `/api/programs` | `industry`, `institution` | Publish training, certification, workshop, or mentorship | `{ title, type, description, target_skills, duration, mode, level?, seats? }` | `{ id }` (`201`) |
| `POST` | `/api/programs/:id/enroll` | `requireAuth` | Enroll user in program | — | `{ ok: true }` (`201`) |
| `PATCH` | `/api/programs/:id/progress` | `requireAuth` | Update progress (at `100`, issues cert code & adds verified portfolio item) | `{ progress }` | `{ progress, status, certificateCode }` |

## 6. Portfolio, Academician, Collaboration, Documents & Chat

| Method | Endpoint | Auth / Role | Purpose | Request Body / Query | Response |
|---|---|---|---|---|---|
| `GET` | `/api/portfolio` | `requireAuth` | Get own or `?studentId=` portfolio | Query `?studentId=` | `{ student, assessment, items, documents }` |
| `POST` | `/api/portfolio` | `requireAuth` | Add portfolio project/cert/internship/achievement | `{ kind, title, issuer_or_org, date_label, description, tech_stack?, credential_url? }` | `{ id }` (`201`) |
| `DELETE` | `/api/portfolio/:id` | `requireAuth` (owner) | Delete own portfolio entry | — | `{ ok: true }` |
| `PATCH` | `/api/portfolio/:id/verify` | `institution`, `industry`, `academician` | Mark portfolio item verified | — | `{ ok: true }` |
| `GET` | `/api/faculty/opportunities` | `requireAuth` | List faculty internships, FDPs, consultancy, research | — | `{ opportunities }` |
| `POST` | `/api/faculty/opportunities` | `industry`, `institution` | Publish faculty opportunity | `{ kind, title, domain, duration, funding_or_honorarium, description, required_expertise, deadline }` | `{ id }` (`201`) |
| `POST` | `/api/faculty/opportunities/:id/apply` | `academician` | Submit faculty proposal | `{ proposalSummary }` | `{ ok: true }` (`201`) |
| `GET` | `/api/faculty/applications` | `requireAuth` | List faculty applications | — | `{ applications }` |
| `PATCH` | `/api/faculty/applications/:id` | `industry`, `institution` | Update faculty proposal status & notes | `{ status, progress_notes? }` | `{ ok: true }` |
| `GET` | `/api/collaborations` | `requireAuth` | List collaboration initiatives | — | `{ collaborations }` |
| `POST` | `/api/collaborations` | `industry`, `academician`, `institution` | Create workshop/challenge/mentorship/partnership | `{ kind, title, description, target_audience, event_date, seats? }` | `{ id }` (`201`) |
| `POST` | `/api/collaborations/:id/join` | `requireAuth` | Join or leave collaboration | — | `{ joined: boolean }` |
| `GET` | `/api/documents` | `requireAuth` | List own docs (or all docs for `institution`) | — | `{ documents }` |
| `POST` | `/api/documents` | `requireAuth` | Upload file (max 10 MB) | `multipart/form-data` (`file`, `doc_type`, `title`) | `{ id }` (`201`) |
| `GET` | `/api/documents/:id/download` | `requireAuth` (owner/admin/industry) | Download stored file | — | File download stream |
| `PATCH` | `/api/documents/:id/verify` | `institution`, `industry` | Mark document verified | — | `{ ok: true }` |
| `DELETE` | `/api/documents/:id` | `requireAuth` (owner/`institution`) | Delete file from disk & DB | — | `{ ok: true }` |
| `POST` | `/api/documents/:id/extract-skills` | `requireAuth` (owner) | Extract recognized skills from uploaded resume text | — | `{ documentId, fileName, detectedSkills }` |
| `GET` | `/api/chat` | `requireAuth` | Fetch user's last 60 chat messages | — | `{ messages }` |
| `POST` | `/api/chat` | `requireAuth` | Send prompt & receive profile-grounded reply | `{ message, attachments? }` | `{ reply }` (`201`) |
| `DELETE` | `/api/chat` | `requireAuth` | Clear user's chat history | — | `{ ok: true }` |

## 7. Analytics & Integrations

| Method | Endpoint | Auth / Role | Purpose | Response |
|---|---|---|---|---|
| `GET` | `/api/analytics/student` | `requireAuth` | Student dashboard KPIs, real skill chart data, deadlines | `{ readinessScore, skillsVerified, totalSkills, skillsRequiringImprovement, profileCompletion, activeApplications, learningProgress, skillChartData, deadlines }` |
| `GET` | `/api/analytics/industry` | `industry`, `institution` | Recruitment KPIs, funnel, skill demand vs supply, candidates | `{ activePostings, totalApplicants, shortlistedCandidates, offersExtended, funnelData, skillDemandData, candidates }` |
| `GET` | `/api/analytics/institution` | `institution`, `academician` | Campus readiness, placement rate, branch analytics, gaps, trend, integrations | `{ totalStudents, placementRate, industryPartnerships, internshipParticipation, avgReadiness, branchAnalytics, skillGapOverview, employabilityTrend, integrations }` |
| `POST` | `/api/integrations/:id/sync` | `institution` | Trigger integration record sync update | `{ ok: true, synced_count }` |
