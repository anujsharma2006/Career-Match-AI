# Career Match AI — AI & Matching Architecture

This document distinguishes clearly between **external LLM calls**, **deterministic rule-based algorithms**, and **unimplemented AI capabilities** based on direct inspection of `server/engine.ts` and `server/index.ts`.

## Summary Matrix

| Capability | Engine Type | Actual Implementation |
|---|---|---|
| **Skill Gap Analysis (`executiveSummary`)** | **Optional Gemini LLM + Rule-Based Fallback** | Calls Gemini `gemini-2.0-flash` if `process.env.GEMINI_API_KEY` is set; otherwise uses rule-based template (`aiProvider: 'rule-based'`). |
| **Skill Gap Comparison & Roadmap** | **Rule-Based Engine** | `analyzeSkillGapWithAI()` matches `student_skills` & assessment scores against `TARGET_ROLE_BLUEPRINTS` using alias matching and thresholds. |
| **Skill Assessment & Readiness** | **Rule-Based Weighted Formula** | `evaluateAssessment()` grades 6 aptitude MCQs and computes `0.5 * techAvg + 0.25 * softAvg + 0.25 * aptitudePct`. |
| **Career Role Recommendations** | **Rule-Based Weighted Scoring** | `ROLE_BLUEPRINTS` calculates weighted sums across evaluated skills + interest boost (`+4`). |
| **Opportunity Compatibility Scoring** | **Rule-Based Weighted Scoring** | `computeOpportunityMatch()` compares `opportunities.required_skills` against user scores (`0.72 * avgRequired + 0.28 * overallReadiness`). |
| **AI Career Assistant Chatbot** | **Rule-Based Context Responder** | `generateAssistantReply()` inspects keywords (`gap`/`improve`, `intern`/`job`/`placement`, `portfolio`/`resume`) and formats live SQLite metrics into Markdown. |
| **Resume Text Parsing / Extraction** | **Not implemented** | Resumes are stored as raw files in `data/uploads/` without PDF/DOCX text extraction or LLM scoring. |
| **RAG / Embeddings / Vector DB** | **Not implemented** | No embedding models, chunking, or vector database exist in the codebase. |

---

## 1. Gemini Integration (`server/engine.ts`)

- **Location**: `analyzeSkillGapWithAI()` in `server/engine.ts`.
- **Endpoint**: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`.
- **Inputs Passed to Gemini**:
  - Student name, degree, branch, CGPA, and `career_interests` from `users`.
  - Actual `student_skills` rows (`name`, `proficiency_level`, `verification_status`).
  - Computed gap comparison against the selected `targetRole`.
- **Guardrails**: The prompt instructs Gemini to ground its 2-sentence executive summary strictly in the provided actual skills and gaps without inventing verified credentials.
- **Fallback Mechanism**: If `GEMINI_API_KEY` is unset (the current default since no `.env` exists), if the HTTP request fails, or if the response is empty, `analyzeSkillGapWithAI()` catches/ignores the failure and returns the deterministic summary with `aiProvider: 'rule-based'`.

## 2. Skill Assessment Engine (`evaluateAssessment`)

- **Aptitude Grading**: Compares `aptitudeAnswers` against `APTITUDE_QUESTIONS` (`6` questions across Algorithms & Complexity, Data & SQL, System Architecture, Logical Reasoning, and Communication Scenario).
- **Strengths & Skill Gaps**: Compares combined technical and soft scores against `skills_catalog.benchmark_score`. Gaps are classified as `High` (`>= 20`), `Medium` (`>= 10`), or `Low` (`< 10`).
- **Auto-Verification Hook**: Inside `POST /api/assessments`, skills in `student_skills` whose name or category matches an evaluated skill with score `>= 70` (and aptitude `>= 3/6`) are upgraded from `Self-declared` to `Assessment verified`.

## 3. Skill Gap Analysis Engine (`TARGET_ROLE_BLUEPRINTS`)

- Covers **8 predefined target roles**: `Software Developer`, `Full Stack Developer`, `Frontend Developer`, `Backend Developer`, `Data Analyst`, `AI/ML Engineer`, `Cybersecurity Analyst`, and `Cloud Engineer`.
- **Matching Logic (`matchStudentSkill`)**:
  1. Checks `student_skills` for exact or alias matches (e.g., `c++`, `dsa`, `react`, `node`, `rag`, `sql`, `docker`).
  2. Uses the highest matching `proficiency_score` (`Beginner=35`, `Intermediate=60`, `Advanced=82`, `Expert=95`).
  3. If no `student_skills` row matches, checks the latest `assessments` scores at `0.7x` weight as a secondary signal (`Not added (assessment signal)`), otherwise `0` (`Not added`).
- **Outputs**: Produces `Matched` / `Needs Improvement` / `Not Added` statuses, `"Why This Skill Matters"` explanations, matched `learning_programs`, suggested certifications, and a 3-phase (6-week) roadmap.

## 4. AI Career Assistant (`generateAssistantReply`)

- Reads the authenticated user's latest `assessments`, ranked `opportunities`, and `learning_programs` from SQLite.
- Uses intent keyword matching (`gap`/`improve`/`learn`, `intern`/`job`/`placement`/`apply`, `portfolio`/`resume`/`interview`, or default summary) to render structured Markdown responses.
- **Important Note**: Attachment tags selected in the UI (`attachments` array) are stored in `chat_messages` for display, but file contents are not read or injected into the reply.
