"""Skill evaluation, career role mapping, opportunity scoring, and AI assistant engine."""

from __future__ import annotations
from typing import Any

APTITUDE_QUESTIONS = [
    {
        "id": "apt-1",
        "category": "Algorithms & Complexity",
        "question": (
            "You need to check whether any two numbers in an unsorted array of 100,000 integers "
            "sum to a target value in minimal time. Which approach gives O(n) average time complexity?"
        ),
        "options": [
            "Nested loops comparing every pair",
            "Sort the array with Merge Sort then run binary search for each element",
            "Store visited complements in a Hash Set while iterating once",
            "Use recursion with memoization over all index pairs",
        ],
        "correctIndex": 2,
    },
    {
        "id": "apt-2",
        "category": "Data & SQL",
        "question": "Which SQL clause filters aggregated groups after a GROUP BY operation has been computed?",
        "options": ["WHERE", "HAVING", "DISTINCT", "ORDER BY"],
        "correctIndex": 1,
    },
    {
        "id": "apt-3",
        "category": "System Architecture",
        "question": (
            "An API endpoint experiences sudden traffic spikes when generating PDF reports synchronously. "
            "What architectural pattern improves responsiveness and reliability?"
        ),
        "options": [
            "Increase client request timeout to 10 minutes",
            "Offload PDF generation to an asynchronous message queue with background workers",
            "Store PDFs directly inside browser cookies",
            "Disable database indexes during peak traffic",
        ],
        "correctIndex": 1,
    },
    {
        "id": "apt-4",
        "category": "Logical Reasoning",
        "question": (
            "In a sprint, 4 engineers complete 24 story points in 6 days. Assuming linear capacity, "
            "how many days will 6 engineers take to complete 36 story points?"
        ),
        "options": ["4 days", "6 days", "8 days", "9 days"],
        "correctIndex": 1,
    },
    {
        "id": "apt-5",
        "category": "Communication Scenario",
        "question": (
            "Two days before an industry demo, you discover an integration edge case that delays one "
            "non-critical feature. What is the strongest engineering response?"
        ),
        "options": [
            "Hide the bug during the demo and fix it afterward",
            "Postpone the entire presentation without notifying stakeholders",
            "Proactively inform the mentor with root cause, impact scope, and a scoped fallback plan",
            "Rewrite the entire backend architecture overnight",
        ],
        "correctIndex": 2,
    },
    {
        "id": "apt-6",
        "category": "System Architecture",
        "question": (
            "Which HTTP status code is most appropriate when an authenticated student tries to access "
            "an Institution-only admin endpoint?"
        ),
        "options": ["400 Bad Request", "401 Unauthorized", "403 Forbidden", "404 Not Found"],
        "correctIndex": 2,
    },
]

ROLE_BLUEPRINTS = [
    {
        "role": "Full-Stack Software Engineer",
        "industry": "Cloud SaaS & Product Tech",
        "salaryRange": "₹10–18 LPA / $85k–$120k",
        "demandGrowth": "+28% YoY",
        "weights": {
            "TypeScript & React": 0.28,
            "Node.js & APIs": 0.25,
            "SQL & Databases": 0.17,
            "Cloud & DevOps": 0.12,
            "Problem Solving": 0.10,
            "Communication": 0.08,
        },
    },
    {
        "role": "Applied AI / ML Engineer",
        "industry": "AI Platforms & DeepTech",
        "salaryRange": "₹12–22 LPA / $95k–$140k",
        "demandGrowth": "+42% YoY",
        "weights": {
            "Python & Data Science": 0.30,
            "Applied AI & ML": 0.32,
            "SQL & Databases": 0.12,
            "Cloud & DevOps": 0.10,
            "Problem Solving": 0.10,
            "Communication": 0.06,
        },
    },
    {
        "role": "Cloud & Platform Engineer",
        "industry": "Enterprise Infrastructure",
        "salaryRange": "₹11–19 LPA / $90k–$128k",
        "demandGrowth": "+31% YoY",
        "weights": {
            "Cloud & DevOps": 0.34,
            "Node.js & APIs": 0.20,
            "Cybersecurity": 0.18,
            "SQL & Databases": 0.12,
            "Problem Solving": 0.08,
            "Teamwork": 0.08,
        },
    },
    {
        "role": "Data & Analytics Engineer",
        "industry": "FinTech & Enterprise Analytics",
        "salaryRange": "₹9–16 LPA / $80k–$112k",
        "demandGrowth": "+26% YoY",
        "weights": {
            "SQL & Databases": 0.30,
            "Python & Data Science": 0.28,
            "Applied AI & ML": 0.14,
            "Communication": 0.14,
            "Problem Solving": 0.14,
        },
    },
    {
        "role": "Security & Product Systems Analyst",
        "industry": "Cybersecurity & Enterprise SaaS",
        "salaryRange": "₹9–17 LPA / $82k–$118k",
        "demandGrowth": "+34% YoY",
        "weights": {
            "Cybersecurity": 0.35,
            "Cloud & DevOps": 0.20,
            "Node.js & APIs": 0.15,
            "Problem Solving": 0.15,
            "Communication": 0.15,
        },
    },
]


def evaluate_assessment(
    technical_scores: dict[str, int],
    soft_scores: dict[str, int],
    aptitude_answers: dict[str, int],
    benchmarks: list[dict[str, Any]],
    career_interests: list[str],
) -> dict[str, Any]:
    correct = sum(1 for q in APTITUDE_QUESTIONS if aptitude_answers.get(q["id"]) == q["correctIndex"])
    aptitude_pct = round((correct / len(APTITUDE_QUESTIONS)) * 100)

    tech_vals = list(technical_scores.values())
    soft_vals = list(soft_scores.values())
    tech_avg = sum(tech_vals) / len(tech_vals) if tech_vals else 50
    soft_avg = sum(soft_vals) / len(soft_vals) if soft_vals else 60
    overall_readiness = min(99, max(25, round(tech_avg * 0.5 + soft_avg * 0.25 + aptitude_pct * 0.25)))

    combined = {**technical_scores, **soft_scores}
    strengths = []
    skill_gaps = []

    for bm in benchmarks:
        score = int(combined.get(bm["name"], 50))
        diff = int(bm["benchmark"]) - score
        if diff <= 0:
            strengths.append(
                {
                    "skill": bm["name"],
                    "score": score,
                    "benchmark": bm["benchmark"],
                    "category": bm["category"],
                }
            )
        else:
            skill_gaps.append(
                {
                    "skill": bm["name"],
                    "score": score,
                    "benchmark": bm["benchmark"],
                    "gap": diff,
                    "priority": "High" if diff >= 20 else "Medium" if diff >= 10 else "Low",
                    "category": bm["category"],
                }
            )

    strengths.sort(key=lambda x: x["score"], reverse=True)
    skill_gaps.sort(key=lambda x: x["gap"], reverse=True)

    recommended_roles = []
    for bp in ROLE_BLUEPRINTS:
        weighted_sum = 0.0
        matched = []
        missing = []
        for skill_name, weight in bp["weights"].items():
            sc = int(combined.get(skill_name, 50))
            weighted_sum += sc * weight
            if sc >= 70:
                matched.append(skill_name)
            else:
                missing.append(skill_name)

        boost = (
            4
            if any(
                i.lower() in bp["role"].lower() or i.lower() in bp["industry"].lower()
                for i in career_interests
            )
            else 0
        )
        compat = min(98, max(35, round(weighted_sum * 0.85 + aptitude_pct * 0.15 + boost)))
        recommended_roles.append(
            {
                "role": bp["role"],
                "industry": bp["industry"],
                "compatibility": compat,
                "salaryRange": bp["salaryRange"],
                "demandGrowth": bp["demandGrowth"],
                "matchedSkills": matched,
                "missingSkills": missing,
            }
        )

    recommended_roles.sort(key=lambda x: x["compatibility"], reverse=True)

    top_gap = skill_gaps[0] if skill_gaps else None
    second_gap = skill_gaps[1] if len(skill_gaps) > 1 else None
    top_role = recommended_roles[0] if recommended_roles else None

    ai_recommendations = [
        {
            "title": (
                f"Close {top_gap['skill']} Gap ({top_gap['score']}% → {top_gap['benchmark']}%)"
                if top_gap
                else "Maintain Core Engineering Edge"
            ),
            "impact": "+9% Readiness Boost",
            "timeframe": "3–4 Weeks",
            "action": (
                f"Complete an industry certification in {top_gap['skill']} and attach a verified artifact to your portfolio."
                if top_gap
                else "Continue mentoring peers and shipping production-grade portfolio projects."
            ),
        },
        {
            "title": f"Target {top_role['role'] if top_role else 'Full-Stack Software Engineer'} Track",
            "impact": f"{top_role['compatibility'] if top_role else 82}% Role Match",
            "timeframe": "Immediate",
            "action": (
                f"Prioritize open internships and placement listings matching "
                f"{', '.join(top_role['matchedSkills'][:3]) if top_role and top_role['matchedSkills'] else 'your core stack'}."
            ),
        },
        {
            "title": f"Strengthen {second_gap['skill']}" if second_gap else "Verify Live Project Credentials",
            "impact": "+6% Interview Conversion",
            "timeframe": "2 Weeks",
            "action": (
                f"Join a live industry workshop or mentorship cohort focused on {second_gap['skill']}."
                if second_gap
                else "Request faculty or industry mentor sign-off on your latest capstone."
            ),
        },
        {
            "title": "Strengthen Aptitude & System Design Fluency",
            "impact": f"Current Aptitude: {aptitude_pct}%",
            "timeframe": "Weekly Practice",
            "action": (
                "Your analytical reasoning is above industry median — focus on timed system design mocks."
                if aptitude_pct >= 80
                else "Practice 30-minute SQL, complexity analysis, and architecture tradeoff drills twice a week."
            ),
        },
    ]

    return {
        "aptitudeScore": correct,
        "aptitudeTotal": len(APTITUDE_QUESTIONS),
        "overallReadiness": overall_readiness,
        "strengths": strengths,
        "skillGaps": skill_gaps,
        "recommendedRoles": recommended_roles,
        "aiRecommendations": ai_recommendations,
    }


def compute_opportunity_match(
    required_skills: list[str],
    min_readiness: int,
    min_cgpa: float,
    student_scores: dict[str, int],
    overall_readiness: int,
    student_cgpa: float | None,
) -> dict[str, Any]:
    if not required_skills:
        return {
            "matchScore": max(60, overall_readiness),
            "matchedSkills": [],
            "missingSkills": [],
            "eligible": overall_readiness >= min_readiness,
        }

    matched = []
    missing = []
    total = 0
    for skill in required_skills:
        val = student_scores.get(skill)
        if val is None:
            for k, v in student_scores.items():
                if skill.lower() in k.lower() or k.lower() in skill.lower():
                    val = v
                    break
        if val is None:
            val = 48
        total += val
        if val >= 65:
            matched.append(skill)
        else:
            missing.append(skill)

    avg_req = total / len(required_skills)
    match_score = min(99, max(30, round(avg_req * 0.72 + overall_readiness * 0.28)))
    cgpa_ok = student_cgpa is None or student_cgpa >= min_cgpa
    eligible = overall_readiness >= (min_readiness - 5) and cgpa_ok
    return {
        "matchScore": match_score,
        "matchedSkills": matched,
        "missingSkills": missing,
        "eligible": eligible,
    }


def generate_assistant_reply(
    user_name: str,
    user_role: str,
    user_org: str,
    prompt: str,
    readiness: int,
    strengths: list[dict[str, Any]],
    gaps: list[dict[str, Any]],
    top_role: dict[str, Any] | None,
    top_opps: list[dict[str, Any]],
    programs: list[dict[str, Any]],
) -> str:
    q = prompt.lower()
    if any(k in q for k in ("gap", "improve", "learn", "weak")):
        gap_lines = "\n".join(
            f"{i + 1}. **{g['skill']}** — Current `{g['score']}%` vs Benchmark `{g['benchmark']}%` *(Gap: -{g['gap']}%)*"
            for i, g in enumerate(gaps[:3])
        ) or "- All evaluated benchmarks are currently met!"
        prog_lines = "\n".join(
            f"- **{p['title']}** by *{p['provider_name']}* ({p['duration']})"
            for p in programs[:2]
        ) or "- Explore the Learning Programs tab for certifications."
        return (
            f"### Personalized Skill-Gap Analysis for {user_name}\n\n"
            f"Your current **Industry Readiness Score** is **{readiness}%**.\n\n"
            f"#### Priority Skill Gaps\n{gap_lines}\n\n"
            f"#### Recommended Learning Programs\n{prog_lines}\n\n"
            "> **Next Best Action:** Enroll in the top program above and complete its checkpoint to earn a verified portfolio badge."
        )

    if any(k in q for k in ("intern", "job", "placement", "apply", "match")):
        opp_lines = "\n".join(
            f"{i + 1}. **{o['title']}** at *{o['company_name']}* ({o['kind']}) — **{o['matchScore']}% AI Match**"
            for i, o in enumerate(top_opps[:3])
        ) or "- Explore Internships & Placements to view open listings."
        return (
            f"### Top AI-Matched Opportunities\n\n"
            f"Based on your **{readiness}%** readiness score:\n\n{opp_lines}\n\n"
            "#### Application Strategy\n"
            f"- Highlight **{strengths[0]['skill'] if strengths else 'your core project'}** in your cover note\n"
            "- Attach your verified resume from **Documents**"
        )

    if any(k in q for k in ("portfolio", "resume", "interview")):
        strong = " · ".join(f"{s['skill']} ({s['score']}%)" for s in strengths[:3]) or "Complete assessment"
        return (
            "### Portfolio & Interview Readiness Brief\n\n"
            f"Profile: **{user_name}** ({user_org or user_role}) — **{readiness}% Industry Readiness**\n\n"
            f"- **Strongest Differentiators:** {strong}\n"
            f"- **Top Role Fit:** {top_role['role'] + f' ({top_role[\"compatibility\"]}% match)' if top_role else 'Run Skill Assessment'}\n"
            "- **Tip:** Verify certificates and completed internships under **My Portfolio**."
        )

    return (
        f"### Career Intelligence Summary — {user_name}\n\n"
        f"- **Industry Readiness:** **{readiness}%**\n"
        f"- **Best-Fit Role:** **{top_role['role'] if top_role else 'Full-Stack Software Engineer'}**\n"
        f"- **Top Strength:** **{strengths[0]['skill'] if strengths else 'Problem Solving'}**\n"
        f"- **Top Skill Gap:** **{gaps[0]['skill'] if gaps else 'On track'}**\n\n"
        'Ask me: *"Analyze my top skill gaps"* or *"Which internships fit my profile best?"*'
    )
