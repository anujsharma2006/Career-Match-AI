import { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { Badge, SkeletonBlock, StatTile } from '../ui/Primitives.tsx';

interface IntegrationRecord {
  id: number;
  provider_name: string;
  category: string;
  status: string;
  last_sync_at: string;
  synced_count: number;
  details: string;
}

export function InstitutionPortalView({
  onToast,
  onNavigate,
}: {
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [data, setData] = useState<{
    totalStudents: number;
    placementRate: number;
    industryPartnerships: number;
    internshipParticipation: number;
    avgReadiness: number;
    branchAnalytics: Array<{ branch: string; students: number; avgReadiness: number; placementRate: number }>;
    skillGapOverview: Array<{ skill: string; cohortAvg: number; benchmark: number; gap: number }>;
    employabilityTrend: Array<{ month: string; readiness: number; internships: number; placements: number }>;
    integrations: IntegrationRecord[];
  } | null>(null);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get<typeof data>('/api/analytics/institution');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleSync = async (id: number, name: string) => {
    setSyncingId(id);
    try {
      const res = await api.post<{ synced_count: number }>(`/api/integrations/${id}/sync`);
      onToast(`Synced ${name} (${res.synced_count} total records)`, 'success');
      await loadAnalytics();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Sync failed', 'error');
    } finally {
      setSyncingId(null);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
        <SkeletonBlock className="h-80" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Institutional Analytics & Governance
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Monitor cohort skill readiness, branch-wise placement velocity, industry MoUs, and academic integrations.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('documents')}
            className="px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[12.5px] font-medium flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Verify Documents
          </button>
          <button
            onClick={() => onNavigate('faculty-programs')}
            className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            Publish FDP / Program
          </button>
        </div>
      </div>

      {/* 4 Institutional KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total Students" value={data.totalStudents} hint={`Avg Readiness ${data.avgReadiness}%`} icon={GraduationCap} accent="indigo" />
        <StatTile label="Placement Rate" value={`${data.placementRate}%`} hint="Offered or placed cohort" icon={TrendingUp} accent="emerald" />
        <StatTile label="Industry Partnerships" value={data.industryPartnerships} hint="Active recruiting & research" icon={Building2} accent="violet" />
        <StatTile label="Internship Participation" value={`${data.internshipParticipation}%`} hint="Engaged in active pipelines" icon={Briefcase} accent="cyan" />
      </div>

      {/* Employability Trend & Branch-wise Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Student Employability & Placement Trends
          </h2>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 mb-4">
            6-month institutional progression across readiness, internships, and placements (%)
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.employabilityTrend}>
                <defs>
                  <linearGradient id="readinessFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="internFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                <Area type="monotone" dataKey="readiness" name="Readiness %" stroke="#6366F1" fill="url(#readinessFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="internships" name="Internship %" stroke="#22D3EE" fill="url(#internFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="placements" name="Placement %" stroke="#10B981" fill="none" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Branch-Wise Analytics</h2>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 mb-4">
            Average readiness and placement outcomes by department
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.branchAnalytics} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="branch" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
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
                <Bar dataKey="avgReadiness" name="Readiness %" fill="#6366F1" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="placementRate" name="Placed %" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cohort Skill-Gap Analysis */}
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Institution-Wide Skill-Gap Analysis</h2>
          <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
            Identify curriculum priorities where cohort averages lag industry hiring benchmarks.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.skillGapOverview.map((sk) => (
            <div
              key={sk.skill}
              className="p-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{sk.skill}</span>
                <Badge tone={sk.gap > 8 ? 'amber' : 'emerald'}>
                  {sk.gap > 0 ? `-${sk.gap}% gap` : 'On Target'}
                </Badge>
              </div>
              <div className="flex justify-between text-[12px] text-[var(--text-secondary)]">
                <span>Cohort Avg: {sk.cohortAvg}%</span>
                <span>Benchmark: {sk.benchmark}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-card)] overflow-hidden">
                <div
                  className={`h-full rounded-full ${sk.gap > 8 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${sk.cohortAvg}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* External Database & Certification Integrations */}
      <div className="space-y-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Learning Platforms & Institutional Database Integrations
          </h2>
          <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
            Live sync status across certification providers, MOOCs, and campus SIS records.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.integrations.map((intRec) => (
            <div
              key={intRec.id}
              className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                      {intRec.provider_name}
                    </span>
                    <Badge tone="emerald">Connected</Badge>
                  </div>
                  <div className="text-[11.5px] text-[var(--text-muted)] mt-0.5">{intRec.category}</div>
                </div>
                <span className="text-[13px] font-semibold tabular-nums text-indigo-400">
                  {intRec.synced_count} records
                </span>
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)]">{intRec.details}</p>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11.5px] text-[var(--text-muted)]">
                <span>Last synced: {intRec.last_sync_at.slice(0, 16).replace('T', ' ')}</span>
                <button
                  disabled={syncingId === intRec.id}
                  onClick={() => handleSync(intRec.id, intRec.provider_name)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-indigo-500/40 font-medium"
                >
                  <RefreshCw className={`w-3 h-3 ${syncingId === intRec.id ? 'animate-spin' : ''}`} />
                  Sync Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
