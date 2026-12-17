# Career Match AI — Free College-Demo Deployment Guide (Vercel + Render + SQLite)

> **Important Ephemeral Storage Warning:** On Render's **Free** tier, the filesystem is ephemeral. Any new student registrations, added skills, uploaded resumes/certificates, or database edits stored in `SQLITE_DB_PATH` (`./data/aic.sqlite`) and `UPLOADS_DIR` (`./data/uploads`) **will disappear whenever the Render service restarts, redeploys, or spins down due to inactivity**. On restart, the server automatically recreates the schema and seeds the initial demo accounts.

---

## 1. Push Code to GitHub

Verify `.gitignore` excludes `node_modules/`, `dist/`, `data/`, `.env`, and `*.sqlite*` before pushing:

```bash
git status
git add .
git commit -m "Prepare Career Match AI for Render + Vercel deployment"
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

---

## 2. Deploy Backend on Render (Free Web Service)

1. Go to **Render Dashboard → New → Web Service** and connect your GitHub repository.
2. Configure these exact settings:
   - **Root Directory:** `.` *(leave blank / root)*
   - **Runtime:** `Node`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Instance Type:** `Free`
3. Add **Environment Variables** on Render:
   - `NODE_ENV` = `production`
   - `AIC_SESSION_SECRET` = *(generate a strong 32+ character random string)*
   - `SQLITE_DB_PATH` = `./data/aic.sqlite`
   - `UPLOADS_DIR` = `./data/uploads`
   - `FRONTEND_URL` = `https://<your-vercel-app>.vercel.app` *(update right after Vercel finishes deploying; supports comma-separated origins)*
   - `GEMINI_API_KEY` = *(optional — leave blank to use the built-in rule-based AI engine)*
4. Deploy and copy your Render URL (e.g. `https://career-match-ai-api.onrender.com`).
5. Verify `https://<your-render-url>/api/health` returns `{"ok":true,"service":"career-match-ai","db":"sqlite",...}`.

---

## 3. Deploy Frontend on Vercel (Hobby / Free)

1. Go to **Vercel Dashboard → Add New → Project** and import the same GitHub repository.
2. Configure these exact settings:
   - **Root Directory:** `.` *(project root)*
   - **Framework Preset:** `Vite` *(auto-detected from `vercel.json`)*
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variables** on Vercel:
   - `VITE_API_BASE_URL` = `https://<your-render-url>` *(no trailing slash, e.g. `https://career-match-ai-api.onrender.com`)*
4. Deploy and copy your Vercel URL (e.g. `https://career-match-ai.vercel.app`).

---

## 4. Final CORS Sync & Smoke Test

1. Back in **Render → Environment**, set `FRONTEND_URL` to your exact Vercel URL (`https://career-match-ai.vercel.app`) and trigger a manual redeploy (or save env vars).
2. Open your Vercel URL and test:
   - 3D Landing Page & 3D Login Page load with zero console errors.
   - Demo login / registration works across Vercel ↔ Render.
   - `My Profile`, `My Skills`, `Skill Assessment`, `AI Skill Gap Analysis`, and `Documents` work end-to-end.
