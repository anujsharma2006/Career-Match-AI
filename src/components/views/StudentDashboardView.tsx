import { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../lib/api.ts';
import type { ApplicationItem, Assessment, LearningProgram, Opportunity, User } from '../../types.ts';
import { Badge, CircularProgress, SkeletonBlock, StatTile } from '../ui/Primitives.tsx';
import { Safe3DContainer, StaticNeuralFallback } from '../three/WebGLGuard.tsx';

const ReadinessSphereWidget = lazy(() => import('../three/ReadinessSphereWidget.tsx'));

export function StudentDashboardView({
  user,
  onNavigate,
}: {
  user: User;
  onNavigate: (tab: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{
    readinessScore: number;
    skillsVerified: number;
    totalSkills: number;
    skillsRequiringImprovement: number;
    profileCompletion: number;
    activeApplications: number;
    learningProgress: number;
    skillChartData: Array<{
      skill: string;
      fullName: string;
      actualProficiency: number;
      targetProficiency: number;
      verificationStatus: string;
    }>;
    deadlines: Array<{ id: number; title: string; company_name: string; kind: string; deadline: string }>;
  } | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [programs, setPrograms] = useState<LearningProgram[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<typeof stats>('/api/analytics/student'),
      api.get<{ assessment: Assessment | null }>('/api/assessments/latest'),
      api.get<{ opportunities: Opportunity[] }>('/api/opportunities'),
      api.get<{ applications: ApplicationItem[] }>('/api/applications'),
      api.get<{ programs: LearningProgram[] }>('/api/programs'),
    ])
      .then(([s, a, o, app, p]) => {
        setStats(s);
        setAssessment(a.assessment);
        setOpportunities(o.opportunities.sort((x, y) => y.matchScore - x.matchScore).slice(0, 3));
        setApplications(app.applications.slice(0, 4));
        setPrograms(p.programs.slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <SkeletonBlock className="lg:col-span-5 h-72" />
          <SkeletonBlock className="lg:col-span-7 h-72" />
        </div>
      </div>
    );
  }

  const skillChartData = stats?.skillChartData ?? [];
  const readiness = stats?.readinessScore ?? assessment?.overallReadiness ?? 0;

  const roadmapSteps = [
    {
      title: 'Complete Skill & Aptitude Assessment',
      done: Boolean(assessment),
      meta: assessment ? `${assessment.overallReadiness}% overall readiness` : 'Pending baseline',
    },
    {
      title: 'Verify Digital Portfolio & Resume',
      done: (stats?.skillsVerified ?? 0) >= 3,
      meta: `${stats?.skillsVerified ?? 0} verified credentials`,
    },
    {
      title: 'Close Top Industry Skill Gap',
      done: (stats?.learningProgress ?? 0) >= 60,
      meta: assessment?.skillGaps[0] ? `Focus: ${assessment.skillGaps[0].skill}` : 'On track',
    },
    {
      title: 'Apply to AI-Matched Internships & Placements',
      done: (stats?.activeApplications ?? 0) >= 1,
      meta: `${stats?.activeApplications ?? 0} active applications`,
    },
  ];

  const statusTone = (status: string) => {
    if (status === 'offered' || status === 'completed') return 'emerald';
    if (status === 'interview') return 'cyan';
    if (status === 'shortlisted') return 'indigo';
    if (status === 'rejected') return 'rose';
    return 'slate';
  };

  return (
    <div className="space-y-8">
      {/* Top Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Good morning, {user.name.split(' ')[0]}
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Here&apos;s your career development overview.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('assessment')}
            className="px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] text-[12.5px] font-medium text-[var(--text-primary)] transition-colors flex items-center gap-2"
          >
            <Target className="w-3.5 h-3.5 text-indigo-400" />
            {assessment ? 'Retake Assessment' : 'Start Assessment'}
          </button>
          <button
            onClick={() => onNavigate('internships')}
            className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-medium text-white flex items-center gap-2 transition-opacity hover:opacity-95"
            style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)' }}
          >
            Explore Opportunities
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Key Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Industry Readiness Score"
          value={`${readiness}%`}
          hint={readiness >= 75 ? 'Placement-ready tier' : 'Building core skills'}
          icon={Target}
          accent="indigo"
        />
        <StatTile
          label="Skills Verified"
          value={stats?.skillsVerified ?? 0}
          hint="Assessment or certificate verified"
          icon={ShieldCheck}
          accent="emerald"
        />
        <StatTile
          label="Active Applications"
          value={stats?.activeApplications ?? 0}
          hint="Internships & placements"
          icon={Briefcase}
          accent="cyan"
        />
        <StatTile
          label="Learning Progress"
          value={`${stats?.learningProgress ?? 0}%`}
          hint="Across enrolled programs"
          icon={BookOpen}
          accent="violet"
        />
      </div>

      {/* Real-Time Skill & Profile Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={() => onNavigate('skills')}
          className="text-left rounded-[12px] border border-[var(--border-subtle)] bg-[#111827] px-4 py-3 hover:border-[#6366F1]/45 transition-colors"
        >
          <div className="text-[11.5px] text-[#94A3B8]">Total Skills</div>
          <div className="text-xl font-semibold tabular-nums text-[#F8FAFC] mt-0.5">{stats?.totalSkills ?? 0}</div>
        </button>
        <button
          onClick={() => onNavigate('skills')}
          className="text-left rounded-[12px] border border-[var(--border-subtle)] bg-[#111827] px-4 py-3 hover:border-emerald-500/45 transition-colors"
        >
          <div className="text-[11.5px] text-[#94A3B8]">Verified Skills</div>
          <div className="text-xl font-semibold tabular-nums text-emerald-400 mt-0.5">{stats?.skillsVerified ?? 0}</div>
        </button>
        <button
          onClick={() => onNavigate('skill-gap')}
          className="text-left rounded-[12px] border border-[var(--border-subtle)] bg-[#111827] px-4 py-3 hover:border-amber-500/45 transition-colors"
        >
          <div className="text-[11.5px] text-[#94A3B8]">Skills Requiring Improvement</div>
          <div className="text-xl font-semibold tabular-nums text-amber-400 mt-0.5">
            {stats?.skillsRequiringImprovement ?? 0}
          </div>
        </button>
        <button
          onClick={() => onNavigate('profile')}
          className="text-left rounded-[12px] border border-[var(--border-subtle)] bg-[#111827] px-4 py-3 hover:border-[#3B82F6]/45 transition-colors"
        >
          <div className="text-[11.5px] text-[#94A3B8]">Profile Completion</div>
          <div className="text-xl font-semibold tabular-nums text-[#60A5FA] mt-0.5">
            {stats?.profileCompletion ?? user.profile_completion}%
          </div>
        </button>
      </div>

      {/* Readiness Hero + Skill Proficiency Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Industry Readiness Score Panel */}
        <div className="lg:col-span-5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Industry Readiness Score
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                Composite technical, soft skill & aptitude index
              </p>
            </div>
            <Badge tone="indigo">Live Profile</Badge>
          </div>

          <div className="my-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative flex items-center gap-3 shrink-0">
              <CircularProgress value={readiness} size={124} strokeWidth={9} label="Ready" />
              <div className="w-24 h-24 hidden sm:block">
                <Safe3DContainer fallback={<StaticNeuralFallback label="3D" />}>
                  <Suspense fallback={<div className="w-full h-full rounded-full bg-blue-500/10 animate-pulse" />}>
                    <ReadinessSphereWidget readiness={readiness} />
                  </Suspense>
                </Safe3DContainer>
              </div>
            </div>
            <div className="flex-1 space-y-3 w-full">
              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span className="text-[var(--text-secondary)]">Best Role Fit</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {assessment?.recommendedRoles[0]?.compatibility ?? 0}%
                  </span>
                </div>
                <div className="text-[13px] font-medium text-indigo-400">
                  {assessment?.recommendedRoles[0]?.role ?? 'Complete assessment'}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Aptitude</div>
                  <div className="text-[14px] font-semibold tabular-nums text-[var(--text-primary)]">
                    {assessment ? `${assessment.aptitudeScore}/${assessment.aptitudeTotal}` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Top Gap</div>
                  <div className="text-[13px] font-medium text-amber-400 truncate">
                    {assessment?.skillGaps[0]?.skill ?? 'None'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-[12.5px]">
            <span className="text-[var(--text-secondary)]">
              {assessment?.strengths.length ?? 0} strengths above industry benchmark
            </span>
            <button
              onClick={() => onNavigate('recommendations')}
              className="text-indigo-400 hover:text-indigo-300 font-medium inline-flex items-center gap-1"
            >
              View AI Mapping <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Skill Proficiency Chart */}
        <div className="lg:col-span-7 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Skill Proficiency vs Industry Benchmark
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                Technical readiness across high-demand engineering competencies
              </p>
            </div>
            <button
              onClick={() => onNavigate('skills')}
              className="text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Manage My Skills →
            </button>
          </div>
          <div className="h-[230px] w-full">
            {skillChartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-[var(--border-subtle)] rounded-[12px] p-4">
                <p className="text-[13px] text-[var(--text-secondary)]">No skills added yet.</p>
                <button
                  onClick={() => onNavigate('skills')}
                  className="mt-2 text-[12.5px] text-[#60A5FA] hover:underline font-medium"
                >
                  Add skills in My Skills →
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillChartData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="skill"
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
                    contentStyle={{
                      backgroundColor: 'var(--tooltip-bg)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 10,
                      fontSize: 12,
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="actualProficiency" name="Actual Proficiency" fill="#6366F1" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="targetProficiency" name="Target Proficiency" fill="#22D3EE" fillOpacity={0.35} radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recommended Opportunities + Recent Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recommended Opportunities */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Recommended Opportunities
              </h2>
            </div>
            <button
              onClick={() => onNavigate('internships')}
              className="text-[12.5px] text-indigo-400 hover:underline font-medium"
            >
              Discover all
            </button>
          </div>

          <div className="space-y-3">
            {opportunities.map((opp) => (
              <div
                key={opp.id}
                className="glass-card-3d rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                      {opp.title}
                    </span>
                    <Badge tone={opp.kind === 'placement' ? 'violet' : 'cyan'} className="capitalize">
                      {opp.kind}
                    </Badge>
                  </div>
                  <div className="text-[12.5px] text-[var(--text-secondary)]">
                    {opp.company_name} · {opp.location} ({opp.work_mode}) · {opp.compensation}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {opp.required_skills.slice(0, 3).map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded-[6px] text-[11px] bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-[16px] font-semibold tabular-nums text-emerald-400">
                      {opp.matchScore}% match
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">Due {opp.deadline}</div>
                  </div>
                  <button
                    onClick={() => onNavigate(opp.kind === 'placement' ? 'placements' : 'internships')}
                    className="px-3 py-1.5 rounded-[8px] bg-[var(--bg-secondary)] hover:bg-indigo-500/15 border border-[var(--border-subtle)] hover:border-indigo-500/40 text-[12px] font-medium text-[var(--text-primary)] transition-colors"
                  >
                    {opp.applicationStatus ? 'Applied' : 'View Role'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Applications */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Recent Applications</h2>
            <button
              onClick={() => onNavigate('internships')}
              className="text-[12.5px] text-indigo-400 hover:underline font-medium"
            >
              Track pipeline
            </button>
          </div>
          <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
            {applications.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[var(--text-muted)]">
                No active applications yet. Explore matched internships to apply.
              </div>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">
                      {app.opportunity_title}
                    </div>
                    <div className="text-[12px] text-[var(--text-muted)] truncate">
                      {app.company_name} · {app.match_score}% match
                    </div>
                  </div>
                  <Badge tone={statusTone(app.status)} className="capitalize">
                    {app.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Roadmap + Deadlines + Learning Programs (subtle hierarchy without clutter) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 border-t border-[var(--border-subtle)]">
        {/* Career Development Roadmap */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-indigo-400" />
            <h2 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
              Career Development Roadmap
            </h2>
          </div>
          <div className="space-y-2.5">
            {roadmapSteps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)]"
              >
                <CheckCircle2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    step.done ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[var(--text-primary)]">{step.title}</div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">{step.meta}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-amber-400" />
            <h2 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
              Upcoming Deadlines
            </h2>
          </div>
          <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
            {(stats?.deadlines ?? []).map((d) => (
              <div key={d.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{d.title}</div>
                  <div className="text-[11.5px] text-[var(--text-muted)] truncate">{d.company_name}</div>
                </div>
                <span className="text-[11.5px] font-medium tabular-nums text-amber-400 shrink-0">
                  {d.deadline}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Learning Programs */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-violet-400" />
              <h2 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                Recommended Programs
              </h2>
            </div>
            <button
              onClick={() => onNavigate('programs')}
              className="text-[12px] text-indigo-400 hover:underline"
            >
              Browse
            </button>
          </div>
          <div className="space-y-2.5">
            {programs.map((prog) => (
              <div
                key={prog.id}
                onClick={() => onNavigate('programs')}
                className="cursor-pointer p-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                    {prog.title}
                  </span>
                  <Badge tone="violet" className="capitalize">
                    {prog.type}
                  </Badge>
                </div>
                <div className="text-[11.5px] text-[var(--text-muted)] mt-1">
                  {prog.provider_name} · {prog.duration} · {prog.mode}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
