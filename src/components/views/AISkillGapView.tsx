import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  GitCompareArrows,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../lib/api.ts';
import type { SkillGapReport } from '../../types.ts';
import { Badge, CircularProgress, MarkdownRenderer, SkeletonBlock } from '../ui/Primitives.tsx';

interface RoleOption {
  role: string;
  summary: string;
  avgSalary: string;
  demandTrend: string;
  requiredCount: number;
}

export function AISkillGapView({
  onToast,
  onNavigate,
}: {
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [selectedRole, setSelectedRole] = useState('Full Stack Developer');
  const [report, setReport] = useState<SkillGapReport | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<{ roles: RoleOption[] }>('/api/skill-gap/roles'),
      api.get<{ report: SkillGapReport | null }>('/api/skill-gap/latest'),
    ])
      .then(([r, latest]) => {
        setRoles(r.roles);
        if (latest.report) {
          setReport(latest.report);
          setSelectedRole(latest.report.targetRole);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const runAnalysis = async (roleToAnalyze = selectedRole) => {
    setAnalyzing(true);
    try {
      const res = await api.post<{ report: SkillGapReport }>('/api/skill-gap/analyze', {
        targetRole: roleToAnalyze,
      });
      setReport(res.report);
      setSelectedRole(res.report.targetRole);
      onToast(`Skill gap analysis ready for ${res.report.targetRole}`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to run analysis', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  const chartData =
    report?.comparisons.map((c) => ({
      skill: c.skill.length > 15 ? `${c.skill.slice(0, 13)}…` : c.skill,
      actual: c.actualScore,
      required: c.requiredScore,
    })) ?? [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            AI Skill Gap Analysis
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Compare your actual skills and assessment results against target industry role requirements.
          </p>
        </div>

        <button
          disabled={analyzing}
          onClick={() => runAnalysis(selectedRole)}
          className="px-4 py-2.5 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center gap-2 disabled:opacity-60 self-start sm:self-auto"
          style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
        >
          <Sparkles className="w-4 h-4" />
          {analyzing ? 'Analyzing Skills...' : `Analyze for ${selectedRole}`}
        </button>
      </div>

      {/* Target Role Selector Grid */}
      <div className="space-y-2.5">
        <div className="text-[12px] font-semibold uppercase tracking-wider text-[#94A3B8]">
          Select Target Career Role
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {roles.map((r) => {
            const active = selectedRole === r.role;
            return (
              <button
                key={r.role}
                onClick={() => {
                  setSelectedRole(r.role);
                  runAnalysis(r.role);
                }}
                className={`text-left p-4 rounded-[12px] border transition-all ${
                  active
                    ? 'border-[#6366F1] bg-[#6366F1]/12'
                    : 'border-[var(--border-subtle)] bg-[#111827] hover:border-[#3B82F6]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-semibold text-[#F8FAFC]">{r.role}</span>
                  <Badge tone="cyan">{r.demandTrend}</Badge>
                </div>
                <div className="text-[12px] text-[#94A3B8] mt-1">{r.avgSalary} · {r.requiredCount} core skills</div>
              </button>
            );
          })}
        </div>
      </div>

      {!report ? (
        <div className="rounded-[14px] border border-dashed border-[var(--border-subtle)] bg-[#111827] p-10 text-center space-y-3">
          <GitCompareArrows className="w-8 h-8 text-[#6366F1] mx-auto" />
          <h2 className="text-[16px] font-semibold text-[#F8FAFC]">Ready to Generate Your Skill Gap Report</h2>
          <p className="text-[13px] text-[#94A3B8] max-w-md mx-auto">
            Select any role above or click Analyze to compare your My Skills inventory against real industry benchmarks.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Hero + Visual Comparison Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#F8FAFC]">{report.targetRole}</h2>
                  <p className="text-[12px] text-[#94A3B8] mt-0.5">{report.roleSummary}</p>
                </div>
                <Badge tone={report.aiProvider === 'gemini' ? 'violet' : 'indigo'}>
                  {report.aiProvider === 'gemini' ? 'Gemini AI' : 'Rule-Based AI'}
                </Badge>
              </div>

              <div className="flex items-center gap-5 my-2">
                <CircularProgress value={report.roleReadiness} size={118} strokeWidth={9} label="Role Fit" />
                <div className="grid grid-cols-2 gap-3 flex-1">
                  <div className="p-3 rounded-[10px] bg-[#0B1220] border border-[var(--border-subtle)]">
                    <div className="text-[11px] text-[#94A3B8]">Matching</div>
                    <div className="text-lg font-bold text-emerald-400 tabular-nums">
                      {report.matchingSkills.length}
                    </div>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#0B1220] border border-[var(--border-subtle)]">
                    <div className="text-[11px] text-[#94A3B8]">Gaps / Missing</div>
                    <div className="text-lg font-bold text-amber-400 tabular-nums">
                      {report.missingSkills.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-[10px] bg-[#0B1220] border border-[var(--border-subtle)]">
                <MarkdownRenderer content={report.executiveSummary} />
              </div>
            </div>

            <div className="lg:col-span-7 rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#F8FAFC]">
                    Actual vs Required Industry Proficiency
                  </h2>
                  <p className="text-[12px] text-[#94A3B8]">
                    Indigo: Your actual skill level · Cyan: Required industry benchmark
                  </p>
                </div>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="skill" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B1220',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: 10,
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="actual" name="Your Proficiency" fill="#6366F1" radius={[6, 6, 0, 0]} maxBarSize={24} />
                    <Bar dataKey="required" name="Required Benchmark" fill="#22D3EE" fillOpacity={0.45} radius={[6, 6, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Skill Comparison Report */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#F8FAFC]">
                Detailed Skill Comparison Report
              </h2>
              <button
                onClick={() => onNavigate('skills')}
                className="text-[12.5px] text-[#60A5FA] hover:underline font-medium"
              >
                Update My Skills →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {report.comparisons.map((item) => {
                const isMatched = item.status === 'Matched';
                const isNotAdded = item.status === 'Not Added';
                return (
                  <div
                    key={item.skill}
                    className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[14.5px] font-semibold text-[#F8FAFC]">{item.skill}</h3>
                          <Badge tone="slate">{item.importance}</Badge>
                        </div>
                        <div className="text-[12px] text-[#94A3B8] mt-0.5">
                          Your level: <strong className="text-[#F8FAFC]">{item.actualLevel}</strong> · Required:{' '}
                          <strong className="text-[#22D3EE]">{item.requiredLevel}</strong>
                        </div>
                      </div>
                      <Badge tone={isMatched ? 'emerald' : isNotAdded ? 'rose' : 'amber'}>
                        {isMatched ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : isNotAdded ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {item.status}
                      </Badge>
                    </div>

                    {/* Progress bars */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11.5px] text-[#94A3B8]">
                        <span>Actual: {item.actualScore}%</span>
                        <span>Target: {item.requiredScore}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#070B14] overflow-hidden relative">
                        <div
                          className={`h-full rounded-full ${
                            isMatched ? 'bg-emerald-500' : isNotAdded ? 'bg-rose-500/60' : 'bg-amber-500'
                          }`}
                          style={{ width: `${item.actualScore}%` }}
                        />
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-cyan-400"
                          style={{ left: `${item.requiredScore}%` }}
                        />
                      </div>
                    </div>

                    {!isMatched && (
                      <div className="p-3 rounded-[10px] bg-[#0B1220] border border-[var(--border-subtle)] space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                          Why This Skill Matters
                        </div>
                        <p className="text-[12px] text-[#94A3B8] leading-relaxed">{item.whyItMatters}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Learning Resources, Certifications & Improvement Roadmap */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#3B82F6]" />
                  <h3 className="text-[14.5px] font-semibold text-[#F8FAFC]">Recommended Learning Resources</h3>
                </div>
                {report.recommendedResources.length === 0 ? (
                  <p className="text-[12.5px] text-emerald-400">
                    All benchmark skills for {report.targetRole} are currently matched!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {report.recommendedResources.map((r) => (
                      <div key={r.skill} className="p-3 rounded-[10px] bg-[#0B1220] border border-[var(--border-subtle)]">
                        <div className="text-[12.5px] font-semibold text-[#F8FAFC]">{r.skill}</div>
                        <div className="text-[12px] text-[#60A5FA] mt-0.5">{r.resource}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#6366F1]" />
                  <h3 className="text-[14.5px] font-semibold text-[#F8FAFC]">Suggested Certifications</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {report.suggestedCertifications.map((cert) => (
                    <Badge key={cert} tone="indigo">
                      {cert}
                    </Badge>
                  ))}
                </div>
                <button
                  onClick={() => onNavigate('programs')}
                  className="text-[12px] text-[#60A5FA] hover:underline inline-flex items-center gap-1 pt-1"
                >
                  Browse Industry Programs <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                <h3 className="text-[14.5px] font-semibold text-[#F8FAFC]">Personalized Improvement Roadmap</h3>
              </div>
              <div className="space-y-3">
                {report.improvementRoadmap.map((step, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-[12px] bg-[#0B1220] border border-[var(--border-subtle)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-[#F8FAFC]">{step.title}</span>
                      <Badge tone="cyan">{step.phase}</Badge>
                    </div>
                    <p className="text-[12.5px] text-[#94A3B8]">{step.action}</p>
                    {step.focusSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {step.focusSkills.map((fs) => (
                          <span
                            key={fs}
                            className="px-2 py-0.5 rounded-[6px] text-[11px] bg-[#111827] border border-[var(--border-subtle)] text-[#60A5FA]"
                          >
                            {fs}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
