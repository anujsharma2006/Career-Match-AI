import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Search,
  Sparkles,
  UserCheck,
  Users,
  Eye,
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
import type { ApplicationItem, PortfolioItem, User } from '../../types.ts';
import { Badge, Modal, SkeletonBlock, StatTile } from '../ui/Primitives.tsx';

interface CandidateSummary {
  id: number;
  name: string;
  email: string;
  branch: string;
  cgpa: number | null;
  graduation_year: number | null;
  location: string;
  avatar_initials: string;
  title: string;
  readiness: number;
  topRole: string;
  strengths: string[];
}

export function IndustryPortalView({
  view,
  onToast,
  onNavigate,
}: {
  view: 'overview' | 'candidates';
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<{
    activePostings: number;
    totalApplicants: number;
    shortlistedCandidates: number;
    offersExtended: number;
    funnelData: Array<{ stage: string; count: number }>;
    skillDemandData: Array<{ skill: string; demand: number; supply: number }>;
    candidates: CandidateSummary[];
  } | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [candidateSearch, setCandidateSearch] = useState('');

  // Manage Application Modal
  const [editingApp, setEditingApp] = useState<ApplicationItem | null>(null);
  const [appStatus, setAppStatus] = useState<ApplicationItem['status']>('shortlisted');
  const [appProgress, setAppProgress] = useState(50);
  const [mentorFeedback, setMentorFeedback] = useState('');
  const [completionRemarks, setCompletionRemarks] = useState('');

  // Inspect Portfolio Modal
  const [inspectPortfolio, setInspectPortfolio] = useState<{
    student: User;
    items: PortfolioItem[];
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [an, apps] = await Promise.all([
        api.get<typeof analytics>('/api/analytics/industry'),
        api.get<{ applications: ApplicationItem[] }>('/api/applications'),
      ]);
      setAnalytics(an);
      setApplications(apps.applications);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCandidates = useMemo(() => {
    if (!analytics) return [];
    const q = candidateSearch.toLowerCase().trim();
    if (!q) return analytics.candidates;
    return analytics.candidates.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.branch.toLowerCase().includes(q) ||
        c.topRole.toLowerCase().includes(q) ||
        c.strengths.some((s) => s.toLowerCase().includes(q))
    );
  }, [analytics, candidateSearch]);

  const openManageApp = (app: ApplicationItem) => {
    setEditingApp(app);
    setAppStatus(app.status);
    setAppProgress(app.progress_percent);
    setMentorFeedback(app.mentor_feedback || '');
    setCompletionRemarks(app.completion_remarks || '');
  };

  const handleSaveAppUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    try {
      await api.patch(`/api/applications/${editingApp.id}`, {
        status: appStatus,
        progress_percent: appProgress,
        mentor_feedback: mentorFeedback,
        completion_remarks: completionRemarks,
      });
      onToast(
        appStatus === 'completed'
          ? 'Marked completed & verified internship added to student portfolio!'
          : 'Candidate pipeline stage updated!',
        'success'
      );
      setEditingApp(null);
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleInspectStudent = async (studentId: number) => {
    const res = await api.get<{ student: User; items: PortfolioItem[] }>(`/api/portfolio?studentId=${studentId}`);
    setInspectPortfolio(res);
  };

  if (loading || !analytics) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {view === 'candidates' ? 'Candidate Shortlisting & Pipeline' : 'Industry Talent & Recruitment Overview'}
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            AI-ranked applicants, recruitment funnel telemetry, and campus skill demand analytics.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('internships')}
            className="px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[12.5px] font-medium"
          >
            Manage Postings
          </button>
          <button
            onClick={() => onNavigate('programs')}
            className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            Publish Learning Track
          </button>
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Active Job Postings" value={analytics.activePostings} hint="Internships & full-time" icon={Briefcase} accent="indigo" />
        <StatTile label="Total Applicants" value={analytics.totalApplicants} hint="Across open requisitions" icon={Users} accent="cyan" />
        <StatTile label="Shortlisted Candidates" value={analytics.shortlistedCandidates} hint="In active evaluation" icon={UserCheck} accent="violet" />
        <StatTile label="Offers & Completions" value={analytics.offersExtended} hint="Verified hires & interns" icon={CheckCircle2} accent="emerald" />
      </div>

      {view === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recruitment Funnel Chart */}
          <div className="lg:col-span-5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Recruitment Funnel</h2>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 mb-4">
              Stage-by-stage conversion across campus cohorts
            </p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.funnelData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--tooltip-bg)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Candidates" fill="#6366F1" radius={[6, 6, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Skill Demand vs Supply Analytics */}
          <div className="lg:col-span-7 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Skill Demand vs Campus Supply
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 mb-4">
              Industry requisition demand compared with verified student cohort average
            </p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.skillDemandData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="skill" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--tooltip-bg)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="demand" name="Industry Demand" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="supply" name="Campus Supply" fill="#22D3EE" radius={[6, 6, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Applicant Shortlisting Pipeline Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Applicant Pipeline & Mentor Progress Tracking
          </h2>
          <Badge tone="indigo">{applications.length} applications</Badge>
        </div>

        <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11.5px] font-semibold text-[var(--text-muted)] bg-[var(--bg-secondary)]">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Role Applied</th>
                  <th className="py-3 px-4">AI Match</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Progress</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-[var(--bg-secondary)]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[var(--text-primary)]">{app.student_name}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">
                        {app.student_branch} · CGPA {app.student_cgpa ?? '—'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[var(--text-primary)]">{app.opportunity_title}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)] capitalize">{app.kind}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold tabular-nums text-emerald-400">{app.match_score}%</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        tone={
                          app.status === 'offered' || app.status === 'completed'
                            ? 'emerald'
                            : app.status === 'interview'
                              ? 'cyan'
                              : app.status === 'rejected'
                                ? 'rose'
                                : 'indigo'
                        }
                        className="capitalize"
                      >
                        {app.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 w-32">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${app.progress_percent}%` }} />
                        </div>
                        <span className="text-[11.5px] tabular-nums text-[var(--text-muted)]">
                          {app.progress_percent}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleInspectStudent(app.student_id)}
                          className="px-2.5 py-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[12px] hover:border-[var(--border-strong)] inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          Portfolio
                        </button>
                        <button
                          onClick={() => openManageApp(app)}
                          className="px-2.5 py-1 rounded-[8px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 text-[12px] font-medium"
                        >
                          Evaluate
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Candidate Discovery Directory */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Candidate Talent Search</h2>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={candidateSearch}
              onChange={(e) => setCandidateSearch(e.target.value)}
              placeholder="Search branch, role, or skill..."
              className="w-full pl-8 pr-3 py-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[12.5px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filteredCandidates.map((cand) => (
            <div
              key={cand.id}
              className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-[9px] flex items-center justify-center text-[12px] font-semibold text-white shrink-0"
                    style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
                  >
                    {cand.avatar_initials}
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[var(--text-primary)]">{cand.name}</div>
                    <div className="text-[11.5px] text-[var(--text-muted)]">{cand.branch}</div>
                  </div>
                </div>
                <Badge tone="emerald">{cand.readiness}% Ready</Badge>
              </div>
              <div className="text-[12px] text-[var(--text-secondary)]">
                Best Fit: <strong className="text-[var(--text-primary)]">{cand.topRole}</strong> · CGPA {cand.cgpa ?? '—'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cand.strengths.map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 rounded-[6px] text-[11px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    {s}
                  </span>
                ))}
              </div>
              <button
                onClick={() => handleInspectStudent(cand.id)}
                className="w-full py-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-indigo-500/40 text-[12px] font-medium"
              >
                Inspect Verified Portfolio
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Manage Candidate Stage & Mentor Feedback Modal */}
      <Modal
        open={Boolean(editingApp)}
        onClose={() => setEditingApp(null)}
        title={`Evaluate ${editingApp?.student_name || ''}`}
        subtitle={editingApp ? `${editingApp.opportunity_title} · ${editingApp.match_score}% Match` : ''}
      >
        <form onSubmit={handleSaveAppUpdate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Stage</label>
              <select
                value={appStatus}
                onChange={(e) => setAppStatus(e.target.value as ApplicationItem['status'])}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                <option value="applied">Applied</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="interview">Interview</option>
                <option value="offered">Offered</option>
                <option value="completed">Completed (Verify Portfolio)</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Progress ({appProgress}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={appProgress}
                onChange={(e) => setAppProgress(Number(e.target.value))}
                className="w-full accent-indigo-500 mt-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Mentor Feedback</label>
            <textarea
              rows={3}
              value={mentorFeedback}
              onChange={(e) => setMentorFeedback(e.target.value)}
              placeholder="Provide technical evaluation or milestone guidance..."
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>

          {appStatus === 'completed' && (
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Completion Record Remarks
              </label>
              <input
                value={completionRemarks}
                onChange={(e) => setCompletionRemarks(e.target.value)}
                placeholder="e.g., Delivered production API telemetry dashboard with commendation."
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingApp(null)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              Save Evaluation
            </button>
          </div>
        </form>
      </Modal>

      {/* Portfolio Preview Modal */}
      <Modal
        open={Boolean(inspectPortfolio)}
        onClose={() => setInspectPortfolio(null)}
        title={inspectPortfolio?.student.name || 'Candidate Portfolio'}
        subtitle={inspectPortfolio ? `${inspectPortfolio.student.branch} · CGPA ${inspectPortfolio.student.cgpa ?? '—'}` : ''}
        maxWidth="max-w-2xl"
      >
        {inspectPortfolio && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-secondary)]">
              <div className="font-semibold text-[var(--text-primary)] mb-1 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-400" />
                {inspectPortfolio.student.organization}
              </div>
              {inspectPortfolio.student.bio}
            </div>
            <div className="space-y-2.5">
              {inspectPortfolio.items.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{item.title}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge tone="slate" className="capitalize">
                        {item.kind}
                      </Badge>
                      {item.verified && <Badge tone="emerald">Verified</Badge>}
                    </div>
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {item.issuer_or_org} · {item.date_label}
                  </div>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
