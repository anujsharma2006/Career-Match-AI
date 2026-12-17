import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { api } from '../../lib/api.ts';
import type { AptitudeQuestion, Assessment, SkillCatalogItem } from '../../types.ts';
import { Badge, CircularProgress, SkeletonBlock } from '../ui/Primitives.tsx';

const CAREER_DOMAINS = [
  'Full-Stack Software Engineer',
  'Applied AI / ML Engineer',
  'Cloud & Platform Engineer',
  'Data & Analytics Engineer',
  'Security & Product Systems Analyst',
];

const PROFICIENCY_LEVELS = [
  { label: 'Foundational', value: 45, desc: 'Basic familiarity' },
  { label: 'Working', value: 65, desc: 'Coursework & labs' },
  { label: 'Proficient', value: 82, desc: 'Production projects' },
  { label: 'Advanced', value: 94, desc: 'Deep architecture mastery' },
];

export function SkillAssessmentView({
  onToast,
  onNavigate,
}: {
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [skills, setSkills] = useState<SkillCatalogItem[]>([]);
  const [questions, setQuestions] = useState<AptitudeQuestion[]>([]);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [mode, setMode] = useState<'results' | 'taking'>('results');

  // Interactive assessment state
  const [step, setStep] = useState(0); // 0: Tech, 1: Soft, 2: Aptitude Quiz, 3: Interests
  const [quizIndex, setQuizIndex] = useState(0);
  const [techScores, setTechScores] = useState<Record<string, number>>({});
  const [softScores, setSoftScores] = useState<Record<string, number>>({});
  const [aptAnswers, setAptAnswers] = useState<Record<string, number>>({});
  const [interests, setInterests] = useState<string[]>(['Full-Stack Software Engineer']);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<{ skills: SkillCatalogItem[]; aptitudeQuestions: AptitudeQuestion[] }>('/api/skills/catalog'),
      api.get<{ assessment: Assessment | null }>('/api/assessments/latest'),
    ])
      .then(([cat, latest]) => {
        setSkills(cat.skills);
        setQuestions(cat.aptitudeQuestions);
        setAssessment(latest.assessment);

        const initialTech: Record<string, number> = {};
        const initialSoft: Record<string, number> = {};
        for (const s of cat.skills) {
          if (s.category === 'technical') {
            initialTech[s.name] = latest.assessment?.technicalScores[s.name] ?? 65;
          } else {
            initialSoft[s.name] = latest.assessment?.softScores[s.name] ?? 75;
          }
        }
        setTechScores(initialTech);
        setSoftScores(initialSoft);
        if (latest.assessment?.careerInterests.length) {
          setInterests(latest.assessment.careerInterests);
        }
        if (!latest.assessment) {
          setMode('taking');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (mode !== 'taking') return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [mode]);

  const startNewAssessment = () => {
    setStep(0);
    setQuizIndex(0);
    setElapsedSec(0);
    setAptAnswers({});
    setMode('taking');
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await api.post<{ assessment: Assessment }>('/api/assessments', {
        technicalScores: techScores,
        softScores,
        aptitudeAnswers: aptAnswers,
        careerInterests: interests,
        durationSeconds: elapsedSec,
      });
      setAssessment(res.assessment);
      setMode('results');
      onToast('Skill assessment evaluated and career profile updated!', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to submit assessment', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-20" />
        <SkeletonBlock className="h-80" />
      </div>
    );
  }

  const techSkills = skills.filter((s) => s.category === 'technical');
  const softSkills = skills.filter((s) => s.category === 'soft');

  // RESULTS SCREEN
  if (mode === 'results' && assessment) {
    const radarData = techSkills.map((sk) => ({
      skill: sk.name.split(' ')[0],
      score: assessment.technicalScores[sk.name] ?? 50,
      benchmark: sk.benchmark_score,
    }));

    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Skill Assessment & Profile
            </h1>
            <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
              Evaluated technical competencies, soft skills, and industry readiness benchmarks.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={startNewAssessment}
              className="px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] text-[12.5px] font-medium flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
              Retake Assessment
            </button>
            <button
              onClick={() => onNavigate('recommendations')}
              className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-medium text-white flex items-center gap-2"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              Career Mapping
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Top Score + Radar Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 flex flex-col items-center text-center justify-center">
            <CircularProgress value={assessment.overallReadiness} size={156} strokeWidth={11} label="Readiness" />
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)] mt-5">
              {assessment.overallReadiness >= 80
                ? 'Industry Ready — Strong Match Tier'
                : assessment.overallReadiness >= 65
                  ? 'Competitive — Targeted Upskilling Recommended'
                  : 'Foundational — Focus on Core Skill Gaps'}
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)] mt-1 max-w-xs">
              Aptitude Reasoning Score: <strong className="text-[var(--text-primary)]">{assessment.aptitudeScore}/{assessment.aptitudeTotal}</strong> · Completed in {formatTimer(assessment.durationSeconds || 540)}
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {assessment.careerInterests.map((ci) => (
                <Badge key={ci} tone="indigo">
                  {ci}
                </Badge>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  Skill Proficiency Radar
                </h2>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Indigo: Your score · Cyan: Industry hiring benchmark
                </p>
              </div>
            </div>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="var(--chart-grid)" />
                  <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--tooltip-bg)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Radar name="Your Score" dataKey="score" stroke="#6366F1" fill="#6366F1" fillOpacity={0.28} />
                  <Radar name="Benchmark" dataKey="benchmark" stroke="#22D3EE" fill="#22D3EE" fillOpacity={0.1} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Strengths & Skill Gaps */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Verified Strengths</h3>
              </div>
              <Badge tone="emerald">{assessment.strengths.length} above benchmark</Badge>
            </div>
            <div className="space-y-3">
              {assessment.strengths.map((st) => (
                <div key={st.skill} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[var(--text-primary)]">{st.skill}</span>
                    <span className="tabular-nums text-emerald-400 font-semibold">
                      {st.score}% <span className="text-[11px] text-[var(--text-muted)] font-normal">/ {st.benchmark}% req</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${st.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Skill-Gap Analysis</h3>
              </div>
              <Badge tone="amber">{assessment.skillGaps.length} gaps detected</Badge>
            </div>
            {assessment.skillGaps.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                All evaluated skills meet or exceed current industry benchmarks.
              </p>
            ) : (
              <div className="space-y-3.5">
                {assessment.skillGaps.map((gap) => (
                  <div key={gap.skill} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[var(--text-primary)]">{gap.skill}</span>
                        <Badge tone={gap.priority === 'High' ? 'rose' : 'amber'}>{gap.priority} Priority</Badge>
                      </div>
                      <span className="tabular-nums text-[var(--text-secondary)]">
                        {gap.score}% → <strong className="text-[var(--text-primary)]">{gap.benchmark}%</strong>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden relative">
                      <div className="h-full rounded-full bg-amber-500" style={{ width: `${gap.score}%` }} />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-cyan-400"
                        style={{ left: `${gap.benchmark}%` }}
                        title={`Benchmark: ${gap.benchmark}%`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Improvement Recommendations */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
              AI-Generated Improvement Recommendations
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assessment.aiRecommendations.map((rec, i) => (
              <div
                key={i}
                className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{rec.title}</span>
                  <Badge tone="indigo">{rec.impact}</Badge>
                </div>
                <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">{rec.action}</p>
                <div className="text-[11px] text-[var(--text-muted)]">Estimated timeline: {rec.timeframe}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // IMMERSIVE ASSESSMENT TAKING SCREEN
  const steps = ['Technical Skills', 'Soft Skills', 'Aptitude Reasoning', 'Career Interests'];
  const overallProgress = Math.round(((step + 1) / steps.length) * 100);
  const currentQuestion = questions[quizIndex];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Assessment Header Bar */}
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-[10px] bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </span>
            <div>
              <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Industry Skill & Aptitude Assessment
              </h1>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Step {step + 1} of {steps.length} · {steps[step]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[12.5px] font-medium tabular-nums">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              {formatTimer(elapsedSec)}
            </div>
            {assessment && (
              <button
                onClick={() => setMode('results')}
                className="text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                View Last Results
              </button>
            )}
          </div>
        </div>

        {/* Step Navigation & Progress Bar */}
        <div className="space-y-2">
          <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #6366F1 0%, #8B5CF6 100%)' }}
              animate={{ width: `${overallProgress}%` }}
              transition={{ duration: 0.25 }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {steps.map((label, idx) => (
              <button
                key={label}
                onClick={() => setStep(idx)}
                className={`px-3 py-1.5 rounded-[8px] text-[12px] font-medium text-left transition-colors ${
                  step === idx
                    ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/35'
                    : idx < step
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-transparent'
                }`}
              >
                {idx + 1}. {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step === 2 ? `quiz-${quizIndex}` : `step-${step}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
          className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-5"
        >
          {step === 0 && (
            <>
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Technical Competency Self-Evaluation
                </h2>
                <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                  Select your current proficiency level for each industry-demanded technical domain.
                </p>
              </div>
              <div className="space-y-4">
                {techSkills.map((sk) => (
                  <div
                    key={sk.id}
                    className="p-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[14px] font-semibold text-[var(--text-primary)]">{sk.name}</div>
                        <div className="text-[12px] text-[var(--text-secondary)]">{sk.description}</div>
                      </div>
                      <Badge tone="cyan">Demand {sk.industry_demand}%</Badge>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PROFICIENCY_LEVELS.map((lvl) => {
                        const selected = (techScores[sk.name] ?? 65) === lvl.value;
                        return (
                          <button
                            key={lvl.label}
                            type="button"
                            onClick={() => setTechScores((prev) => ({ ...prev, [sk.name]: lvl.value }))}
                            className={`p-2.5 rounded-[10px] border text-left transition-all ${
                              selected
                                ? 'border-indigo-500 bg-indigo-500/15 text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="text-[12.5px] font-semibold">{lvl.label}</div>
                            <div className="text-[11px] text-[var(--text-muted)]">{lvl.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Soft Skills & Collaboration Readiness
                </h2>
                <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                  Rate your confidence across engineering communication, ownership, and teamwork.
                </p>
              </div>
              <div className="space-y-4">
                {softSkills.map((sk) => {
                  const val = softScores[sk.name] ?? 75;
                  return (
                    <div
                      key={sk.id}
                      className="p-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[14px] font-semibold text-[var(--text-primary)]">{sk.name}</div>
                          <div className="text-[12px] text-[var(--text-secondary)]">{sk.description}</div>
                        </div>
                        <span className="text-[15px] font-semibold tabular-nums text-indigo-400">{val}%</span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={98}
                        value={val}
                        onChange={(e) => setSoftScores((prev) => ({ ...prev, [sk.name]: Number(e.target.value) }))}
                        className="w-full accent-indigo-500"
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && currentQuestion && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <Badge tone="violet">{currentQuestion.category}</Badge>
                <div className="flex items-center gap-1.5">
                  {questions.map((q, idx) => (
                    <button
                      key={q.id}
                      onClick={() => setQuizIndex(idx)}
                      className={`w-7 h-7 rounded-[8px] text-[12px] font-semibold transition-colors ${
                        idx === quizIndex
                          ? 'bg-indigo-500 text-white'
                          : aptAnswers[q.id] !== undefined
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <h3 className="text-[16px] font-medium text-[var(--text-primary)] leading-relaxed">
                {currentQuestion.question}
              </h3>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const chosen = aptAnswers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAptAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))}
                      className={`w-full text-left p-4 rounded-[12px] border transition-all flex items-center gap-3 ${
                        chosen
                          ? 'border-indigo-500 bg-indigo-500/12 text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                          chosen
                            ? 'border-indigo-400 bg-indigo-500 text-white'
                            : 'border-[var(--border-strong)] text-[var(--text-muted)]'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-[13.5px]">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  disabled={quizIndex === 0}
                  onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
                  className="px-3 py-1.5 rounded-[8px] border border-[var(--border-subtle)] text-[12.5px] disabled:opacity-40"
                >
                  Previous Question
                </button>
                {quizIndex < questions.length - 1 ? (
                  <button
                    onClick={() => setQuizIndex((i) => i + 1)}
                    className="px-3.5 py-1.5 rounded-[8px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 text-[12.5px] font-medium"
                  >
                    Next Question
                  </button>
                ) : (
                  <span className="text-[12px] text-emerald-400">
                    {Object.keys(aptAnswers).length}/{questions.length} answered
                  </span>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Target Career Roles & Domains
                </h2>
                <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                  Select one or more roles you want our recommendation engine to prioritize.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CAREER_DOMAINS.map((domain) => {
                  const active = interests.includes(domain);
                  return (
                    <button
                      key={domain}
                      type="button"
                      onClick={() =>
                        setInterests((prev) =>
                          prev.includes(domain) ? prev.filter((x) => x !== domain) : [...prev, domain]
                        )
                      }
                      className={`p-4 rounded-[12px] border text-left transition-all flex items-center justify-between ${
                        active
                          ? 'border-indigo-500 bg-indigo-500/12 text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className="text-[13.5px] font-medium">{domain}</span>
                      {active && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Bottom Step Navigation */}
      <div className="flex items-center justify-between">
        <button
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[13px] font-medium disabled:opacity-40 flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {step < steps.length - 1 ? (
          <button
            onClick={() => setStep((s) => s + 1)}
            className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white flex items-center gap-2"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            Continue
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            disabled={submitting}
            onClick={handleSubmit}
            className="px-5 py-2.5 rounded-[10px] text-[13px] font-semibold text-white flex items-center gap-2 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            <Sparkles className="w-4 h-4" />
            {submitting ? 'Evaluating Profile...' : 'Generate Skill Profile & Recommendations'}
          </button>
        )}
      </div>
    </div>
  );
}
