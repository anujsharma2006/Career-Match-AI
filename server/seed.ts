import fs from 'node:fs';
import path from 'node:path';
import { db, UPLOADS_DIR } from './db.ts';
import { hashPassword } from './auth.ts';
import { evaluateAssessment } from './engine.ts';

export function seedDatabaseIfEmpty(): void {
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (existing.cnt > 0) {
    ensureStudentSkillsAndProfileSeed();
    return;
  }

  const demoPasswordHash = hashPassword('Demo@2026');

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, organization, department, branch, graduation_year, cgpa, title, bio, location, avatar_initials, theme_preference)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'dark')
  `);

  const student1Id = Number(
    insertUser.run(
      'Aarav Sharma',
      'student@aic.edu',
      demoPasswordHash,
      'student',
      'National Institute of Technology',
      'School of Computing',
      'Computer Science & Engineering',
      2026,
      8.8,
      'Final-Year B.Tech CS • Full-Stack & Cloud',
      'Building scalable developer tools and distributed web applications. Open to summer internships and SDE roles.',
      'Bengaluru, India',
      'AS'
    ).lastInsertRowid
  );

  const student2Id = Number(
    insertUser.run(
      'Priya Nair',
      'priya@aic.edu',
      demoPasswordHash,
      'student',
      'National Institute of Technology',
      'School of Computing',
      'AI & Data Science',
      2026,
      9.1,
      'B.Tech AI & DS • Applied ML Researcher',
      'Focused on LLM evaluation, tabular ML pipelines, and healthcare diagnostics.',
      'Hyderabad, India',
      'PN'
    ).lastInsertRowid
  );

  const student3Id = Number(
    insertUser.run(
      'Rohan Verma',
      'rohan@aic.edu',
      demoPasswordHash,
      'student',
      'National Institute of Technology',
      'Electronics & Systems',
      'Electronics & Communication',
      2027,
      8.1,
      'Pre-Final Year ECE • Embedded & Cloud IoT',
      'Interested in edge computing, telemetry pipelines, and platform reliability.',
      'Pune, India',
      'RV'
    ).lastInsertRowid
  );

  const academicianId = Number(
    insertUser.run(
      'Dr. Meera Kulkarni',
      'faculty@aic.edu',
      demoPasswordHash,
      'academician',
      'National Institute of Technology',
      'Computer Science & Engineering',
      'Distributed Systems Lab',
      null,
      null,
      'Associate Professor & Industry Research Lead',
      'Leading applied research in cloud-native telemetry, curriculum modernization, and industry-sponsored capstone labs.',
      'Bengaluru, India',
      'MK'
    ).lastInsertRowid
  );

  const industry1Id = Number(
    insertUser.run(
      'Elena Vance',
      'industry@aic.edu',
      demoPasswordHash,
      'industry',
      'LinearCloud Systems',
      'University Talent & Developer Relations',
      '',
      null,
      null,
      'Head of Early Careers & Academia Partnerships',
      'Partnering with leading engineering universities for internships, certifications, and full-time SDE hiring.',
      'Bengaluru / Remote',
      'EV'
    ).lastInsertRowid
  );

  const industry2Id = Number(
    insertUser.run(
      'Vikram Mehta',
      'vikram@quantumlattice.io',
      demoPasswordHash,
      'industry',
      'QuantumLattice AI',
      'Applied AI Engineering',
      '',
      null,
      null,
      'VP Engineering & Research Collaborations',
      'Hiring applied ML engineers and sponsoring faculty consultancy projects in enterprise inference.',
      'Hyderabad, India',
      'VM'
    ).lastInsertRowid
  );

  const institutionId = Number(
    insertUser.run(
      'Prof. Rajesh Iyer',
      'institution@aic.edu',
      demoPasswordHash,
      'institution',
      'National Institute of Technology',
      'Career Development & Industry Relations Cell',
      '',
      null,
      null,
      'Dean of Industry Relations & Placements',
      'Overseeing institutional skill readiness, campus placements, MoUs, and academic verification workflows.',
      'Bengaluru, India',
      'RI'
    ).lastInsertRowid
  );

  // Skills catalog
  const skillsSeed: Array<[string, 'technical' | 'soft', number, number, string]> = [
    ['TypeScript & React', 'technical', 94, 75, 'Modern component architecture, state management, and strict TypeScript web engineering.'],
    ['Node.js & APIs', 'technical', 90, 74, 'REST/GraphQL service design, authentication, concurrency, and observability.'],
    ['Python & Data Science', 'technical', 92, 75, 'Data wrangling, scientific computing, automation, and statistical analysis.'],
    ['SQL & Databases', 'technical', 88, 72, 'Relational schema modeling, query optimization, indexing, and transactions.'],
    ['Cloud & DevOps', 'technical', 91, 72, 'Containers, CI/CD automation, Linux, cloud deployment, and monitoring.'],
    ['Applied AI & ML', 'technical', 95, 70, 'Model evaluation, feature engineering, RAG workflows, and inference APIs.'],
    ['Cybersecurity', 'technical', 85, 68, 'Application security, OWASP mitigation, IAM, and secure SDLC practices.'],
    ['Communication', 'soft', 93, 75, 'Structured technical writing, stakeholder updates, and crisp documentation.'],
    ['Problem Solving', 'soft', 96, 78, 'Root-cause analysis, algorithmic decomposition, and pragmatic trade-offs.'],
    ['Teamwork', 'soft', 90, 75, 'Cross-functional collaboration, code reviews, and agile delivery habits.'],
    ['Leadership', 'soft', 82, 70, 'Initiative ownership, mentoring juniors, and driving projects to completion.'],
    ['Adaptability', 'soft', 87, 74, 'Rapidly ramping up on unfamiliar codebases, frameworks, and domain constraints.'],
  ];

  const insertSkill = db.prepare(
    'INSERT INTO skills_catalog (name, category, industry_demand, benchmark_score, description) VALUES (?, ?, ?, ?, ?)'
  );
  for (const s of skillsSeed) {
    insertSkill.run(...s);
  }

  const benchmarks = skillsSeed.map((s) => ({
    name: s[0],
    category: s[1],
    demand: s[2],
    benchmark: s[3],
  }));

  const saveAssessment = (
    userId: number,
    tech: Record<string, number>,
    soft: Record<string, number>,
    aptAnswers: Record<string, number>,
    interests: string[],
    durationSec: number
  ) => {
    const evaluated = evaluateAssessment(tech, soft, aptAnswers, benchmarks, interests);
    db.prepare(`
      INSERT INTO assessments (
        user_id, technical_scores, soft_scores, aptitude_score, aptitude_total,
        aptitude_answers, career_interests, duration_seconds, overall_readiness,
        strengths, skill_gaps, recommended_roles, ai_recommendations
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      JSON.stringify(tech),
      JSON.stringify(soft),
      evaluated.aptitudeScore,
      evaluated.aptitudeTotal,
      JSON.stringify(aptAnswers),
      JSON.stringify(interests),
      durationSec,
      evaluated.overallReadiness,
      JSON.stringify(evaluated.strengths),
      JSON.stringify(evaluated.skillGaps),
      JSON.stringify(evaluated.recommendedRoles),
      JSON.stringify(evaluated.aiRecommendations)
    );
  };

  saveAssessment(
    student1Id,
    {
      'TypeScript & React': 86,
      'Node.js & APIs': 82,
      'Python & Data Science': 71,
      'SQL & Databases': 79,
      'Cloud & DevOps': 58,
      'Applied AI & ML': 62,
      Cybersecurity: 54,
    },
    {
      Communication: 84,
      'Problem Solving': 88,
      Teamwork: 82,
      Leadership: 76,
      Adaptability: 85,
    },
    { 'apt-1': 2, 'apt-2': 1, 'apt-3': 1, 'apt-4': 1, 'apt-5': 2, 'apt-6': 2 },
    ['Full-Stack Software Engineer', 'Cloud SaaS & Product Tech'],
    640
  );

  saveAssessment(
    student2Id,
    {
      'TypeScript & React': 70,
      'Node.js & APIs': 68,
      'Python & Data Science': 92,
      'SQL & Databases': 84,
      'Cloud & DevOps': 69,
      'Applied AI & ML': 90,
      Cybersecurity: 60,
    },
    {
      Communication: 86,
      'Problem Solving': 91,
      Teamwork: 85,
      Leadership: 81,
      Adaptability: 88,
    },
    { 'apt-1': 2, 'apt-2': 1, 'apt-3': 1, 'apt-4': 1, 'apt-5': 2, 'apt-6': 2 },
    ['Applied AI / ML Engineer', 'Data & Analytics Engineer'],
    590
  );

  saveAssessment(
    student3Id,
    {
      'TypeScript & React': 62,
      'Node.js & APIs': 65,
      'Python & Data Science': 74,
      'SQL & Databases': 64,
      'Cloud & DevOps': 79,
      'Applied AI & ML': 55,
      Cybersecurity: 72,
    },
    {
      Communication: 74,
      'Problem Solving': 79,
      Teamwork: 80,
      Leadership: 72,
      Adaptability: 78,
    },
    { 'apt-1': 2, 'apt-2': 1, 'apt-3': 1, 'apt-4': 0, 'apt-5': 2, 'apt-6': 1 },
    ['Cloud & Platform Engineer'],
    710
  );

  // Learning Programs
  const insertProg = db.prepare(`
    INSERT INTO learning_programs (provider_id, title, provider_name, type, description, target_skills, duration, mode, certification_offered, seats, level)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const prog1Id = Number(
    insertProg.run(
      industry1Id,
      'Production Cloud & Kubernetes Engineering',
      'LinearCloud Academy',
      'certification',
      'Hands-on industry certification covering Docker containers, CI/CD pipelines, Kubernetes deployments, and observability.',
      JSON.stringify(['Cloud & DevOps', 'Node.js & APIs']),
      '4 Weeks',
      'Online',
      1,
      120,
      'Intermediate'
    ).lastInsertRowid
  );

  const prog2Id = Number(
    insertProg.run(
      industry2Id,
      'Applied LLM & RAG Systems Bootcamp',
      'QuantumLattice Labs',
      'training',
      'Build, benchmark, and deploy retrieval-augmented AI systems with vector indexing and guardrails.',
      JSON.stringify(['Applied AI & ML', 'Python & Data Science']),
      '6 Weeks',
      'Hybrid',
      1,
      80,
      'Intermediate'
    ).lastInsertRowid
  );

  const prog3Id = Number(
    insertProg.run(
      industry1Id,
      'Application Security & Secure API Architecture',
      'LinearCloud Security Guild',
      'workshop',
      'Practical workshop on OWASP Top 10, zero-trust auth, rate limiting, and secret management.',
      JSON.stringify(['Cybersecurity', 'Node.js & APIs']),
      '2 Weeks',
      'Online',
      1,
      150,
      'Beginner–Intermediate'
    ).lastInsertRowid
  );

  const prog4Id = Number(
    insertProg.run(
      industry1Id,
      'Full-Stack TypeScript & System Design Mentorship',
      'LinearCloud Systems Team',
      'mentorship',
      '1:1 weekly architecture reviews with staff engineers covering distributed caching, Postgres indexing, and UI performance.',
      JSON.stringify(['TypeScript & React', 'SQL & Databases', 'Problem Solving']),
      '5 Weeks',
      'Online',
      1,
      40,
      'Advanced'
    ).lastInsertRowid
  );

  db.prepare(
    `INSERT INTO program_enrollments (program_id, user_id, progress, status, certificate_code, completed_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(prog4Id, student1Id, 100, 'completed', 'AIC-LC-2026-8841', new Date().toISOString());

  db.prepare(
    `INSERT INTO program_enrollments (program_id, user_id, progress, status)
     VALUES (?, ?, ?, ?)`
  ).run(prog1Id, student1Id, 45, 'in_progress');

  db.prepare(
    `INSERT INTO program_enrollments (program_id, user_id, progress, status, certificate_code, completed_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(prog2Id, student2Id, 100, 'completed', 'AIC-QL-2026-4120', new Date().toISOString());

  // Opportunities (Internships, Placements, Projects, Apprenticeships)
  const insertOpp = db.prepare(`
    INSERT INTO opportunities (
      company_id, kind, title, company_name, company_domain, location, work_mode,
      compensation, duration, min_readiness, min_cgpa, eligibility_criteria,
      required_skills, description, responsibilities, deadline, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
  `);

  const opp1Id = Number(
    insertOpp.run(
      industry1Id,
      'internship',
      'Software Engineering Intern — Product Platform',
      'LinearCloud Systems',
      'Cloud SaaS',
      'Bengaluru, India',
      'Hybrid',
      '₹45,000 / month',
      '6 Months',
      70,
      7.5,
      'Final or Pre-Final year CS/IT/ECE students with CGPA >= 7.5',
      JSON.stringify(['TypeScript & React', 'Node.js & APIs', 'SQL & Databases', 'Problem Solving']),
      'Join the core Product Platform squad building real-time workflow telemetry, API gateways, and developer dashboards.',
      JSON.stringify([
        'Ship TypeScript + React features with automated integration tests',
        'Optimize PostgreSQL/SQLite query paths and REST API latency',
        'Participate in weekly architecture design reviews with senior engineers',
      ]),
      '2026-12-30'
    ).lastInsertRowid
  );

  const opp2Id = Number(
    insertOpp.run(
      industry2Id,
      'internship',
      'Applied AI & Data Engineering Intern',
      'QuantumLattice AI',
      'AI Infrastructure',
      'Hyderabad, India',
      'Remote',
      '₹50,000 / month',
      '4 Months',
      72,
      7.8,
      'Strong Python, SQL, and ML evaluation fundamentals; CGPA >= 7.8',
      JSON.stringify(['Python & Data Science', 'Applied AI & ML', 'SQL & Databases']),
      'Build automated evaluation harnesses, data preprocessing pipelines, and inference telemetry for enterprise AI workflows.',
      JSON.stringify([
        'Design reproducible Python evaluation pipelines',
        'Benchmark prompt & retrieval precision across domain datasets',
        'Present weekly findings to applied science mentors',
      ]),
      '2027-01-12'
    ).lastInsertRowid
  );

  const opp3Id = Number(
    insertOpp.run(
      industry1Id,
      'placement',
      'Associate Full-Stack Engineer (2026 Grad)',
      'LinearCloud Systems',
      'Cloud SaaS',
      'Bengaluru, India',
      'Hybrid',
      '₹16.5 LPA',
      'Full-Time',
      75,
      7.5,
      '2026 graduating cohort across CSE, IT, AI&DS; verified portfolio preferred',
      JSON.stringify(['TypeScript & React', 'Node.js & APIs', 'Cloud & DevOps', 'SQL & Databases', 'Communication']),
      'Full-time entry-level engineering role focused on end-to-end product delivery, scalable APIs, and cloud observability.',
      JSON.stringify([
        'Own product verticals from RFC design through production rollout',
        'Collaborate with design and product teams in 2-week sprints',
        'Maintain 99.95% service reliability and clean test coverage',
      ]),
      '2027-01-20'
    ).lastInsertRowid
  );

  const opp4Id = Number(
    insertOpp.run(
      industry2Id,
      'placement',
      'Junior ML Platform Engineer',
      'QuantumLattice AI',
      'AI Infrastructure',
      'Hyderabad / Remote',
      'Remote',
      '₹18.0 LPA',
      'Full-Time',
      76,
      8.0,
      'B.Tech/M.Tech 2026 graduates with ML + Cloud deployment experience',
      JSON.stringify(['Python & Data Science', 'Applied AI & ML', 'Cloud & DevOps', 'Problem Solving']),
      'Engineer scalable model-serving microservices, feature stores, and monitoring pipelines for production enterprise deployments.',
      JSON.stringify([
        'Containerize and deploy ML inference endpoints',
        'Automate model drift monitoring and evaluation reports',
        'Partner with university research labs on benchmark suites',
      ]),
      '2027-01-25'
    ).lastInsertRowid
  );

  const opp5Id = Number(
    insertOpp.run(
      industry1Id,
      'project',
      'Live Industry Capstone: Zero-Trust Campus Telemetry',
      'LinearCloud Security Guild',
      'Cybersecurity',
      'Remote',
      'Remote',
      '₹25,000 Grant + PPO Track',
      '10 Weeks',
      65,
      7.0,
      'Teams or individuals interested in Cloud Security & API Telemetry',
      JSON.stringify(['Cybersecurity', 'Cloud & DevOps', 'Node.js & APIs']),
      'Build an open-source campus API security scanner and anomaly dashboard mentored directly by LinearCloud security architects.',
      JSON.stringify([
        'Implement automated OWASP API checks',
        'Publish architecture report and live demo',
      ]),
      '2027-01-08'
    ).lastInsertRowid
  );

  const opp6Id = Number(
    insertOpp.run(
      industry1Id,
      'apprenticeship',
      'Cloud Reliability Apprenticeship',
      'LinearCloud Systems',
      'Infrastructure',
      'Pune, India',
      'On-site',
      '₹38,000 / month',
      '6 Months',
      66,
      7.0,
      'Final-year CS/ECE students interested in SRE, Linux, and Kubernetes',
      JSON.stringify(['Cloud & DevOps', 'Cybersecurity', 'Teamwork']),
      'Structured site reliability apprenticeship rotating across CI/CD automation, incident response, and multi-region observability.',
      JSON.stringify([
        'Build Terraform/Docker automation templates',
        'Shadow on-call reliability reviews and postmortems',
      ]),
      '2027-01-18'
    ).lastInsertRowid
  );

  // Saved opportunities for Aarav
  db.prepare('INSERT INTO saved_opportunities (user_id, opportunity_id) VALUES (?, ?)').run(student1Id, opp3Id);
  db.prepare('INSERT INTO saved_opportunities (user_id, opportunity_id) VALUES (?, ?)').run(student1Id, opp5Id);

  // Sample Applications
  const insertApp = db.prepare(`
    INSERT INTO applications (
      opportunity_id, student_id, status, match_score, cover_note,
      progress_percent, mentor_feedback, completion_remarks, timeline
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertApp.run(
    opp1Id,
    student1Id,
    'interview',
    85,
    'Built a distributed telemetry collector in TypeScript & PostgreSQL; excited to contribute to LinearCloud Product Platform.',
    65,
    'Strong TypeScript architecture and clean API structure in technical screen. Preparing for final system design round.',
    '',
    JSON.stringify([
      { stage: 'Applied', date: '2026-12-01', note: 'Submitted with verified portfolio' },
      { stage: 'Shortlisted', date: '2026-12-04', note: 'Passed 85% AI skill compatibility threshold' },
      { stage: 'Interview', date: '2026-12-09', note: 'Technical round scheduled with Platform Lead' },
    ])
  );

  insertApp.run(
    opp3Id,
    student1Id,
    'shortlisted',
    80,
    'Completed LinearCloud Full-Stack Mentorship with verified credential and 88% overall readiness.',
    40,
    'Shortlisted for campus placement drive; strengthen Kubernetes fundamentals before technical panel.',
    '',
    JSON.stringify([
      { stage: 'Applied', date: '2026-12-05', note: 'Direct campus placement application' },
      { stage: 'Shortlisted', date: '2026-12-10', note: 'Shortlisted based on skill match and CGPA 8.8' },
    ])
  );

  insertApp.run(
    opp2Id,
    student2Id,
    'offered',
    92,
    'Published RAG benchmarking suite achieving 19% latency reduction.',
    90,
    'Exceptional applied ML evaluation instincts. Internship offer extended for Spring 2027.',
    '',
    JSON.stringify([
      { stage: 'Applied', date: '2026-11-22', note: 'Submitted ML portfolio' },
      { stage: 'Shortlisted', date: '2026-11-25', note: 'Top 3% candidate match' },
      { stage: 'Interview', date: '2026-11-29', note: 'Completed ML case study' },
      { stage: 'Offered', date: '2026-12-06', note: 'Offer letter issued' },
    ])
  );

  insertApp.run(
    opp6Id,
    student3Id,
    'applied',
    76,
    'Built IoT edge-to-cloud telemetry gateway using Docker and MQTT.',
    20,
    '',
    '',
    JSON.stringify([{ stage: 'Applied', date: '2026-12-10', note: 'Application under initial review' }])
  );

  // Faculty Opportunities
  const insertFacOpp = db.prepare(`
    INSERT INTO faculty_opportunities (
      posted_by, kind, title, organization, domain, duration,
      funding_or_honorarium, description, required_expertise, deadline
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const facOpp1Id = Number(
    insertFacOpp.run(
      industry1Id,
      'faculty_internship',
      'Summer Faculty Immersion in Distributed Cloud Systems',
      'LinearCloud Systems',
      'Cloud Architecture & Observability',
      '8 Weeks (Summer 2027)',
      '₹1,20,000 Fellowship Honorarium',
      'Embed with LinearCloud platform teams to co-design real-world distributed systems curriculum modules and labs.',
      JSON.stringify(['Distributed Systems', 'Cloud Native', 'Curriculum Design']),
      '2027-02-01'
    ).lastInsertRowid
  );

  const facOpp2Id = Number(
    insertFacOpp.run(
      industry2Id,
      'research_project',
      'Joint R&D Grant: Domain-Specific Small Language Models',
      'QuantumLattice AI',
      'Applied AI & Efficient Inference',
      '12 Months',
      '₹18,00,000 Sponsored Grant',
      'Collaborative academia–industry research grant for quantized domain-adapted models with shared GPU cluster access.',
      JSON.stringify(['Deep Learning', 'Model Compression', 'Benchmarking']),
      '2027-01-28'
    ).lastInsertRowid
  );

  const facOpp3Id = Number(
    insertFacOpp.run(
      institutionId,
      'fdp',
      'National FDP: Integrating AI-Assisted Engineering in B.Tech Curricula',
      'NIT Academic Innovation Center',
      'Pedagogy & Applied AI',
      '2 Weeks (40 Hours)',
      'AICTE Recognized Certification',
      'Faculty Development Program equipping educators with industry case studies, rubrics, and project-based evaluation frameworks.',
      JSON.stringify(['Curriculum Modernization', 'Software Engineering', 'AI Tools']),
      '2027-01-15'
    ).lastInsertRowid
  );

  insertFacOpp.run(
    industry1Id,
    'consultancy',
    'Advisory Consultancy: High-Throughput Academic Credential Verification',
    'LinearCloud Systems',
    'Applied Cryptography & EdTech',
    '4 Months',
    '₹3,50,000 Consultancy Retainer',
    'Design verifiable digital credential schemas compatible with university ERP and national skill registries.',
    JSON.stringify(['Information Security', 'Database Systems', 'Standards']),
    '2027-02-10'
  );

  db.prepare(`
    INSERT INTO faculty_applications (faculty_opportunity_id, academician_id, proposal_summary, status, progress_notes)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    facOpp1Id,
    academicianId,
    'Proposal to translate LinearCloud production tracing case studies into a 4-credit undergraduate Cloud Observability lab.',
    'approved',
    'MoU milestone 1 signed; curriculum outline reviewed by LinearCloud staff architect.'
  );

  db.prepare(`
    INSERT INTO faculty_applications (faculty_opportunity_id, academician_id, proposal_summary, status, progress_notes)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    facOpp2Id,
    academicianId,
    'Joint lab benchmark on INT4 quantization latency across engineering documentation corpora.',
    'under_review',
    'Technical evaluation panel scheduled next week.'
  );

  // Collaborations
  const insertCollab = db.prepare(`
    INSERT INTO collaborations (creator_id, kind, title, description, host_org, target_audience, event_date, status, seats)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const collab1Id = Number(
    insertCollab.run(
      industry1Id,
      'innovation_challenge',
      'LinearCloud FinOps & Telemetry Hackathon 2026',
      '48-hour nationwide student–faculty challenge to optimize cloud compute cost and latency using real anonymized traces.',
      'LinearCloud Systems',
      'both',
      '2026-12-22',
      'upcoming',
      120
    ).lastInsertRowid
  );

  const collab2Id = Number(
    insertCollab.run(
      industry2Id,
      'guest_lecture',
      'Architecting Low-Latency AI Inference at Scale',
      'Interactive masterclass by QuantumLattice VP Engineering covering KV caching, batching, and evaluation loops.',
      'QuantumLattice AI',
      'students',
      '2026-12-18',
      'upcoming',
      200
    ).lastInsertRowid
  );

  const collab3Id = Number(
    insertCollab.run(
      academicianId,
      'research_partnership',
      'Industry–Academia Joint Lab on Edge Telemetry',
      'Ongoing multi-semester live project pairing 12 final-year students with LinearCloud engineers and NIT faculty.',
      'NIT Distributed Systems Lab',
      'both',
      '2026-12-15',
      'active',
      30
    ).lastInsertRowid
  );

  db.prepare('INSERT INTO collaboration_participants (collaboration_id, user_id, role_in_collab) VALUES (?, ?, ?)').run(
    collab1Id,
    student1Id,
    'Team Lead'
  );
  db.prepare('INSERT INTO collaboration_participants (collaboration_id, user_id, role_in_collab) VALUES (?, ?, ?)').run(
    collab3Id,
    student1Id,
    'Student Researcher'
  );
  db.prepare('INSERT INTO collaboration_participants (collaboration_id, user_id, role_in_collab) VALUES (?, ?, ?)').run(
    collab3Id,
    industry1Id,
    'Industry Mentor'
  );

  // Portfolio Items for Aarav
  const insertPortfolio = db.prepare(`
    INSERT INTO portfolio_items (student_id, kind, title, issuer_or_org, date_label, description, tech_stack, verified, verified_by, credential_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPortfolio.run(
    student1Id,
    'project',
    'PulseTrace — Distributed Microservice Latency Monitor',
    'NIT Systems Capstone',
    'Nov 2026',
    'Built an OpenTelemetry-compatible trace collector with sub-15ms ingestion and interactive flamegraph viewer.',
    JSON.stringify(['TypeScript', 'React', 'Node.js', 'SQLite']),
    1,
    'Dr. Meera Kulkarni (NIT)',
    'https://github.com/aarav-sharma/pulsetrace'
  );

  insertPortfolio.run(
    student1Id,
    'project',
    'SkillGraph — Campus Peer-Review & Rubric Engine',
    'Open Source Initiative',
    'Aug 2026',
    'Designed automated code rubric scoring and team velocity dashboards adopted by 340+ students.',
    JSON.stringify(['React', 'Tailwind', 'PostgreSQL', 'Express']),
    1,
    'Prof. Rajesh Iyer (Placement Cell)',
    'https://github.com/aarav-sharma/skillgraph'
  );

  insertPortfolio.run(
    student1Id,
    'certification',
    'Full-Stack TypeScript & System Design Mentorship',
    'LinearCloud Systems Team',
    'Dec 2026',
    'Completed 5-week industry mentorship with architecture review sign-off.',
    JSON.stringify(['TypeScript & React', 'SQL & Databases']),
    1,
    'LinearCloud Systems',
    'AIC-LC-2026-8841'
  );

  insertPortfolio.run(
    student1Id,
    'internship',
    'Backend Engineering Intern',
    'FinStack Payments (Summer Cohort)',
    'May – Jul 2026',
    'Reduced reconciliation batch runtime by 37% via indexed SQL pipelines and idempotent retry queues.',
    JSON.stringify(['Node.js', 'SQL', 'Redis']),
    1,
    'NIT Career Cell',
    ''
  );

  insertPortfolio.run(
    student1Id,
    'achievement',
    'National Smart Campus Hackathon Finalist (Top 4 / 240 Teams)',
    'National Innovation Council',
    'Oct 2026',
    'Recognized for real-time campus placement readiness analytics architecture.',
    JSON.stringify(['Product Engineering', 'Analytics']),
    1,
    'Prof. Rajesh Iyer (NIT)',
    ''
  );

  // Seed real sample documents on disk so downloads work immediately
  const sampleResumeText = `AARAV SHARMA\nB.Tech Computer Science & Engineering (2026) | CGPA: 8.80\nBengaluru, India | student@aic.edu\n\nCORE SKILLS\n- TypeScript, React, Node.js, SQL, REST APIs, Docker\n\nEXPERIENCE\n- Backend Engineering Intern, FinStack Payments (Summer 2026): Reduced batch latency by 37%.\n\nPROJECTS\n- PulseTrace: Distributed microservice latency monitor with OpenTelemetry ingestion.\n- SkillGraph: Campus peer-review and rubric platform.\n`;
  const resumePath = path.join(UPLOADS_DIR, 'aarav_sharma_resume.txt');
  fs.writeFileSync(resumePath, sampleResumeText, 'utf8');

  const certPath = path.join(UPLOADS_DIR, 'linearcloud_mentorship_cert.txt');
  fs.writeFileSync(
    certPath,
    'CERTIFICATE OF COMPLETION\nRecipient: Aarav Sharma\nProgram: Full-Stack TypeScript & System Design Mentorship\nCredential ID: AIC-LC-2026-8841\nIssuer: LinearCloud Systems\nStatus: Verified\n',
    'utf8'
  );

  const insertDoc = db.prepare(`
    INSERT INTO documents (user_id, doc_type, title, file_name, mime_type, file_size, storage_path, verified, verified_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertDoc.run(
    student1Id,
    'resume',
    'Aarav Sharma — Software Engineering Resume (2026)',
    'aarav_sharma_resume.txt',
    'text/plain',
    Buffer.byteLength(sampleResumeText),
    'aarav_sharma_resume.txt',
    1,
    'NIT Placement Cell'
  );

  insertDoc.run(
    student1Id,
    'certificate',
    'LinearCloud System Design Mentorship Certificate',
    'linearcloud_mentorship_cert.txt',
    'text/plain',
    210,
    'linearcloud_mentorship_cert.txt',
    1,
    'LinearCloud Systems'
  );

  // Integrations
  const insertInt = db.prepare(`
    INSERT INTO integration_records (provider_name, category, status, last_sync_at, synced_count, details)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertInt.run(
    'Coursera & NPTEL Learning Sync',
    'Learning & MOOCs',
    'connected',
    '2026-12-12T09:15:00Z',
    342,
    'Synchronizes completed MOOC credits and verified assessment scores directly into student portfolios.'
  );
  insertInt.run(
    'AWS Academy & Certiport Registry',
    'Certification Provider',
    'connected',
    '2026-12-11T18:30:00Z',
    128,
    'Validates cloud practitioner and developer badge hashes against issuer registries.'
  );
  insertInt.run(
    'Institutional Academic SIS / ERP',
    'Institutional Database',
    'connected',
    '2026-12-12T06:00:00Z',
    1240,
    'Imports verified CGPA, branch metadata, semester transcripts, and graduation cohort records.'
  );
  insertInt.run(
    'National Skill & Internship Registry',
    'Policy & Accreditation',
    'connected',
    '2026-12-10T14:20:00Z',
    518,
    'Exports anonymized employability, internship completion, and FDP compliance metrics.'
  );

  // Initial Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, title, message, type, read, link_tab)
    VALUES (?, ?, ?, ?, 0, ?)
  `);

  insertNotif.run(
    student1Id,
    'Interview Scheduled — LinearCloud Systems',
    'Your Software Engineering Intern application advanced to Technical Interview.',
    'success',
    'applications'
  );
  insertNotif.run(
    student1Id,
    'Skill Gap Alert: Cloud & DevOps',
    'Closing your 14% gap in Cloud & DevOps boosts your Associate Full-Stack Engineer match to 91%.',
    'info',
    'recommendations'
  );
  insertNotif.run(
    industry1Id,
    '3 High-Match Candidates Shortlisted',
    'Aarav Sharma (85% match) and Priya Nair (88% match) meet all criteria for Software Engineering Intern.',
    'success',
    'candidates'
  );
  insertNotif.run(
    institutionId,
    '2 Pending Document Verifications',
    'Student academic records & internship certificates are ready for institutional review.',
    'warning',
    'documents'
  );

  // Initial Chat Welcome Message
  db.prepare(`
    INSERT INTO chat_messages (user_id, session_id, role, content)
    VALUES (?, 'default', 'assistant', ?)
  `).run(
    student1Id,
    `Welcome back, **Aarav**. I have synced your latest Skill Assessment (**84% Industry Readiness**), active applications (**2**), and verified portfolio.\n\nAsk me anything about closing your **Cloud & DevOps** gap, preparing for your **LinearCloud** interview, or ranking internships.`
  );

  ensureStudentSkillsAndProfileSeed();
}

export function ensureStudentSkillsAndProfileSeed(): void {
  const s1 = db.prepare("SELECT id, university FROM users WHERE email = 'student@aic.edu'").get() as
    | { id: number; university: string }
    | undefined;
  if (s1 && !s1.university) {
    db.prepare(
      `UPDATE users SET
        phone = '+91 98765 43210',
        linkedin_url = 'https://linkedin.com/in/aarav-sharma-dev',
        github_url = 'https://github.com/aarav-sharma',
        university = 'National Institute of Technology',
        degree = 'B.Tech',
        current_year = '4th Year',
        semester = '7th Semester',
        career_interests = ?,
        preferred_roles = ?,
        preferred_industries = ?,
        preferred_location = 'Bengaluru / Hybrid',
        career_objective = 'Seeking Full Stack or Cloud Platform engineering opportunities where I can build low-latency developer tools and scalable distributed APIs.'
       WHERE id = ?`
    ).run(
      JSON.stringify(['Full-Stack Engineering', 'Cloud Native Systems', 'Developer Tools']),
      JSON.stringify(['Full Stack Developer', 'Software Developer', 'Cloud Engineer']),
      JSON.stringify(['Cloud SaaS', 'AI Infrastructure', 'FinTech']),
      s1.id
    );
  }

  const skillCount = (db.prepare('SELECT COUNT(*) as cnt FROM student_skills').get() as { cnt: number }).cnt;
  if (skillCount > 0) return;

  const insertSkill = db.prepare(`
    INSERT OR IGNORE INTO student_skills (
      user_id, name, category, proficiency_level, proficiency_score,
      experience_duration, description, verification_status, verification_note, verified_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  if (s1) {
    const certDoc = db
      .prepare("SELECT id FROM documents WHERE user_id = ? AND doc_type = 'certificate' LIMIT 1")
      .get(s1.id) as { id: number } | undefined;

    insertSkill.run(
      s1.id,
      'TypeScript & React',
      'Web Development',
      'Advanced',
      86,
      '2 years',
      'Built production dashboards, reusable component libraries, and strict TypeScript frontends.',
      'Assessment verified',
      'Verified via Technical Skill Assessment (86%)',
      'Career Match AI Assessment'
    );
    insertSkill.run(
      s1.id,
      'Node.js & Express',
      'Web Development',
      'Advanced',
      82,
      '1.5 years',
      'Designed REST APIs, authentication flows, and SQLite/PostgreSQL data layers.',
      'Certificate verified',
      'Verified via LinearCloud System Design Mentorship credential',
      'LinearCloud Systems'
    );
    if (certDoc) {
      db.prepare("UPDATE student_skills SET certificate_doc_id = ? WHERE user_id = ? AND name = 'Node.js & Express'").run(
        certDoc.id,
        s1.id
      );
    }
    insertSkill.run(
      s1.id,
      'Python',
      'Programming Languages',
      'Intermediate',
      68,
      '1 year',
      'Data processing scripts, API tooling, and algorithmic problem solving.',
      'Self-declared',
      '',
      ''
    );
    insertSkill.run(
      s1.id,
      'Data Structures & Algorithms',
      'Data Structures and Algorithms',
      'Advanced',
      80,
      '2.5 years',
      'Graphs, dynamic programming, trees, and complexity optimization.',
      'Assessment verified',
      'Verified via Aptitude & Reasoning Assessment',
      'Career Match AI Assessment'
    );
    insertSkill.run(
      s1.id,
      'SQL & PostgreSQL',
      'Database Management',
      'Intermediate',
      74,
      '1.5 years',
      'Schema normalization, indexing, joins, and query latency tuning.',
      'Self-declared',
      '',
      ''
    );
    insertSkill.run(
      s1.id,
      'Docker & Cloud Deployment',
      'Cloud Computing',
      'Beginner',
      42,
      '4 months',
      'Containerizing web services and configuring basic CI/CD workflows.',
      'Self-declared',
      '',
      ''
    );
    insertSkill.run(
      s1.id,
      'Git & GitHub',
      'Development Tools',
      'Advanced',
      84,
      '2.5 years',
      'Branching workflows, PR code reviews, and release tagging.',
      'Self-declared',
      '',
      ''
    );
    insertSkill.run(
      s1.id,
      'Technical Communication',
      'Soft Skills',
      'Advanced',
      84,
      '2 years',
      'Architecture RFCs, stakeholder demos, and team sprint coordination.',
      'Assessment verified',
      'Verified via Soft Skills Evaluation (84%)',
      'Career Match AI Assessment'
    );
  }

  const s2 = db.prepare("SELECT id FROM users WHERE email = 'priya@aic.edu'").get() as { id: number } | undefined;
  if (s2) {
    insertSkill.run(
      s2.id,
      'Python',
      'Programming Languages',
      'Expert',
      94,
      '3 years',
      'Scientific computing, ML evaluation pipelines, and FastAPI services.',
      'Assessment verified',
      'Verified via AI/ML Assessment (92%)',
      'Career Match AI Assessment'
    );
    insertSkill.run(
      s2.id,
      'RAG & LLM Evaluation',
      'Generative AI and RAG',
      'Advanced',
      88,
      '1 year',
      'Vector retrieval pipelines, chunking strategies, and benchmark harnesses.',
      'Certificate verified',
      'Verified via QuantumLattice Bootcamp credential',
      'QuantumLattice Labs'
    );
  }
}
