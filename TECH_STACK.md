# Career Match AI — Technology Stack

All technologies listed below were verified directly against `package.json`, `vite.config.ts`, `tsconfig.json`, `server/`, `src/`, and `app.py`.

## 1. Frontend Technologies

| Layer | Technology | Version / Details | Source |
|---|---|---|---|
| **UI Library** | React | `^19.1.0` (`react`, `react-dom`) | `package.json`, `src/` |
| **Language** | TypeScript | `^5.8.3` (`strict: true`, `noEmit: true`) | `tsconfig.json` |
| **Build Tool & Dev Server** | Vite + `@vitejs/plugin-react` | `vite` (v7.3.8 in lockfile), `@vitejs/plugin-react@^4.4.1` | `package.json`, `vite.config.ts` |
| **CSS Framework** | Tailwind CSS v4 | `tailwindcss@^4.1.4`, `@tailwindcss/vite@^4.1.4` + CSS custom properties (`#070B14`, `#111827`, `#6366F1`, `#3B82F6`) | `src/index.css`, `vite.config.ts` |
| **3D Graphics & WebGL** | Three.js + React Three Fiber + Drei | `three@^0.187.0`, `@react-three/fiber@^9`, `@react-three/drei@^10` | `package.json`, `src/components/three/` |
| **Animations** | Framer Motion | `framer-motion@^12.16.0` | `package.json` |
| **Charts & Data Viz** | Recharts | `recharts@^2.15.3` (`BarChart`, `RadarChart`, `AreaChart`) | `package.json`, `src/components/views/` |
| **Icons & Font** | Lucide React & Google Fonts | `lucide-react@^0.511.0`, `Inter` font | `package.json`, `index.html` |

## 2. Backend Technologies

| Layer | Technology | Version / Details | Source |
|---|---|---|---|
| **Runtime** | Node.js | v24.20.0 (native TypeScript execution via type stripping; `--watch` in dev) | `package.json` |
| **Web Framework** | Express | `express@^5.1.0` | `package.json`, `server/index.ts` |
| **Multipart File Upload** | Multer | `multer@^2.0.0` (10 MB file size limit, disk storage in `data/uploads/`) | `server/index.ts` |
| **Cookie Parsing** | cookie-parser | `cookie-parser@^1.4.7` | `server/index.ts` |
| **Optional Alternate Server** | Python Standard Library | `app.py` + `python_engine.py` (`ThreadingHTTPServer`, `sqlite3`, `hashlib`, `hmac`, zero pip packages). *Note: legacy parity only; does not include newer `student_skills` / `skill-gap` endpoints and Python is not currently installed on this host.* | `app.py`, `python_engine.py` |

## 3. Database

- **Primary Database**: **SQLite** via Node.js built-in `node:sqlite` (`DatabaseSync`) stored at `data/aic.sqlite`.
- **Configuration**: `PRAGMA journal_mode = WAL;` and `PRAGMA foreign_keys = ON;`.
- **MongoDB / Mongoose**: **Not used** in this codebase. All persistence uses relational SQLite tables defined in `server/db.ts`.

## 4. Authentication & Security

- **Password Hashing**: `crypto.scryptSync` with per-user 16-byte random hex salts and constant-time comparison (`crypto.timingSafeEqual`) in `server/auth.ts`.
- **Session Tokens**: Custom HMAC-SHA256 signed base64url payloads (`signSessionToken` / `verifySessionToken`, 7-day expiration) stored in an `HttpOnly`, `SameSite=Lax` cookie (`aic_session`). *Note: `jsonwebtoken` is not used; signing uses Node's built-in `node:crypto`.*
- **Authorization Middleware**: `requireAuth` and `requireRole(...roles)` in `server/auth.ts`.

## 5. AI Models & External APIs

- **Google Gemini REST API (Optional)**: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent` called via native `fetch` in `server/engine.ts` (`analyzeSkillGapWithAI`) **only when `process.env.GEMINI_API_KEY` is set**.
- **Rule-Based AI & Matching Engine**: Deterministic scoring and Markdown generation in `server/engine.ts` (`evaluateAssessment`, `computeOpportunityMatch`, `generateAssistantReply`, `analyzeSkillGapWithAI` fallback).
- **External SaaS APIs**: None of Coursera, NPTEL, AWS Academy, or campus SIS/ERP are connected over live external networks; `integration_records` simulates sync state locally in SQLite.

## 6. npm Packages (`package.json`)

**Production Dependencies (`8`):**
- `cookie-parser`, `express`, `framer-motion`, `lucide-react`, `multer`, `react`, `react-dom`, `recharts`, `three`, `@react-three/fiber`, `@react-three/drei` (11 total runtime dependencies).

**Development Dependencies (`10`):**
- `@tailwindcss/vite`, `@types/cookie-parser`, `@types/express`, `@types/multer`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/three`, `@vitejs/plugin-react`, `concurrently`, `tailwindcss`, `typescript`.

## 7. Build & Deployment Configuration

- **Development**: `npm run dev` runs `concurrently` for `node --watch server/index.ts` (port `3001`) and `vite` (port `5173`, proxying `/api` to `http://localhost:3001`).
- **Production Build**: `npm run build` (`vite build`) emits code-split chunks (`three-vendor`, `charts-vendor`, `motion-vendor`, lazy `NeuralSphereScene` and `ReadinessSphereWidget`) into `dist/`.
- **Production Serve**: `npm start` (`node server/index.ts`) serves both `/api/*` endpoints and static SPA assets from `dist/` on `process.env.PORT || 3001`.
- **Automated Testing**: `npm test` (`node --test tests/api.test.ts`) runs end-to-end API and security integration tests against the Express app.
- **Deployment Files**: Includes `Dockerfile` (Node 24 Alpine multi-stage build/serve) and `.env.example` (environment template).
