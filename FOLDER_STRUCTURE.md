# Career Match AI — Folder & File Structure

Excluding generated directories (`node_modules/`, `dist/`, `data/`), the repository is organized cleanly across root config/documentation, the Express/SQLite backend (`server/`), and the React/Three.js frontend (`src/`).

```text
career match/
├── index.html                          # Entry HTML, Inter font, Career Match AI title & SVG favicon
├── package.json                        # Scripts (dev, build, typecheck, start) & npm dependencies
├── package-lock.json                   # Locked dependency tree
├── tsconfig.json                       # Strict TypeScript config (NodeNext, allowImportingTsExtensions)
├── vite.config.ts                      # Vite + React + Tailwind v4 + /api proxy + manualChunks
├── README.md                           # Project overview and local run instructions
├── app.py                              # Optional legacy Python stdlib HTTP server (no student_skills parity)
├── python_engine.py                    # Optional legacy Python matching/assessment helpers
│
├── data/                               # Runtime-generated local persistence (gitignored/runtime)
│   ├── aic.sqlite                      # SQLite database (WAL mode, 19 tables)
│   └── uploads/                        # Uploaded resumes, certificates, and profile photos
│
├── dist/                               # Production Vite build output served by server/index.ts
│
├── server/                             # Node 24 native-TS Express backend
│   ├── index.ts                        # Express app, Multer uploads, 47 REST endpoints, static SPA serving
│   ├── db.ts                           # node:sqlite DatabaseSync connection, 19-table schema, column migrations
│   ├── auth.ts                         # scrypt hashing, HMAC cookie tokens, RBAC middleware, profile completion
│   ├── engine.ts                       # Skill assessment grading, opportunity matching, AI Skill Gap (Gemini + fallback), chat
│   └── seed.ts                         # Idempotent initial demo users, skills, opportunities, portfolio & sample docs
│
└── src/                                # React 19 + TypeScript frontend
    ├── main.tsx                        # ReactDOM root mount
    ├── App.tsx                         # Auth/boot state, theme persistence, public landing/auth switch, role view router
    ├── index.css                       # Dark/light CSS variables (#070B14, #111827, #6366F1, #3B82F6), glass & 3D utilities
    ├── types.ts                        # Shared TypeScript interfaces for User, StudentSkill, Assessment, SkillGapReport, etc.
    │
    ├── lib/
    │   └── api.ts                      # Typed fetch wrapper (JSON & FormData, credentials: 'include')
    │
    └── components/
        ├── LandingPage.tsx             # Public 3D landing page with 8 sections & parallax hero
        ├── AuthScreen.tsx              # 3D split-screen login & registration with glassmorphism card & demo launcher
        ├── LayoutShell.tsx             # Collapsible sidebar (14 student items), Cmd+K search, notifications, theme & role switcher
        │
        ├── three/                      # Lazy-loaded Three.js / React Three Fiber 3D components
        │   ├── WebGLGuard.tsx          # WebGL + reduced-motion detection, ErrorBoundary, StaticNeuralFallback
        │   ├── NeuralSphereScene.tsx   # Main interactive 3D neural sphere, orbital rings, connections & sparkles
        │   └── ReadinessSphereWidget.tsx # Compact 3D career readiness core for Student Dashboard
        │
        ├── ui/
        │   └── Primitives.tsx          # BrandLogo, CircularProgress, Badge, StatTile, Modal, ToastContainer, MarkdownRenderer
        │
        └── views/                      # Feature & role-specific workspace pages
            ├── StudentDashboardView.tsx      # Student overview, real DB KPIs, 3D sphere, skill chart, roadmap & deadlines
            ├── MyProfileView.tsx             # Personal, academic & career profile manager + photo upload + completion %
            ├── MySkillsView.tsx              # Skill CRUD, 11+ categories, search/filters, cert upload & verification badges
            ├── SkillAssessmentView.tsx       # 4-step timed assessment, aptitude quiz, Radar results & auto-verification
            ├── AISkillGapView.tsx            # Target role selector, gap charts, "why it matters", resources & roadmap
            ├── RecommendationsView.tsx       # Role compatibility matches, matched/missing skills & learning roadmap
            ├── OpportunitiesView.tsx         # Internships & placements discovery, filters, save, apply & timeline tracker
            ├── LearningProgramsView.tsx      # Company courses, certifications, progress tracking & auto-issued certs
            ├── PortfolioView.tsx             # Student digital portfolio, public preview mode, PDF print & item CRUD
            ├── AcademicianView.tsx           # Faculty internships, FDPs, consultancy, research grants & proposals
            ├── IndustryPortalView.tsx        # Recruiter KPIs, funnel & skill demand charts, candidate shortlisting & feedback
            ├── InstitutionPortalView.tsx     # Campus employability trends, branch analytics, cohort gaps & integration sync
            ├── CollaborationView.tsx         # Workshops, guest lectures, hackathons, mentorships & research partnerships
            ├── AIAssistantView.tsx           # Profile-aware chat interface with prompt chips & document attachments
            └── DocumentsAndSettingsView.tsx  # Document vault, skill certificate verification queue & workspace settings
```
