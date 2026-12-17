# Career Match AI — Project Overview

**Tagline:** *Your Skills. Your Future. Your Career.*

## 1. Project Purpose & Problem Statement

Bridging academia and industry suffers from fragmented tooling: students track resumes, courses, and job applications in separate places without objective feedback on skill readiness; universities lack real-time visibility into cohort skill gaps and placement velocity; faculty struggle to discover sponsored industry projects and Faculty Development Programs (FDPs); and recruiters spend excessive effort filtering unverified student profiles.

**Career Match AI** solves this with a centralized, role-based Academia–Industry Collaboration and Career Intelligence platform built as a unified web application. It connects skill evaluation, skill verification, AI-assisted gap analysis, personalized learning programs, verified digital portfolios, internships, placements, and academic–industry collaborations in one database-backed workspace.

## 2. Main Objectives

1. **Standardized Skill Profiling & Verification**: Evaluate technical, soft-skill, and analytical aptitude readiness while separating self-declared skills from assessment-verified and certificate-verified credentials.
2. **Actionable Skill-Gap Intelligence**: Compare a student's actual skill inventory against industry target role blueprints, explaining why missing skills matter and mapping them to learning resources.
3. **Transparent Opportunity Matching**: Rank internships, live projects, apprenticeships, and placement openings by skill compatibility and academic eligibility.
4. **Verified Digital Portfolios**: Consolidate verified skills, completed learning programs, internships, projects, and uploaded documents into a recruiter-ready, printable/exportable portfolio.
5. **Cross-Ecosystem Collaboration**: Provide dedicated workflows for academicians (FDPs, consultancy, research grants), industry partners (candidate shortlisting, mentor feedback, postings), and institutions (employability trends, branch analytics, credential verification, external syncs).

## 3. Target Users & Available Roles

The application enforces role-based access across four user roles (`users.role`):

| Role | Code Identifier | Primary Focus |
|---|---|---|
| **Student** | `student` | Skill profiling, verification, gap analysis, internships, placements, learning, digital portfolio, AI assistant |
| **Academician** | `academician` | Faculty internships, industrial training, FDPs, consultancy, collaborative R&D proposals, workshops |
| **Industry Partner** | `industry` | Posting roles & learning programs, AI-ranked candidate shortlisting, mentor feedback, recruitment analytics |
| **Institution / TPO** | `institution` | Cohort employability analytics, branch-wise readiness, skill-gap heatmaps, document/skill verification, SIS/MOOC sync |

## 4. Platform Features

- **Public 3D Landing & Split-Screen Auth**: Interactive React Three Fiber neural sphere hero, 8 informational sections, WebGL/mobile fallbacks, and glassmorphism Sign In / Registration / Demo Role switcher.
- **Student Dashboard**: Live SQLite KPIs (`Industry Readiness Score`, `Skills Verified`, `Active Applications`, `Learning Progress`, `Total Skills`, `Verified Skills`, `Skills Requiring Improvement`, `Profile Completion`), 3D readiness sphere widget, actual-vs-target proficiency bar chart, recommended opportunities, deadlines, and roadmap.
- **My Profile**: Personal, Academic, and Career metadata management, profile photo upload, and real-time profile completion percentage.
- **My Skills & Verification**: Full CRUD skill inventory across 11 predefined categories plus custom categories, proficiency levels (`Beginner`–`Expert`), search/filtering, and 3-tier verification (`Self-declared`, `Assessment verified`, `Certificate verified` via `Pending review`).
- **Skill Assessment**: Timed 4-stage assessment (Technical, Soft Skills, 6-question Aptitude Quiz, Career Interests) with Radar chart results and automatic upgrade of qualifying `Self-declared` skills to `Assessment verified`.
- **AI Skill Gap Analysis**: Role-target analysis across 8 engineering/analytics roles with Gemini integration (when configured) and rule-based fallback, visual proficiency comparison chart, gap explanations, certifications, and 6-week roadmap.
- **Career Recommendations**: Compatibility-ranked job tracks, salary ranges, YoY growth, matched vs. missing skills, and linked learning programs.
- **Internships, Placements & Application Tracker**: Search/filter discovery, compatibility scoring, bookmarking, 1-click apply with resume attachment, and stage-by-stage timeline tracking.
- **Learning Programs**: Company-backed certifications, workshops, training, and mentorships with progress tracking and automatic verified certificate issuance.
- **Digital Portfolio**: Public preview mode, PDF print/export, verified credential badges, projects, internships, achievements, and resume downloads.
- **Collaboration Hub**: Innovation challenges, guest lectures, workshops, mentorship cohorts, live projects, and research partnerships.
- **AI Career Assistant**: Persistent chat interface with prompt chips, document/profile context attachments, and Markdown responses.
- **Secure Document Vault**: Multipart file upload/download/delete and institutional verification queue for both documents and student skill certificates.
- **Industry & Institution Analytics**: Recharts recruitment funnel, skill demand-vs-supply comparison, branch-wise placement bar charts, 6-month employability trends, and integration sync triggers.

## 5. Complete User Journeys by Role

### Student Journey
1. Arrives at the 3D Landing Page → clicks **Get Started** or **Sign In** (or selects Student Demo).
2. Completes **My Profile** (personal links, college/CGPA, career interests) to raise profile completion.
3. Populates **My Skills** with programming languages, frameworks, and tools (initially `Self-declared`).
4. Completes **Skill Assessment** (auto-verifying qualifying skills as `Assessment verified`) or uploads certificates on specific skills (entering `Pending review`).
5. Opens **AI Skill Gap Analysis**, selects a target role (e.g., *Full Stack Developer*), reviews missing skills, and enrolls in recommended **Learning Programs**.
6. Discovers matched **Internships** and **Placements**, bookmarks/applies with an attached resume from **Documents**, and tracks recruiter feedback on the timeline.
7. Shares or exports **My Portfolio** and consults the **AI Career Assistant** for interview and study guidance.

### Academician Journey
1. Signs in to the Academician Portal → browses **Faculty & FDPs** filtered by Faculty Internships, Industrial Training, FDPs, Consultancy, or Research Projects.
2. Submits a structured proposal (`POST /api/faculty/opportunities/:id/apply`) and monitors approval/milestone notes.
3. Joins or hosts cross-campus initiatives in **Collaboration** and accesses **Documents** / **AI Career Assistant**.

### Industry Partner Journey
1. Signs in to the Industry Dashboard → reviews active postings, total applicants, shortlisted counts, recruitment funnel, and skill demand-vs-supply analytics.
2. Publishes new **Internships & Projects**, **Placements**, **Learning Programs**, **Faculty Partnerships**, or **Collaboration** events.
3. Opens **Candidates & Pipeline**, inspects student verified portfolios, advances candidate stages (`shortlisted` → `interview` → `offered` → `completed`), and logs mentor feedback (marking an internship `completed` automatically adds a verified internship entry to the student's portfolio).
4. Reviews pending student documents or skill certificates under verification workflows.

### Institution / TPO Journey
1. Signs in to **Institution Analytics** → monitors total students, placement rate, industry partnerships, internship participation, branch-wise readiness, cohort skill gaps, and 6-month employability trends.
2. Opens **Verification & Docs** → inspects pending student skill certificates and uploaded documents, approving or returning them.
3. Triggers **Sync Now** on connected external registries (MOOCs, SIS/ERP) and publishes institutional FDPs or campus placement listings.
