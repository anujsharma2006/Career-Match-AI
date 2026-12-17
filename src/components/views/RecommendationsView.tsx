import { useEffect, useState } from 'react';
import { ArrowRight, Award, CheckCircle2, Compass, Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { Assessment, LearningProgram } from '../../types.ts';
import { Badge, SkeletonBlock } from '../ui/Primitives.tsx';

export function RecommendationsView({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [programs, setPrograms] = useState<LearningProgram[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<{ assessment: Assessment | null }>('/api/assessments/latest'),
      api.get<{ programs: LearningProgram[] }>('/api/programs'),
    ])
      .then(([a, p]) => {
        setAssessment(a.assessment);
        setPrograms(p.programs);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center space-y-4">
        <Sparkles className="w-8 h-8 text-indigo-400 mx-auto" />
        <h2 className="text-[17px] font-semibold text-[var(--text-primary)]">
          Complete Your Skill Assessment First
        </h2>
        <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
          Our AI career mapping engine needs your baseline technical, soft, and aptitude profile to rank roles and certifications.
        </p>
        <button
          onClick={() => onNavigate('assessment')}
          className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
          style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
        >
          Start Skill Assessment
        </button>
      </div>
    );
  }

  const gapNames = new Set(assessment.skillGaps.map((g) => g.skill));
  const matchedPrograms = programs.filter((p) => p.target_skills.some((s) => gapNames.has(s)));
  const displayPrograms = matchedPrograms.length ? matchedPrograms : programs.slice(0, 3);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            AI Career Recommendations
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Role compatibility, skill match breakdowns, and targeted learning roadmaps based on your assessment.
          </p>
        </div>
        <button
          onClick={() => onNavigate('internships')}
          className="px-4 py-2 rounded-[10px] text-[12.5px] font-semibold text-white flex items-center gap-2 self-start sm:self-auto"
          style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
        >
          Apply to Matched Roles
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Personalized Role Matches */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-indigo-400" />
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Personalized Job & Industry Role Matches
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {assessment.recommendedRoles.map((role, idx) => (
            <div
              key={role.role}
              className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4 hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {idx === 0 && <Badge tone="indigo">Top Match</Badge>}
                    <Badge tone="emerald">
                      <TrendingUp className="w-3 h-3" />
                      {role.demandGrowth}
                    </Badge>
                  </div>
                  <h3 className="text-[16px] font-semibold text-[var(--text-primary)] mt-2">{role.role}</h3>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    {role.industry} · {role.salaryRange}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-2xl font-bold tabular-nums text-indigo-400">{role.compatibility}%</div>
                  <div className="text-[11px] text-[var(--text-muted)]">Compatibility</div>
                </div>
              </div>

              {/* Compatibility Bar */}
              <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${role.compatibility}%`,
                    background: 'linear-gradient(90deg, #6366F1 0%, #8B5CF6 100%)',
                  }}
                />
              </div>

              {/* Matched vs Missing Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Matched Skills
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {role.matchedSkills.length ? (
                      role.matchedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded-[6px] text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
                        >
                          {sk}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11.5px] text-[var(--text-muted)]">None yet</span>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Missing / Below Target
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {role.missingSkills.length ? (
                      role.missingSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded-[6px] text-[11px] bg-amber-500/10 text-amber-400 border border-amber-500/25"
                        >
                          {sk}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11.5px] text-emerald-400">All core criteria met</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Certifications + Learning Roadmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-violet-400" />
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Recommended Certifications & Training
              </h2>
            </div>
            <button onClick={() => onNavigate('programs')} className="text-[12px] text-indigo-400 hover:underline">
              Open Catalog
            </button>
          </div>
          <div className="space-y-3">
            {displayPrograms.map((prog) => (
              <div
                key={prog.id}
                className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                      {prog.title}
                    </span>
                    <Badge tone="violet" className="capitalize">
                      {prog.type}
                    </Badge>
                  </div>
                  <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                    {prog.provider_name} · {prog.duration} · Closes: {prog.target_skills.join(', ')}
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('programs')}
                  className="px-3 py-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-indigo-500/40 text-[12px] font-medium shrink-0"
                >
                  {prog.enrollment ? `${prog.enrollment.progress}%` : 'Enroll'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Actionable Learning Roadmap
            </h2>
          </div>
          <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
            {assessment.aiRecommendations.map((step, idx) => (
              <div key={idx} className="p-4 flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-500/15 text-indigo-400 text-[12px] font-semibold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{step.title}</span>
                    <Badge tone="cyan">{step.timeframe}</Badge>
                  </div>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">{step.action}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
