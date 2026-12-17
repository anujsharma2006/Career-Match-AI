import type { AuthUser } from './auth.ts';

export interface AptitudeQuestion {
  id: string;
  category: 'Logical Reasoning' | 'Algorithms & Complexity' | 'System Architecture' | 'Data & SQL' | 'Communication Scenario';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const APTITUDE_QUESTIONS: AptitudeQuestion[] = [
  {
    id: 'apt-1',
    category: 'Algorithms & Complexity',
    question:
      'You need to check whether any two numbers in an unsorted array of 100,000 integers sum to a target value in minimal time. Which approach gives O(n) average time complexity?',
    options: [
      'Nested loops comparing every pair',
      'Sort the array with Merge Sort then run binary search for each element',
      'Store visited complements in a Hash Set while iterating once',
      'Use recursion with memoization over all index pairs',
    ],
    correctIndex: 2,
    explanation: 'A Hash Set provides O(1) average lookup per element, yielding O(n) total time.',
  },
  {
    id: 'apt-2',
    category: 'Data & SQL',
    question:
      'Which SQL clause filters aggregated groups after a GROUP BY operation has been computed?',
    options: ['WHERE', 'HAVING', 'DISTINCT', 'ORDER BY'],
    correctIndex: 1,
    explanation: 'WHERE filters individual rows before grouping; HAVING filters grouped aggregates.',
  },
  {
    id: 'apt-3',
    category: 'System Architecture',
    question:
      'An API endpoint experiences sudden traffic spikes when generating PDF reports synchronously. What architectural pattern improves responsiveness and reliability?',
    options: [
      'Increase client request timeout to 10 minutes',
      'Offload PDF generation to an asynchronous message queue with background workers',
      'Store PDFs directly inside browser cookies',
      'Disable database indexes during peak traffic',
    ],
    correctIndex: 1,
    explanation: 'Decoupling slow CPU/IO tasks via a job queue keeps request latency low and prevents timeouts.',
  },
  {
    id: 'apt-4',
    category: 'Logical Reasoning',
    question:
      'In a sprint, 4 engineers complete 24 story points in 6 days. Assuming linear capacity, how many days will 6 engineers take to complete 36 story points?',
    options: ['4 days', '6 days', '8 days', '9 days'],
    correctIndex: 1,
    explanation: 'Rate = 1 point per engineer-day (24 / (4*6)). For 36 points with 6 engineers: 36 / 6 = 6 days.',
  },
  {
    id: 'apt-5',
    category: 'Communication Scenario',
    question:
      'Two days before an industry demo, you discover an integration edge case that delays one non-critical feature. What is the strongest engineering response?',
    options: [
      'Hide the bug during the demo and fix it afterward',
      'Postpone the entire presentation without notifying stakeholders',
      'Proactively inform the mentor with root cause, impact scope, and a scoped fallback plan',
      'Rewrite the entire backend architecture overnight',
    ],
    correctIndex: 2,
    explanation: 'Transparent risk communication with concrete mitigation options builds engineering trust.',
  },
  {
    id: 'apt-6',
    category: 'System Architecture',
    question:
      'Which HTTP status code is most appropriate when an authenticated student tries to access an Institution-only admin endpoint?',
    options: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
    correctIndex: 2,
    explanation: '401 indicates missing/invalid authentication; 403 indicates authenticated identity lacks permission.',
  },
];

export interface SkillBenchmark {
  name: string;
  category: 'technical' | 'soft';
  benchmark: number;
  demand: number;
}

export const ROLE_BLUEPRINTS = [
  {
    role: 'Full-Stack Software Engineer',
    industry: 'Cloud SaaS & Product Tech',
    salaryRange: '₹10–18 LPA / $85k–$120k',
    demandGrowth: '+28% YoY',
    weights: {
      'TypeScript & React': 0.28,
      'Node.js & APIs': 0.25,
      'SQL & Databases': 0.17,
      'Cloud & DevOps': 0.12,
      'Problem Solving': 0.1,
      Communication: 0.08,
    } as Record<string, number>,
  },
  {
    role: 'Applied AI / ML Engineer',
    industry: 'AI Platforms & DeepTech',
    salaryRange: '₹12–22 LPA / $95k–$140k',
    demandGrowth: '+42% YoY',
    weights: {
      'Python & Data Science': 0.3,
      'Applied AI & ML': 0.32,
      'SQL & Databases': 0.12,
      'Cloud & DevOps': 0.1,
      'Problem Solving': 0.1,
      Communication: 0.06,
    } as Record<string, number>,
  },
  {
    role: 'Cloud & Platform Engineer',
    industry: 'Enterprise Infrastructure',
    salaryRange: '₹11–19 LPA / $90k–$128k',
    demandGrowth: '+31% YoY',
    weights: {
      'Cloud & DevOps': 0.34,
      'Node.js & APIs': 0.2,
      Cybersecurity: 0.18,
      'SQL & Databases': 0.12,
      'Problem Solving': 0.08,
      Teamwork: 0.08,
    } as Record<string, number>,
  },
  {
    role: 'Data & Analytics Engineer',
    industry: 'FinTech & Enterprise Analytics',
    salaryRange: '₹9–16 LPA / $80k–$112k',
    demandGrowth: '+26% YoY',
    weights: {
      'SQL & Databases': 0.3,
      'Python & Data Science': 0.28,
      'Applied AI & ML': 0.14,
      Communication: 0.14,
      'Problem Solving': 0.14,
    } as Record<string, number>,
  },
  {
    role: 'Security & Product Systems Analyst',
    industry: 'Cybersecurity & Enterprise SaaS',
    salaryRange: '₹9–17 LPA / $82k–$118k',
    demandGrowth: '+34% YoY',
    weights: {
      Cybersecurity: 0.35,
      'Cloud & DevOps': 0.2,
      'Node.js & APIs': 0.15,
      'Problem Solving': 0.15,
      Communication: 0.15,
    } as Record<string, number>,
  },
];

export interface EvaluatedAssessment {
  aptitudeScore: number;
  aptitudeTotal: number;
  overallReadiness: number;
  strengths: Array<{ skill: string; score: number; benchmark: number; category: 'technical' | 'soft' }>;
  skillGaps: Array<{
    skill: string;
    score: number;
    benchmark: number;
    gap: number;
    priority: 'High' | 'Medium' | 'Low';
    category: 'technical' | 'soft';
  }>;
  recommendedRoles: Array<{
    role: string;
    industry: string;
    compatibility: number;
    salaryRange: string;
    demandGrowth: string;
    matchedSkills: string[];
    missingSkills: string[];
  }>;
  aiRecommendations: Array<{
    title: string;
    impact: string;
    timeframe: string;
    action: string;
  }>;
}

export function evaluateAssessment(
  technicalScores: Record<string, number>,
  softScores: Record<string, number>,
  aptitudeAnswers: Record<string, number>,
  benchmarks: SkillBenchmark[],
  careerInterests: string[]
): EvaluatedAssessment {
  let correctCount = 0;
  for (const q of APTITUDE_QUESTIONS) {
    if (aptitudeAnswers[q.id] === q.correctIndex) {
      correctCount += 1;
    }
  }
  const aptitudePct = Math.round((correctCount / APTITUDE_QUESTIONS.length) * 100);

  const techValues = Object.values(technicalScores);
  const softValues = Object.values(softScores);
  const techAvg = techValues.length
    ? techValues.reduce((sum, v) => sum + v, 0) / techValues.length
    : 50;
  const softAvg = softValues.length
    ? softValues.reduce((sum, v) => sum + v, 0) / softValues.length
    : 60;

  const overallReadiness = Math.min(
    99,
    Math.max(25, Math.round(techAvg * 0.5 + softAvg * 0.25 + aptitudePct * 0.25))
  );

  const combinedScores: Record<string, number> = { ...technicalScores, ...softScores };

  const strengths: EvaluatedAssessment['strengths'] = [];
  const skillGaps: EvaluatedAssessment['skillGaps'] = [];

  for (const bm of benchmarks) {
    const score = combinedScores[bm.name] ?? 50;
    const diff = bm.benchmark - score;
    if (diff <= 0) {
      strengths.push({
        skill: bm.name,
        score,
        benchmark: bm.benchmark,
        category: bm.category,
      });
    } else {
      skillGaps.push({
        skill: bm.name,
        score,
        benchmark: bm.benchmark,
        gap: diff,
        priority: diff >= 20 ? 'High' : diff >= 10 ? 'Medium' : 'Low',
        category: bm.category,
      });
    }
  }

  strengths.sort((a, b) => b.score - a.score);
  skillGaps.sort((a, b) => b.gap - a.gap);

  const recommendedRoles = ROLE_BLUEPRINTS.map((bp) => {
    let weightedSum = 0;
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];

    for (const [skillName, weight] of Object.entries(bp.weights)) {
      const score = combinedScores[skillName] ?? 50;
      weightedSum += score * weight;
      if (score >= 70) {
        matchedSkills.push(skillName);
      } else {
        missingSkills.push(skillName);
      }
    }

    const interestBoost = careerInterests.some(
      (item) =>
        bp.role.toLowerCase().includes(item.toLowerCase()) ||
        bp.industry.toLowerCase().includes(item.toLowerCase())
    )
      ? 4
      : 0;

    const compatibility = Math.min(98, Math.max(35, Math.round(weightedSum * 0.85 + aptitudePct * 0.15 + interestBoost)));

    return {
      role: bp.role,
      industry: bp.industry,
      compatibility,
      salaryRange: bp.salaryRange,
      demandGrowth: bp.demandGrowth,
      matchedSkills,
      missingSkills,
    };
  }).sort((a, b) => b.compatibility - a.compatibility);

  const topGap = skillGaps[0];
  const secondGap = skillGaps[1];
  const topRole = recommendedRoles[0];

  const aiRecommendations = [
    {
      title: topGap ? `Close ${topGap.skill} Gap (${topGap.score}% → ${topGap.benchmark}%)` : 'Maintain Core Engineering Edge',
      impact: '+9% Readiness Boost',
      timeframe: '3–4 Weeks',
      action: topGap
        ? `Complete an industry certification in ${topGap.skill} and attach a verified artifact to your portfolio.`
        : 'Continue mentoring peers and shipping production-grade portfolio projects.',
    },
    {
      title: `Target ${topRole?.role ?? 'Full-Stack Software Engineer'} Track`,
      impact: `${topRole?.compatibility ?? 82}% Role Match`,
      timeframe: 'Immediate',
      action: `Prioritize open internships and placement listings matching ${topRole?.matchedSkills.slice(0, 3).join(', ') || 'your core stack'}.`,
    },
    {
      title: secondGap ? `Strengthen ${secondGap.skill}` : 'Verify Live Project Credentials',
      impact: '+6% Interview Conversion',
      timeframe: '2 Weeks',
      action: secondGap
        ? `Join a live industry workshop or mentorship cohort focused on ${secondGap.skill}.`
        : 'Request faculty or industry mentor sign-off on your latest capstone.',
    },
    {
      title: 'Strengthen Aptitude & System Design Fluency',
      impact: `Current Aptitude: ${aptitudePct}%`,
      timeframe: 'Weekly Practice',
      action:
        aptitudePct >= 80
          ? 'Your analytical reasoning is above industry median — focus on timed system design mocks.'
          : 'Practice 30-minute SQL, complexity analysis, and architecture tradeoff drills twice a week.',
    },
  ];

  return {
    aptitudeScore: correctCount,
    aptitudeTotal: APTITUDE_QUESTIONS.length,
    overallReadiness,
    strengths,
    skillGaps,
    recommendedRoles,
    aiRecommendations,
  };
}

export function computeOpportunityMatch(
  requiredSkills: string[],
  minReadiness: number,
  minCgpa: number,
  studentScores: Record<string, number>,
  overallReadiness: number,
  studentCgpa: number | null
): {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  eligible: boolean;
} {
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  if (requiredSkills.length === 0) {
    return {
      matchScore: Math.max(60, overallReadiness),
      matchedSkills: [],
      missingSkills: [],
      eligible: overallReadiness >= minReadiness,
    };
  }

  let skillTotal = 0;
  for (const skill of requiredSkills) {
    const direct = studentScores[skill];
    const fuzzyEntry = Object.entries(studentScores).find(
      ([k]) => k.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(k.toLowerCase())
    );
    const val = direct ?? fuzzyEntry?.[1] ?? 48;
    skillTotal += val;
    if (val >= 65) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const avgRequired = skillTotal / requiredSkills.length;
  const matchScore = Math.min(99, Math.max(30, Math.round(avgRequired * 0.72 + overallReadiness * 0.28)));
  const cgpaOk = studentCgpa === null || studentCgpa >= minCgpa;
  const eligible = overallReadiness >= minReadiness - 5 && cgpaOk;

  return { matchScore, matchedSkills, missingSkills, eligible };
}

export function generateAssistantReply(params: {
  user: AuthUser;
  prompt: string;
  readiness: number;
  strengths: Array<{ skill: string; score: number }>;
  gaps: Array<{ skill: string; score: number; benchmark: number; gap: number }>;
  topRole: { role: string; compatibility: number; missingSkills: string[] } | null;
  topOpportunities: Array<{ title: string; company_name: string; kind: string; matchScore: number }>;
  recommendedPrograms: Array<{ title: string; provider_name: string; duration: string }>;
}): string {
  const { user, prompt, readiness, strengths, gaps, topRole, topOpportunities, recommendedPrograms } = params;
  const q = prompt.toLowerCase();

  if (q.includes('gap') || q.includes('improve') || q.includes('learn') || q.includes('weak')) {
    const gapLines = gaps
      .slice(0, 3)
      .map((g, idx) => `${idx + 1}. **${g.skill}** — Current \`${g.score}%\` vs Industry Benchmark \`${g.benchmark}%\` *(Gap: -${g.gap}%)*`)
      .join('\n');
    const progLines = recommendedPrograms
      .slice(0, 2)
      .map((p) => `- **${p.title}** by *${p.provider_name}* (${p.duration})`)
      .join('\n');
    return `### Personalized Skill-Gap Analysis for ${user.name}

Your current **Industry Readiness Score** is **${readiness}%**. Closing your top 2 skill gaps will unlock the highest compatibility boost for **${topRole?.role ?? 'target engineering roles'}**.

#### Priority Skill Gaps
${gapLines || '- All evaluated benchmarks are currently met!'}

#### Recommended Learning Programs
${progLines || '- Explore the Learning Programs tab for advanced certifications.'}

> **Next Best Action:** Enroll in the top program above and complete its assessment to add a verified badge to your Digital Portfolio.`;
  }

  if (q.includes('intern') || q.includes('job') || q.includes('placement') || q.includes('apply') || q.includes('match')) {
    const oppLines = topOpportunities
      .slice(0, 3)
      .map(
        (o, idx) =>
          `${idx + 1}. **${o.title}** at *${o.company_name}* (${o.kind}) — **${o.matchScore}% AI Match**`
      )
      .join('\n');
    return `### Top AI-Matched Opportunities

Based on your verified readiness (**${readiness}%**) and top strengths (${strengths
      .slice(0, 2)
      .map((s) => s.skill)
      .join(', ') || 'core skills'}), here are your highest-compatibility openings:

${oppLines || '- No open listings match yet; check Internships & Placements.'}

#### Application Strategy
- Tailor your cover note around **${strengths[0]?.skill ?? 'your strongest project'}**
- Attach your latest verified resume from **Documents**
- Address missing skills in **${topRole?.missingSkills.slice(0, 2).join(', ') || 'system design'}** during interviews`;
  }

  if (q.includes('portfolio') || q.includes('resume') || q.includes('interview')) {
    return `### Portfolio & Interview Readiness Brief

Your profile as **${user.title || user.role}** (${user.organization || 'Campus Partner'}) is currently at **${readiness}% Industry Readiness**.

- **Strongest Differentiators:** ${strengths.slice(0, 3).map((s) => `${s.skill} (${s.score}%)`).join(' · ') || 'Complete Skill Assessment to populate'}
- **Top Target Role:** ${topRole ? `${topRole.role} (${topRole.compatibility}% match)` : 'Complete Skill Assessment'}
- **Portfolio Tip:** Ensure at least **2 projects** include measurable impact metrics and verify your certificates under **My Portfolio** so recruiters see the *Verified* badge immediately.`;
  }

  return `### Career Intelligence Summary — ${user.name}

Here is your live snapshot across **Career Match AI**:

- **Industry Readiness:** **${readiness}%**
- **Best-Fit Career Path:** **${topRole?.role ?? 'Full-Stack Software Engineer'}** (${topRole?.compatibility ?? 84}% compatibility)
- **Top Strength:** **${strengths[0]?.skill ?? 'Problem Solving'}** (${strengths[0]?.score ?? 82}%)
- **Highest-Leverage Gap:** **${gaps[0]?.skill ?? 'Cloud & DevOps'}** (${gaps[0] ? `-${gaps[0].gap}% to benchmark` : 'On track'})

Ask me to:
- *"Analyze my top skill gaps and suggest a 4-week study plan"*
- *"Which internships or placements fit my current profile best?"*
- *"How can I make my digital portfolio stand out to recruiters?"*`;
}

export const SKILL_CATEGORIES = [
  'Programming Languages',
  'Web Development',
  'App Development',
  'Data Structures and Algorithms',
  'Database Management',
  'Artificial Intelligence and Machine Learning',
  'Generative AI and RAG',
  'Cybersecurity',
  'Cloud Computing',
  'Development Tools',
  'Soft Skills',
] as const;

export const PROFICIENCY_SCORE_MAP: Record<'Beginner' | 'Intermediate' | 'Advanced' | 'Expert', number> = {
  Beginner: 35,
  Intermediate: 60,
  Advanced: 82,
  Expert: 95,
};

export interface StudentSkillRow {
  id: number;
  user_id: number;
  name: string;
  category: string;
  proficiency_level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  proficiency_score: number;
  experience_duration: string;
  description: string;
  verification_status: 'Self-declared' | 'Assessment verified' | 'Certificate verified' | 'Pending review';
  verification_note: string;
  certificate_doc_id: number | null;
  verified_by: string;
  date_added: string;
}

export interface RoleSkillRequirement {
  skill: string;
  aliases: string[];
  requiredLevel: 'Intermediate' | 'Advanced' | 'Expert';
  requiredScore: number;
  importance: 'Core' | 'High' | 'Recommended';
  whyItMatters: string;
  resource: string;
  certification: string;
}

export interface TargetRoleBlueprint {
  role: string;
  summary: string;
  avgSalary: string;
  demandTrend: string;
  requirements: RoleSkillRequirement[];
}

export const TARGET_ROLE_BLUEPRINTS: TargetRoleBlueprint[] = [
  {
    role: 'Software Developer',
    summary: 'Design, build, test, and maintain reliable software systems across core languages and data structures.',
    avgSalary: '₹8–16 LPA',
    demandTrend: '+24% YoY',
    requirements: [
      {
        skill: 'Data Structures & Algorithms',
        aliases: ['dsa', 'data structures', 'algorithms', 'c++', 'java'],
        requiredLevel: 'Advanced',
        requiredScore: 78,
        importance: 'Core',
        whyItMatters: 'Technical interviews and high-throughput backend systems rely directly on optimal time and space complexity.',
        resource: 'NeetCode & LeetCode Patterns Track + System Complexity Drills',
        certification: 'Certified Algorithms & Problem Solving Specialist',
      },
      {
        skill: 'Programming Languages (Python / C++ / Java)',
        aliases: ['python', 'c++', 'java', 'typescript', 'programming'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Strong mastery of at least one strongly typed or production language ensures clean, maintainable code.',
        resource: 'Effective Modern C++ / Python Production Patterns',
        certification: 'Oracle / Python Institute Associate Developer',
      },
      {
        skill: 'SQL & Relational Databases',
        aliases: ['sql', 'postgresql', 'mysql', 'database', 'mongodb'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'High',
        whyItMatters: 'Almost every production application persists transactional state and requires efficient schema indexing.',
        resource: 'PostgreSQL Query Optimization & Indexing Workshop',
        certification: 'SQL & Relational Modeling Micro-Credential',
      },
      {
        skill: 'Git & Development Tooling',
        aliases: ['git', 'github', 'docker', 'ci/cd', 'linux'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'High',
        whyItMatters: 'Collaborative engineering teams depend on clean branching, code reviews, and reproducible builds.',
        resource: 'Git Workflows & Automated Testing Lab',
        certification: 'GitHub Foundations Certification',
      },
      {
        skill: 'Technical Communication',
        aliases: ['communication', 'teamwork', 'soft skills', 'leadership'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'Recommended',
        whyItMatters: 'Writing clear design docs and collaborating across product and QA teams multiplies engineering impact.',
        resource: 'Engineering RFCs & Technical Storytelling Guide',
        certification: 'Workplace Engineering Communication Badge',
      },
    ],
  },
  {
    role: 'Full Stack Developer',
    summary: 'Deliver end-to-end web products spanning responsive React/TypeScript UIs, REST/GraphQL APIs, and databases.',
    avgSalary: '₹10–18 LPA',
    demandTrend: '+29% YoY',
    requirements: [
      {
        skill: 'HTML & CSS / Tailwind',
        aliases: ['html', 'css', 'tailwind', 'responsive'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'Core',
        whyItMatters: 'Semantic HTML and modern CSS layout systems are foundational for accessible, responsive user interfaces.',
        resource: 'Modern CSS Grid, Flexbox & Accessibility Essentials',
        certification: 'Meta Front-End Foundations',
      },
      {
        skill: 'JavaScript & TypeScript',
        aliases: ['javascript', 'typescript', 'js', 'ts'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Async execution, strict type safety, and DOM/API state management power modern web platforms.',
        resource: 'TypeScript Deep Dive & Async JS Patterns',
        certification: 'Microsoft TypeScript Developer Track',
      },
      {
        skill: 'React / Frontend Framework',
        aliases: ['react', 'next.js', 'vue', 'angular', 'frontend'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Component composition, state hooks, and rendering performance define modern product engineering.',
        resource: 'Production React Architecture & Performance Lab',
        certification: 'Meta React Specialist Certificate',
      },
      {
        skill: 'Node.js & REST APIs',
        aliases: ['node', 'express', 'fastapi', 'backend', 'api', 'rest'],
        requiredLevel: 'Intermediate',
        requiredScore: 68,
        importance: 'Core',
        whyItMatters: 'Full-stack engineers must design secure authentication, validation, and scalable API endpoints.',
        resource: 'Node.js Microservices, Auth & API Security Course',
        certification: 'OpenJS Node.js Application Developer',
      },
      {
        skill: 'MongoDB / SQL Databases',
        aliases: ['mongodb', 'sql', 'postgresql', 'mysql', 'prisma', 'database'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'High',
        whyItMatters: 'Knowing how to model schemas, write aggregations, and prevent N+1 queries keeps applications fast.',
        resource: 'MongoDB & PostgreSQL Data Modeling Bootcamp',
        certification: 'MongoDB Associate Developer',
      },
      {
        skill: 'Docker & Cloud Deployment',
        aliases: ['docker', 'kubernetes', 'aws', 'cloud', 'devops', 'ci/cd'],
        requiredLevel: 'Intermediate',
        requiredScore: 62,
        importance: 'Recommended',
        whyItMatters: 'Containerization and CI/CD pipelines let you ship full-stack services reliably into production.',
        resource: 'Docker & Cloud CI/CD for Full-Stack Developers',
        certification: 'AWS Certified Cloud Practitioner',
      },
    ],
  },
  {
    role: 'Frontend Developer',
    summary: 'Craft fast, accessible, interactive web experiences with modern frameworks, state management, and design systems.',
    avgSalary: '₹8–15 LPA',
    demandTrend: '+22% YoY',
    requirements: [
      {
        skill: 'HTML5 & Modern CSS',
        aliases: ['html', 'css', 'tailwind', 'sass'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Pixel-accurate responsive layouts and WCAG accessibility depend on deep HTML/CSS mastery.',
        resource: 'Interactive CSS Architecture & Accessibility Handbook',
        certification: 'W3C Web Accessibility & UI Track',
      },
      {
        skill: 'JavaScript & TypeScript',
        aliases: ['javascript', 'typescript', 'js', 'ts'],
        requiredLevel: 'Advanced',
        requiredScore: 78,
        importance: 'Core',
        whyItMatters: 'Prevents runtime UI bugs and enables complex client-side state transformations.',
        resource: 'You Don’t Know JS + TypeScript Generics',
        certification: 'JavaScript Algorithms & TypeScript Cert',
      },
      {
        skill: 'React & State Architecture',
        aliases: ['react', 'next.js', 'redux', 'zustand', 'frontend'],
        requiredLevel: 'Advanced',
        requiredScore: 78,
        importance: 'Core',
        whyItMatters: 'Enterprise frontend teams standardize on React hooks, memoization, and server-state caching.',
        resource: 'Advanced React Patterns & TanStack Query',
        certification: 'Meta Front-End Developer Certificate',
      },
      {
        skill: 'UI Performance & Testing',
        aliases: ['testing', 'jest', 'vitest', 'playwright', 'performance'],
        requiredLevel: 'Intermediate',
        requiredScore: 62,
        importance: 'High',
        whyItMatters: 'Core Web Vitals and automated component tests protect conversion and prevent regressions.',
        resource: 'Web Performance & Playwright E2E Testing',
        certification: 'Frontend Quality & Web Vitals Badge',
      },
    ],
  },
  {
    role: 'Backend Developer',
    summary: 'Architect scalable APIs, distributed queues, database schemas, and secure authentication services.',
    avgSalary: '₹10–19 LPA',
    demandTrend: '+27% YoY',
    requirements: [
      {
        skill: 'Node.js / Python / Java Backend',
        aliases: ['node', 'express', 'python', 'fastapi', 'django', 'java', 'spring', 'go'],
        requiredLevel: 'Advanced',
        requiredScore: 78,
        importance: 'Core',
        whyItMatters: 'Concurrency, middleware pipelines, and fault-tolerant service design sit at the heart of backend roles.',
        resource: 'Distributed API Engineering with Node.js / FastAPI',
        certification: 'Backend Systems Engineering Certificate',
      },
      {
        skill: 'SQL & NoSQL Databases',
        aliases: ['sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'database'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Transactions, query plans, caching, and sharding determine whether systems survive traffic spikes.',
        resource: 'Designing Data-Intensive Applications + Postgres Internals',
        certification: 'PostgreSQL & Redis Performance Specialist',
      },
      {
        skill: 'API Security & Authentication',
        aliases: ['security', 'jwt', 'oauth', 'cybersecurity', 'auth'],
        requiredLevel: 'Intermediate',
        requiredScore: 66,
        importance: 'High',
        whyItMatters: 'Rate limiting, RBAC, and token validation safeguard user data and enterprise compliance.',
        resource: 'OWASP API Security Top 10 Hands-On Lab',
        certification: 'LinearCloud Secure API Architecture Badge',
      },
      {
        skill: 'Docker & Cloud Infrastructure',
        aliases: ['docker', 'kubernetes', 'aws', 'cloud', 'linux'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'High',
        whyItMatters: 'Backend engineers routinely package services in containers and debug production logs.',
        resource: 'Docker, Kubernetes & Observability Lab',
        certification: 'AWS Developer Associate Prep',
      },
    ],
  },
  {
    role: 'Data Analyst',
    summary: 'Transform raw organizational datasets into executive dashboards, KPI models, and actionable insights.',
    avgSalary: '₹7–14 LPA',
    demandTrend: '+25% YoY',
    requirements: [
      {
        skill: 'SQL & Data Querying',
        aliases: ['sql', 'postgresql', 'mysql', 'bigquery', 'database'],
        requiredLevel: 'Advanced',
        requiredScore: 78,
        importance: 'Core',
        whyItMatters: 'Window functions, CTEs, and analytical joins are the daily toolkit of every data analyst.',
        resource: 'Advanced SQL Analytics & Window Functions',
        certification: 'Google Data Analytics Certificate',
      },
      {
        skill: 'Python & Pandas',
        aliases: ['python', 'pandas', 'numpy', 'data science'],
        requiredLevel: 'Intermediate',
        requiredScore: 68,
        importance: 'Core',
        whyItMatters: 'Automates data cleaning, anomaly detection, and statistical cohort analysis beyond spreadsheets.',
        resource: 'Python for Data Analysis & Exploratory Statistics',
        certification: 'IBM Data Analyst Professional Certificate',
      },
      {
        skill: 'BI Visualization & Storytelling',
        aliases: ['tableau', 'power bi', 'excel', 'visualization', 'communication'],
        requiredLevel: 'Intermediate',
        requiredScore: 66,
        importance: 'High',
        whyItMatters: 'Decision-makers act on clear visual narratives, cohort funnels, and concise executive summaries.',
        resource: 'Power BI & Executive Data Storytelling Workshop',
        certification: 'Microsoft Power BI Data Analyst',
      },
      {
        skill: 'Statistics & A/B Testing',
        aliases: ['statistics', 'probability', 'a/b', 'hypothesis'],
        requiredLevel: 'Intermediate',
        requiredScore: 62,
        importance: 'Recommended',
        whyItMatters: 'Separates true product signal from random variance in experiment readouts.',
        resource: 'Practical Statistics & Experimentation for Analysts',
        certification: 'Applied Business Statistics Badge',
      },
    ],
  },
  {
    role: 'AI/ML Engineer',
    summary: 'Build, evaluate, and deploy machine learning models, LLM pipelines, and retrieval-augmented intelligence systems.',
    avgSalary: '₹12–24 LPA',
    demandTrend: '+42% YoY',
    requirements: [
      {
        skill: 'Python & Scientific Computing',
        aliases: ['python', 'numpy', 'pandas', 'scikit'],
        requiredLevel: 'Advanced',
        requiredScore: 80,
        importance: 'Core',
        whyItMatters: 'Python is the universal ecosystem for model training, evaluation harnesses, and inference APIs.',
        resource: 'Production Python for ML Systems',
        certification: 'TensorFlow / PyTorch Developer Track',
      },
      {
        skill: 'Machine Learning & Deep Learning',
        aliases: ['machine learning', 'ml', 'deep learning', 'pytorch', 'tensorflow', 'ai'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Understanding feature engineering, loss functions, overfitting, and evaluation metrics prevents brittle models.',
        resource: 'DeepLearning.AI Machine Learning Specialization',
        certification: 'DeepLearning.AI ML Specialist',
      },
      {
        skill: 'Generative AI & RAG Systems',
        aliases: ['rag', 'llm', 'generative ai', 'langchain', 'embeddings', 'vector'],
        requiredLevel: 'Intermediate',
        requiredScore: 68,
        importance: 'High',
        whyItMatters: 'Enterprise AI teams expect practical fluency in vector search, chunking, prompt evals, and guardrails.',
        resource: 'QuantumLattice Applied LLM & RAG Systems Bootcamp',
        certification: 'Applied RAG & LLM Systems Certification',
      },
      {
        skill: 'SQL & Data Pipelines',
        aliases: ['sql', 'etl', 'database', 'spark'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'High',
        whyItMatters: 'Reliable training and evaluation datasets depend on clean SQL queries and reproducible pipelines.',
        resource: 'Data Pipelines for Machine Learning',
        certification: 'Data Engineering Foundations',
      },
      {
        skill: 'Cloud & MLOps Deployment',
        aliases: ['docker', 'cloud', 'aws', 'kubernetes', 'mlops'],
        requiredLevel: 'Intermediate',
        requiredScore: 62,
        importance: 'Recommended',
        whyItMatters: 'Models create value only when containerized, monitored for drift, and served at low latency.',
        resource: 'MLOps & Containerized Inference Serving',
        certification: 'AWS Machine Learning Specialty Prep',
      },
    ],
  },
  {
    role: 'Cybersecurity Analyst',
    summary: 'Protect enterprise applications, cloud workloads, and networks through threat modeling, IAM, and security monitoring.',
    avgSalary: '₹9–17 LPA',
    demandTrend: '+34% YoY',
    requirements: [
      {
        skill: 'Application & OWASP Security',
        aliases: ['cybersecurity', 'owasp', 'security', 'appsec', 'penetration'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Identifying injection, broken auth, and SSRF vulnerabilities prevents costly enterprise breaches.',
        resource: 'OWASP Top 10 & PortSwigger Web Security Academy',
        certification: 'CompTIA Security+ / CEH Foundations',
      },
      {
        skill: 'Networking & Linux Systems',
        aliases: ['linux', 'networking', 'tcp', 'wireshark', 'bash'],
        requiredLevel: 'Intermediate',
        requiredScore: 68,
        importance: 'Core',
        whyItMatters: 'Packet analysis, firewall rules, and OS hardening require strong Linux and networking fundamentals.',
        resource: 'Linux Security Hardening & Packet Analysis Lab',
        certification: 'Linux Foundation System Security',
      },
      {
        skill: 'Cloud IAM & Zero-Trust',
        aliases: ['cloud', 'iam', 'aws', 'docker', 'zero-trust'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'High',
        whyItMatters: 'Modern breaches exploit misconfigured cloud permissions and leaked API credentials.',
        resource: 'Cloud IAM & Secret Management Workshop',
        certification: 'AWS Security Fundamentals',
      },
      {
        skill: 'Python Security Automation',
        aliases: ['python', 'scripting', 'automation'],
        requiredLevel: 'Intermediate',
        requiredScore: 60,
        importance: 'Recommended',
        whyItMatters: 'Automating log parsing, vulnerability scanning, and incident triage saves critical response time.',
        resource: 'Python for Security Analysts',
        certification: 'Automated Threat Triage Micro-Badge',
      },
    ],
  },
  {
    role: 'Cloud Engineer',
    summary: 'Automate scalable cloud infrastructure, Kubernetes clusters, CI/CD pipelines, and production observability.',
    avgSalary: '₹11–20 LPA',
    demandTrend: '+31% YoY',
    requirements: [
      {
        skill: 'Docker & Kubernetes',
        aliases: ['docker', 'kubernetes', 'k8s', 'containers', 'cloud'],
        requiredLevel: 'Advanced',
        requiredScore: 76,
        importance: 'Core',
        whyItMatters: 'Container orchestration powers portable, auto-scaling microservices across every major cloud.',
        resource: 'LinearCloud Production Cloud & Kubernetes Engineering',
        certification: 'Certified Kubernetes Application Developer (CKAD)',
      },
      {
        skill: 'Cloud Platforms (AWS / GCP / Azure)',
        aliases: ['aws', 'gcp', 'azure', 'cloud', 'terraform'],
        requiredLevel: 'Advanced',
        requiredScore: 74,
        importance: 'Core',
        whyItMatters: 'Architecting VPCs, managed databases, and IAM roles securely is mandatory for cloud engineers.',
        resource: 'AWS Solutions Architect & Terraform IaC Labs',
        certification: 'AWS Certified Solutions Architect – Associate',
      },
      {
        skill: 'CI/CD & DevOps Automation',
        aliases: ['ci/cd', 'github actions', 'jenkins', 'git', 'devops'],
        requiredLevel: 'Intermediate',
        requiredScore: 68,
        importance: 'High',
        whyItMatters: 'Automated testing and zero-downtime deployment pipelines eliminate manual release bottlenecks.',
        resource: 'GitHub Actions & GitOps Continuous Delivery',
        certification: 'DevOps CI/CD Engineering Certificate',
      },
      {
        skill: 'Linux & Observability',
        aliases: ['linux', 'monitoring', 'prometheus', 'opentelemetry', 'bash'],
        requiredLevel: 'Intermediate',
        requiredScore: 65,
        importance: 'High',
        whyItMatters: 'Tracing latency, memory leaks, and SLA alerts keeps production systems resilient.',
        resource: 'OpenTelemetry & SRE Observability Playbook',
        certification: 'Linux & Cloud Monitoring Specialist',
      },
    ],
  },
];

function matchStudentSkill(
  req: RoleSkillRequirement,
  studentSkills: StudentSkillRow[],
  assessmentScores: Record<string, number>
): {
  matchedRow: StudentSkillRow | null;
  actualScore: number;
  actualLevel: string;
  verificationStatus: string;
} {
  const reqLower = req.skill.toLowerCase();
  const candidates = studentSkills.filter((s) => {
    const sLower = s.name.toLowerCase();
    if (sLower === reqLower || reqLower.includes(sLower) || sLower.includes(reqLower)) return true;
    return req.aliases.some((alias) => sLower.includes(alias) || alias.includes(sLower));
  });

  if (candidates.length > 0) {
    const best = candidates.sort((a, b) => b.proficiency_score - a.proficiency_score)[0];
    return {
      matchedRow: best,
      actualScore: best.proficiency_score,
      actualLevel: best.proficiency_level,
      verificationStatus: best.verification_status,
    };
  }

  // Fallback to assessment baseline if student hasn't added a matching card yet
  for (const [assessSkill, score] of Object.entries(assessmentScores)) {
    const aLower = assessSkill.toLowerCase();
    if (req.aliases.some((al) => aLower.includes(al))) {
      return {
        matchedRow: null,
        actualScore: Math.round(score * 0.7),
        actualLevel: 'Not added (assessment signal)',
        verificationStatus: 'Not added',
      };
    }
  }

  return {
    matchedRow: null,
    actualScore: 0,
    actualLevel: 'Not added',
    verificationStatus: 'Not added',
  };
}

export async function analyzeSkillGapWithAI(params: {
  user: AuthUser;
  targetRole: string;
  studentSkills: StudentSkillRow[];
  assessmentScores: Record<string, number>;
  availablePrograms: Array<{ title: string; provider_name: string; duration: string; target_skills: string[] }>;
}) {
  const { user, targetRole, studentSkills, assessmentScores, availablePrograms } = params;
  const blueprint =
    TARGET_ROLE_BLUEPRINTS.find((b) => b.role.toLowerCase() === targetRole.toLowerCase()) ||
    TARGET_ROLE_BLUEPRINTS[0];

  const comparisons = blueprint.requirements.map((req) => {
    const match = matchStudentSkill(req, studentSkills, assessmentScores);
    const gap = Math.max(0, req.requiredScore - match.actualScore);
    const status: 'Matched' | 'Needs Improvement' | 'Not Added' =
      match.actualScore === 0
        ? 'Not Added'
        : match.actualScore >= req.requiredScore
          ? 'Matched'
          : 'Needs Improvement';

    return {
      skill: req.skill,
      studentSkillName: match.matchedRow?.name ?? null,
      actualLevel: match.actualLevel,
      actualScore: match.actualScore,
      requiredLevel: req.requiredLevel,
      requiredScore: req.requiredScore,
      gap,
      importance: req.importance,
      status,
      verificationStatus: match.verificationStatus,
      whyItMatters: req.whyItMatters,
      resource: req.resource,
      certification: req.certification,
    };
  });

  const matchingSkills = comparisons.filter((c) => c.status === 'Matched');
  const missingOrGapSkills = comparisons.filter((c) => c.status !== 'Matched');
  const roleReadiness = comparisons.length
    ? Math.round(
        comparisons.reduce((sum, c) => sum + Math.min(100, (c.actualScore / c.requiredScore) * 100), 0) /
          comparisons.length
      )
    : 50;

  const matchedPrograms = availablePrograms.filter((p) =>
    missingOrGapSkills.some((g) =>
      p.target_skills.some(
        (ts) =>
          ts.toLowerCase().includes(g.skill.toLowerCase().split(' ')[0]) ||
          g.skill.toLowerCase().includes(ts.toLowerCase().split(' ')[0])
      )
    )
  );

  let aiProvider: 'gemini' | 'rule-based' = 'rule-based';
  let executiveSummary = `For **${blueprint.role}**, your current profile shows **${roleReadiness}% role readiness** across ${blueprint.requirements.length} core industry benchmarks (${matchingSkills.length} matched, ${missingOrGapSkills.length} requiring attention).`;

  const roadmap: Array<{ phase: string; title: string; focusSkills: string[]; action: string }> = [
    {
      phase: 'Weeks 1–2',
      title: 'Bridge Critical Missing Foundations',
      focusSkills: missingOrGapSkills.slice(0, 2).map((g) => g.skill),
      action:
        missingOrGapSkills.length > 0
          ? `Start with ${missingOrGapSkills[0].resource} and add hands-on practice projects to move ${missingOrGapSkills[0].skill} toward ${missingOrGapSkills[0].requiredLevel}.`
          : 'All core technical competencies meet target benchmarks — focus on mock system design interviews.',
    },
    {
      phase: 'Weeks 3–4',
      title: 'Build Verified Proof & Earn Certifications',
      focusSkills: missingOrGapSkills.slice(1, 3).map((g) => g.skill),
      action:
        missingOrGapSkills.length > 0
          ? `Complete ${missingOrGapSkills[0].certification} and upload the certificate under My Skills for institutional verification.`
          : 'Verify remaining self-declared skills via assessments or project certificates.',
    },
    {
      phase: 'Weeks 5–6',
      title: 'Apply to High-Match Roles & Portfolio Review',
      focusSkills: matchingSkills.slice(0, 2).map((m) => m.skill),
      action: `Highlight ${matchingSkills.map((m) => m.skill).slice(0, 2).join(' & ') || blueprint.role} artifacts in your Digital Portfolio before applying.`,
    },
  ];

  // Optional Gemini API integration when GEMINI_API_KEY is configured
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const prompt = `You are a career coach for Career Match AI. Analyze this student's real database record for target role "${blueprint.role}".
Student: ${user.name}, Degree: ${user.degree || 'B.Tech'} in ${user.branch}, CGPA: ${user.cgpa ?? 'N/A'}, Interests: ${user.career_interests.join(', ') || 'General'}.
Current declared skills: ${studentSkills.map((s) => `${s.name} (${s.proficiency_level}, ${s.verification_status})`).join('; ') || 'None'}.
Gap comparison: ${comparisons.map((c) => `${c.skill}: ${c.status} (${c.actualScore}% vs ${c.requiredScore}%)`).join('; ')}.
Write a concise 2-sentence personalized executive summary grounded ONLY in these actual skills and gaps (never invent verified credentials).`;

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 220 },
          }),
        }
      );
      if (geminiRes.ok) {
        const json = (await geminiRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          executiveSummary = text;
          aiProvider = 'gemini';
        }
      }
    } catch {
      // Fallback transparently to rule-based summary
    }
  }

  return {
    targetRole: blueprint.role,
    roleSummary: blueprint.summary,
    avgSalary: blueprint.avgSalary,
    demandTrend: blueprint.demandTrend,
    roleReadiness,
    aiProvider,
    executiveSummary,
    currentSkills: studentSkills.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      proficiencyLevel: s.proficiency_level,
      proficiencyScore: s.proficiency_score,
      verificationStatus: s.verification_status,
    })),
    comparisons,
    matchingSkills,
    missingSkills: missingOrGapSkills,
    recommendedResources: missingOrGapSkills.map((g) => ({
      skill: g.skill,
      resource: g.resource,
      whyItMatters: g.whyItMatters,
    })),
    suggestedCertifications: [
      ...missingOrGapSkills.map((g) => g.certification),
      ...matchedPrograms.map((p) => `${p.title} (${p.provider_name})`),
    ].slice(0, 6),
    improvementRoadmap: roadmap,
  };
}

interface SkillQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

const DOMAIN_QUIZ_BANK: Array<{ match: RegExp; questions: SkillQuizQuestion[] }> = [
  {
    match: /web|react|frontend|html|css|typescript|javascript|node|express/i,
    questions: [
      {
        id: 'q1',
        question: 'Which HTTP status code indicates a newly created resource after a successful POST request?',
        options: ['200 OK', '201 Created', '204 No Content', '304 Not Modified'],
        correctIndex: 1,
      },
      {
        id: 'q2',
        question: 'In React, why should list items have stable unique `key` props instead of array indexes when items reorder?',
        options: [
          'Keys encrypt component state in memory',
          'Stable keys let React reconcile DOM nodes accurately without corrupting component state',
          'Array indexes trigger TypeScript compiler errors',
          'Keys automatically cache API responses',
        ],
        correctIndex: 1,
      },
      {
        id: 'q3',
        question: 'What is the primary security benefit of storing session JWTs in `HttpOnly` cookies vs `localStorage`?',
        options: [
          'Cookies have unlimited 100 MB storage',
          'Client-side JavaScript cannot read `HttpOnly` cookies during an XSS attack',
          'Cookies disable CORS checks automatically',
          'Cookies compress JSON payloads',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    match: /data structures|algorithms|dsa|c\+\+|java|python|programming/i,
    questions: [
      {
        id: 'q1',
        question: 'What is the worst-case time complexity of searching for a key in a balanced Binary Search Tree (e.g., AVL or Red-Black Tree)?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
      },
      {
        id: 'q2',
        question: 'Which data structure is used to implement Breadth-First Search (BFS) on a graph?',
        options: ['Stack', 'Priority Queue', 'FIFO Queue', 'Disjoint Set Union'],
        correctIndex: 2,
      },
      {
        id: 'q3',
        question: 'Why are hash tables typically O(1) average lookup rather than O(1) worst-case?',
        options: [
          'Because hash keys must be sorted alphabetically',
          'Because hash collisions can degrade bucket chains to O(n) in pathological cases',
          'Because hash functions require disk I/O',
          'Because arrays cannot be resized',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    match: /sql|database|postgres|mysql|mongo/i,
    questions: [
      {
        id: 'q1',
        question: 'Which database mechanism ensures a multi-step money transfer either fully commits or fully rolls back?',
        options: ['Denormalization', 'ACID Transactions', 'Full-Text Indexing', 'Connection Pooling'],
        correctIndex: 1,
      },
      {
        id: 'q2',
        question: 'When does adding a B-Tree index on a column improve query performance?',
        options: [
          'When queries filter/join frequently on that column in high-cardinality tables',
          'When the table only has 5 rows',
          'When performing unindexed bulk writes every millisecond',
          'Only when storing binary blobs',
        ],
        correctIndex: 0,
      },
      {
        id: 'q3',
        question: 'What is the N+1 query problem in backend APIs?',
        options: [
          'Returning HTTP 501 on DELETE requests',
          'Executing 1 query for parent rows and N additional queries inside a loop for child rows',
          'Creating more than 1 primary key per table',
          'Using INNER JOIN on two indexed tables',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    match: /ai|ml|rag|llm|generative|machine learning|deep learning/i,
    questions: [
      {
        id: 'q1',
        question: 'In a Retrieval-Augmented Generation (RAG) pipeline, why are documents split into overlapping chunks before embedding?',
        options: [
          'To increase GPU memory usage',
          'To fit embedding context limits while preserving semantic continuity across boundaries',
          'To bypass authentication checks',
          'To avoid using cosine similarity',
        ],
        correctIndex: 1,
      },
      {
        id: 'q2',
        question: 'Which metric best measures whether a binary classifier captures positive cases when false negatives are costly?',
        options: ['Recall', 'Training Loss Only', 'R-squared', 'Epoch Count'],
        correctIndex: 0,
      },
      {
        id: 'q3',
        question: 'What causes overfitting in supervised machine learning models?',
        options: [
          'Too much regularization penalty',
          'Model memorizes training noise and fails to generalize to unseen validation data',
          'Using a validation split',
          'Normalizing input features',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    match: /cloud|docker|kubernetes|devops|cyber|security|linux/i,
    questions: [
      {
        id: 'q1',
        question: 'What is the primary purpose of multi-stage Docker builds?',
        options: [
          'Run multiple operating system kernels simultaneously',
          'Keep final production container images small by excluding build tools and dev dependencies',
          'Disable container networking',
          'Replace environment variables with hardcoded passwords',
        ],
        correctIndex: 1,
      },
      {
        id: 'q2',
        question: 'Which principle limits each service or user to only the permissions strictly needed for its task?',
        options: ['Security through Obscurity', 'Principle of Least Privilege', 'Open Relay', 'Busy Waiting'],
        correctIndex: 1,
      },
      {
        id: 'q3',
        question: 'Why are readiness probes important in Kubernetes deployments?',
        options: [
          'They prevent traffic from routing to a pod before the application is ready to serve requests',
          'They automatically double CPU limits',
          'They encrypt Git commit history',
          'They replace TLS certificates',
        ],
        correctIndex: 0,
      },
    ],
  },
];

const DEFAULT_SKILL_QUIZ: SkillQuizQuestion[] = [
  {
    id: 'q1',
    question: 'When designing a new feature or system module, what is the strongest first engineering step?',
    options: [
      'Clarify requirements, edge cases, and measurable acceptance criteria before implementation',
      'Skip tests and push directly to production',
      'Duplicate existing helper functions into every file',
      'Disable error handling to simplify code',
    ],
    correctIndex: 0,
  },
  {
    id: 'q2',
    question: 'How should sensitive configuration like API keys and database secrets be managed?',
    options: [
      'Committed directly into source files',
      'Injected via environment variables or secret managers outside version control',
      'Displayed inside browser error alerts',
      'Shared inside public README files',
    ],
    correctIndex: 1,
  },
  {
    id: 'q3',
    question: 'What ensures regressions are caught reliably as a codebase grows?',
    options: [
      'Automated unit/integration tests and type checking in CI',
      'Removing validation rules',
      'Manual testing once a year',
      'Ignoring build warnings',
    ],
    correctIndex: 0,
  },
];

function selectQuizBank(skillName: string, category: string): SkillQuizQuestion[] {
  const combined = `${skillName} ${category}`;
  const found = DOMAIN_QUIZ_BANK.find((b) => b.match.test(combined));
  return found ? found.questions : DEFAULT_SKILL_QUIZ;
}

export function getSkillQuizQuestions(skillName: string, category: string) {
  return selectQuizBank(skillName, category).map(({ id, question, options }) => ({
    id,
    question,
    options,
  }));
}

export function gradeSkillQuiz(
  skillName: string,
  category: string,
  answers: Record<string, number>
): { passed: boolean; scorePercent: number; correctCount: number; total: number } {
  const bank = selectQuizBank(skillName, category);
  const correctCount = bank.filter((q) => answers[q.id] === q.correctIndex).length;
  const total = bank.length;
  const scorePercent = Math.round((correctCount / total) * 100);
  return {
    passed: correctCount >= 2,
    scorePercent,
    correctCount,
    total,
  };
}

const RESUME_SKILL_CATALOG: Array<{ pattern: RegExp; name: string; category: string }> = [
  { pattern: /\btypescript\b/i, name: 'TypeScript', category: 'Programming Languages' },
  { pattern: /\bjavascript\b/i, name: 'JavaScript', category: 'Programming Languages' },
  { pattern: /\bpython\b/i, name: 'Python', category: 'Programming Languages' },
  { pattern: /\bc\+\+\b/i, name: 'C++', category: 'Programming Languages' },
  { pattern: /\bjava\b/i, name: 'Java', category: 'Programming Languages' },
  { pattern: /\breact(?:\.js)?\b/i, name: 'React', category: 'Web Development' },
  { pattern: /\bnext\.?js\b/i, name: 'Next.js', category: 'Web Development' },
  { pattern: /\bnode(?:\.js)?\b/i, name: 'Node.js', category: 'Web Development' },
  { pattern: /\bexpress\b/i, name: 'Express.js', category: 'Web Development' },
  { pattern: /\bhtml5?\b/i, name: 'HTML', category: 'Web Development' },
  { pattern: /\bcss3?\b/i, name: 'CSS', category: 'Web Development' },
  { pattern: /\btailwind/i, name: 'Tailwind CSS', category: 'Web Development' },
  { pattern: /\breact native\b|\bflutter\b|\bkotlin\b/i, name: 'Mobile App Development', category: 'App Development' },
  { pattern: /\bdata structures\b|\balgorithms\b|\bdsa\b/i, name: 'Data Structures & Algorithms', category: 'Data Structures and Algorithms' },
  { pattern: /\bsql\b|\bpostgresql\b|\bmysql\b|\bsqlite\b/i, name: 'SQL & Relational Databases', category: 'Database Management' },
  { pattern: /\bmongodb\b/i, name: 'MongoDB', category: 'Database Management' },
  { pattern: /\bredis\b/i, name: 'Redis', category: 'Database Management' },
  { pattern: /\bmachine learning\b|\bpytorch\b|\btensorflow\b|\bscikit/i, name: 'Machine Learning', category: 'Artificial Intelligence and Machine Learning' },
  { pattern: /\brag\b|\bllm\b|\bgenerative ai\b|\blangchain\b/i, name: 'Generative AI & RAG', category: 'Generative AI and RAG' },
  { pattern: /\bowasp\b|\bcybersecurity\b|\bpenetration\b|\biam\b/i, name: 'Application Security', category: 'Cybersecurity' },
  { pattern: /\bdocker\b/i, name: 'Docker', category: 'Cloud Computing' },
  { pattern: /\bkubernetes\b|\bk8s\b/i, name: 'Kubernetes', category: 'Cloud Computing' },
  { pattern: /\baws\b|\bazure\b|\bgcp\b|\bcloud\b/i, name: 'Cloud Infrastructure', category: 'Cloud Computing' },
  { pattern: /\bgit\b|\bgithub\b|\bci\/cd\b/i, name: 'Git & CI/CD', category: 'Development Tools' },
  { pattern: /\bcommunication\b|\bleadership\b|\bagile\b/i, name: 'Technical Communication', category: 'Soft Skills' },
];

export function extractSkillsFromText(rawText: string): Array<{ name: string; category: string }> {
  const found: Array<{ name: string; category: string }> = [];
  const seen = new Set<string>();
  for (const item of RESUME_SKILL_CATALOG) {
    if (item.pattern.test(rawText) && !seen.has(item.name.toLowerCase())) {
      seen.add(item.name.toLowerCase());
      found.push({ name: item.name, category: item.category });
    }
  }
  return found;
}

export async function generateAssistantReplyAsync(params: {
  user: AuthUser;
  prompt: string;
  readiness: number;
  strengths: Array<{ skill: string; score: number }>;
  gaps: Array<{ skill: string; score: number; benchmark: number; gap: number }>;
  topRole: { role: string; compatibility: number; missingSkills: string[] } | null;
  topOpportunities: Array<{ title: string; company_name: string; kind: string; matchScore: number }>;
  recommendedPrograms: Array<{ title: string; provider_name: string; duration: string }>;
  studentSkills?: Array<{ name: string; proficiency_level: string; verification_status: string }>;
  attachmentContext?: string;
}): Promise<{ content: string; aiProvider: 'gemini' | 'rule-based' }> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const sysPrompt = `You are the Career Match AI Assistant. Answer concisely in clean Markdown based strictly on this user's live profile (never invent credentials or verification).
User: ${params.user.name} (${params.user.role}), Branch: ${params.user.branch}, CGPA: ${params.user.cgpa ?? 'N/A'}, Readiness: ${params.readiness}%.
Skills: ${(params.studentSkills ?? []).map((s) => `${s.name} [${s.proficiency_level}, ${s.verification_status}]`).join(', ') || 'None'}.
Top Role Match: ${params.topRole ? `${params.topRole.role} (${params.topRole.compatibility}%)` : 'Not assessed'}.
Top Gaps: ${params.gaps.slice(0, 3).map((g) => `${g.skill} (-${g.gap}%)`).join(', ') || 'None'}.
Top Opportunities: ${params.topOpportunities.slice(0, 3).map((o) => `${o.title} at ${o.company_name} (${o.matchScore}%)`).join('; ') || 'None'}.
${params.attachmentContext ? `Attached Context: ${params.attachmentContext.slice(0, 800)}` : ''}
User Question: ${params.prompt}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: sysPrompt }] }],
            generationConfig: { temperature: 0.35, maxOutputTokens: 450 },
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return { content: text, aiProvider: 'gemini' };
        }
      }
    } catch {
      // Fallback transparently to rule-based responder
    }
  }

  return { content: generateAssistantReply(params), aiProvider: 'rule-based' };
}

