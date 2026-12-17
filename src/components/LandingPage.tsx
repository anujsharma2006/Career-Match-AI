import React, { Suspense, lazy, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  GraduationCap,
  Landmark,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Badge, BrandLogo } from './ui/Primitives.tsx';
import { Safe3DContainer, StaticNeuralFallback, useWebGLAndMotion } from './three/WebGLGuard.tsx';

const NeuralSphereScene = lazy(() => import('./three/NeuralSphereScene.tsx'));

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Assess Technical & Soft Readiness',
    desc: 'Complete a structured skill & reasoning evaluation benchmarked directly against live industry requirements.',
    icon: Target,
  },
  {
    step: '02',
    title: 'Map Career Paths & Close Gaps',
    desc: 'Our AI engine scores role compatibility, surfaces missing skills, and pairs you with certified company training.',
    icon: Sparkles,
  },
  {
    step: '03',
    title: 'Match, Apply & Verify Outcomes',
    desc: 'Apply to high-fit internships and placements with a verified digital portfolio tracked from screen to offer.',
    icon: Briefcase,
  },
];

const STATS = [
  { value: '94%', label: 'Average Skill-to-Role Match Precision' },
  { value: '3.2x', label: 'Faster Shortlisting for Verified Profiles' },
  { value: '120+', label: 'Industry Learning & Certification Tracks' },
  { value: '4 Portals', label: 'Students, Faculty, Industry & Institutions' },
];

export function LandingPage({
  onGetStarted,
  onSignIn,
  onDemoRole,
  theme,
  onToggleTheme,
}: {
  onGetStarted: () => void;
  onSignIn: () => void;
  onDemoRole: (role: 'student' | 'academician' | 'industry' | 'institution') => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}) {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const { isMobile } = useWebGLAndMotion();
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 48]);

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] overflow-x-hidden">
      {/* Subtle Ambient Aura */}
      <div
        className="pointer-events-none fixed -top-48 left-1/2 -translate-x-1/2 w-[960px] h-[420px] rounded-full opacity-25 blur-3xl z-0"
        style={{
          background:
            'radial-gradient(circle, rgba(59,130,246,0.45) 0%, rgba(139,92,246,0.22) 50%, transparent 75%)',
        }}
      />

      {/* Sticky Glass Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo subtitle="Your Skills. Your Future." />

          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[var(--text-secondary)]">
            <a href="#how-it-works" className="hover:text-[var(--text-primary)] transition-colors">
              How It Works
            </a>
            <a href="#assessment" className="hover:text-[var(--text-primary)] transition-colors">
              Skill Assessment
            </a>
            <a href="#opportunities" className="hover:text-[var(--text-primary)] transition-colors">
              Opportunities
            </a>
            <a href="#collaboration" className="hover:text-[var(--text-primary)] transition-colors">
              Collaboration
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={onSignIn}
              className="px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] text-[13px] font-medium text-[var(--text-primary)] transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={onGetStarted}
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center gap-1.5 shadow-lg shadow-blue-500/20"
              style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)' }}
            >
              Get Started
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section ref={heroRef} className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 text-[#60A5FA] text-[12px] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Your Skills. Your Future. Your Career.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.08] text-[var(--text-primary)]">
              Your Career.{' '}
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: 'linear-gradient(135deg, #60A5FA 0%, #8B5CF6 55%, #22D3EE 100%)' }}
              >
                Reimagined with AI.
              </span>
            </h1>

            <p className="text-[16px] text-[var(--text-secondary)] max-w-xl leading-relaxed">
              Bridge the gap between your skills and industry opportunities with intelligent career recommendations,
              personalized learning, and AI-powered placement matching.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                onClick={onGetStarted}
                className="px-6 py-3 rounded-[12px] text-[14px] font-semibold text-white inline-flex items-center gap-2 transition-transform hover:-translate-y-0.5 shadow-xl shadow-blue-500/25"
                style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)' }}
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDemoRole('student')}
                className="px-6 py-3 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-card)]/80 hover:bg-[var(--bg-elevated)] text-[14px] font-medium text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors"
              >
                Explore Opportunities
              </button>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Verified Digital Portfolios
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#60A5FA]" />
                Real-Time Skill Gap Mapping
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-violet-400" />
                4 Role-Specific Portals
              </span>
            </div>
          </motion.div>

          {/* 3D Hero Neural Network Sphere */}
          <motion.div style={{ y: heroY }} className="lg:col-span-6 relative h-[360px] sm:h-[460px]">
            <div
              className="absolute inset-6 rounded-full blur-3xl opacity-30 pointer-events-none"
              style={{ background: 'radial-gradient(circle, #3B82F6 0%, #8B5CF6 55%, transparent 75%)' }}
            />

            <Safe3DContainer fallback={<StaticNeuralFallback label="Career Match AI" />}>
              <Suspense fallback={<StaticNeuralFallback label="Loading 3D Engine" />}>
                <NeuralSphereScene compact={isMobile} interactive={!isMobile} />
              </Suspense>
            </Safe3DContainer>

            {/* Floating Glass Cards around 3D visual (pointer-events-none so 3D remains interactive) */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none hidden sm:flex items-center gap-2.5 absolute top-6 left-2 px-3.5 py-2.5 rounded-[12px] glass-panel"
            >
              <span className="w-8 h-8 rounded-[8px] bg-blue-500/15 text-[#60A5FA] flex items-center justify-center">
                <Target className="w-4 h-4" />
              </span>
              <div>
                <div className="text-[12px] font-semibold text-[var(--text-primary)]">Skill Readiness</div>
                <div className="text-[11px] text-cyan-400 font-medium tabular-nums">88% Industry Tier</div>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="pointer-events-none hidden sm:flex items-center gap-2.5 absolute bottom-8 right-2 px-3.5 py-2.5 rounded-[12px] glass-panel"
            >
              <span className="w-8 h-8 rounded-[8px] bg-violet-500/15 text-violet-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <div className="text-[12px] font-semibold text-[var(--text-primary)]">AI Career Match</div>
                <div className="text-[11px] text-emerald-400 font-medium tabular-nums">94% Role Compatibility</div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 1: HOW CAREER MATCH AI WORKS */}
      <section id="how-it-works" className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <Badge tone="indigo">01 · Platform Architecture</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              How Career Match AI Works
            </h2>
            <p className="text-[15px] text-[var(--text-secondary)]">
              One continuous intelligence loop turning raw academic effort into verified industry employability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35 }}
                  className="glass-card-3d rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-10 h-10 rounded-[12px] bg-blue-500/12 text-[#60A5FA] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[12px] font-semibold tabular-nums text-[var(--text-muted)]">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-[17px] font-semibold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 2 & 3: AI SKILL ASSESSMENT + SMART CAREER MATCHING */}
      <section id="assessment" className="relative z-10 py-20 max-w-7xl mx-auto px-5 sm:px-8 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-6 space-y-4"
          >
            <Badge tone="cyan">02 · AI-Powered Skill Assessment</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Quantify technical depth, soft skills, and reasoning in minutes.
            </h2>
            <p className="text-[14.5px] text-[var(--text-secondary)] leading-relaxed">
              Evaluate coding, cloud, AI/ML, SQL, and workplace communication alongside timed aptitude scenarios.
              Visualize strengths and benchmark gaps instantly on an interactive skill radar.
            </p>
            <ul className="space-y-2.5 text-[13.5px] text-[var(--text-secondary)] pt-2">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#60A5FA]" />
                Real-time industry demand benchmark overlay
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#60A5FA]" />
                Prioritized skill-gap severity scoring (High / Medium / Low)
              </li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-6 glass-panel rounded-[16px] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Live Readiness Snapshot</span>
              <Badge tone="emerald">84% Overall Ready</Badge>
            </div>
            {[
              { skill: 'TypeScript & React', score: 86, bench: 75 },
              { skill: 'Node.js & APIs', score: 82, bench: 74 },
              { skill: 'Cloud & DevOps', score: 58, bench: 72 },
            ].map((row) => (
              <div key={row.skill} className="space-y-1.5">
                <div className="flex justify-between text-[12.5px]">
                  <span className="font-medium text-[var(--text-primary)]">{row.skill}</span>
                  <span className="tabular-nums text-[var(--text-secondary)]">
                    {row.score}% <span className="text-[var(--text-muted)]">/ {row.bench}% benchmark</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-main)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${row.score}%`,
                      background:
                        row.score >= row.bench
                          ? 'linear-gradient(90deg, #3B82F6, #22D3EE)'
                          : 'linear-gradient(90deg, #F59E0B, #8B5CF6)',
                    }}
                  />
                </div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* SECTION 3: SMART CAREER MATCHING */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-6 order-2 lg:order-1 glass-panel rounded-[16px] p-6 space-y-3"
          >
            {[
              { role: 'Full-Stack Software Engineer', match: '92%', salary: '₹10–18 LPA', growth: '+28% YoY' },
              { role: 'Applied AI / ML Engineer', match: '84%', salary: '₹12–22 LPA', growth: '+42% YoY' },
              { role: 'Cloud & Platform Engineer', match: '79%', salary: '₹11–19 LPA', growth: '+31% YoY' },
            ].map((r) => (
              <div
                key={r.role}
                className="p-3.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-main)]/70 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[14px] font-semibold text-[var(--text-primary)]">{r.role}</div>
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {r.salary} · {r.growth}
                  </div>
                </div>
                <span className="text-[16px] font-bold tabular-nums text-[#60A5FA]">{r.match}</span>
              </div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-6 order-1 lg:order-2 space-y-4"
          >
            <Badge tone="violet">03 · Smart Career Matching</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Transparent compatibility scores for every role and career track.
            </h2>
            <p className="text-[14.5px] text-[var(--text-secondary)] leading-relaxed">
              Discover exact skill-match breakdowns, missing competencies, and personalized action roadmaps so you
              always know what to learn next before applying.
            </p>
          </motion.div>
        </div>
      </section>

      {/* SECTION 4 & 5: INTERNSHIPS/PLACEMENTS + PERSONALIZED LEARNING */}
      <section id="opportunities" className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass-card-3d rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-7 space-y-4">
            <Badge tone="cyan">04 · Internships & Placements</Badge>
            <h3 className="text-2xl font-bold text-[var(--text-primary)]">
              Single-Pipeline Opportunity Discovery & Tracking
            </h3>
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              Search internships, live industry projects, apprenticeships, and graduate placement drives ranked by
              compatibility. Apply with one click and follow every stage from shortlist to verified completion.
            </p>
            <button
              onClick={() => onDemoRole('student')}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#60A5FA] hover:underline"
            >
              Browse live listings <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="glass-card-3d rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-7 space-y-4">
            <Badge tone="violet">05 · Personalized Learning</Badge>
            <h3 className="text-2xl font-bold text-[var(--text-primary)]">
              Industry Certifications & Verified Digital Portfolios
            </h3>
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              Enroll in company-authored workshops, mentorships, and certification cohorts tailored to your skill gaps.
              Completed credentials automatically stamp your public Digital Portfolio.
            </p>
            <button
              onClick={() => onDemoRole('student')}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-violet-400 hover:underline"
            >
              Explore learning catalog <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 6: INDUSTRY COLLABORATION (4 PORTALS) */}
      <section id="collaboration" className="relative z-10 py-20 max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <Badge tone="indigo">06 · Ecosystem Collaboration</Badge>
          <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Built for Every Stakeholder in Career Development
          </h2>
          <p className="text-[14.5px] text-[var(--text-secondary)]">
            Switch instantly between role-specific workspaces with live data, analytics, and shared workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              role: 'student' as const,
              title: 'Students',
              desc: 'Skill assessment, AI career mapping, internships, placements, portfolio & AI assistant.',
              icon: GraduationCap,
            },
            {
              role: 'academician' as const,
              title: 'Academicians',
              desc: 'Faculty internships, industrial training, FDPs, consultancy & collaborative R&D grants.',
              icon: BookOpen,
            },
            {
              role: 'industry' as const,
              title: 'Industry Partners',
              desc: 'Post roles, shortlist AI-matched candidates, host workshops & track skill demand.',
              icon: Building2,
            },
            {
              role: 'institution' as const,
              title: 'Institutions & TPOs',
              desc: 'Monitor employability trends, branch readiness, document verification & SIS sync.',
              icon: Landmark,
            },
          ].map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.role}
                onClick={() => onDemoRole(p.role)}
                className="text-left glass-card-3d rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3 hover:border-blue-500/45"
              >
                <span className="w-10 h-10 rounded-[12px] bg-blue-500/12 text-[#60A5FA] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="text-[16px] font-semibold text-[var(--text-primary)]">{p.title}</div>
                <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{p.desc}</p>
                <div className="text-[12px] font-semibold text-[#60A5FA] inline-flex items-center gap-1 pt-1">
                  Launch {p.title} Demo <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 7: STUDENT SUCCESS & STATISTICS */}
      <section className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-8">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <span className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                07 · Platform Impact & Telemetry
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {STATS.map((st) => (
              <div key={st.label} className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
                <div className="text-3xl font-bold tracking-tight tabular-nums text-[#60A5FA]">{st.value}</div>
                <div className="text-[13px] text-[var(--text-secondary)] mt-1">{st.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: FINAL CTA */}
      <section className="relative z-10 py-20 max-w-5xl mx-auto px-5 sm:px-8 text-center space-y-6">
        <div className="glass-panel rounded-[20px] p-8 sm:p-12 space-y-5 border border-blue-500/25">
          <Badge tone="indigo">08 · Ready to Begin</Badge>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            Discover Your Potential. Build Your Future.
          </h2>
          <p className="text-[15px] text-[var(--text-secondary)] max-w-xl mx-auto">
            Start with a baseline skill assessment, unlock AI-matched internships, or launch an institutional placement portal.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={onGetStarted}
              className="px-6 py-3 rounded-[12px] text-[14px] font-semibold text-white inline-flex items-center gap-2"
              style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)' }}
            >
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onSignIn}
              className="px-6 py-3 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-card)] text-[14px] font-medium"
            >
              Sign In to Workspace
            </button>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] py-6 px-5 sm:px-8 max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[var(--text-muted)]">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#60A5FA]" />
          <span>Career Match AI · Your Skills. Your Future. Your Career.</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-emerald-400" /> Verified Portfolios
          </span>
          <span className="inline-flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-violet-400" /> AI Career Intelligence
          </span>
        </div>
      </footer>
    </div>
  );
}
