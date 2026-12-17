import React, { useEffect, useState } from 'react';
import { BookOpen, FlaskConical, GraduationCap, Plus, Send } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { FacultyApplication, FacultyOpportunity, User } from '../../types.ts';
import { Badge, Modal, SkeletonBlock } from '../ui/Primitives.tsx';

const KIND_LABELS: Record<string, string> = {
  faculty_internship: 'Faculty Internship',
  industrial_training: 'Industrial Training',
  fdp: 'Faculty Development Program (FDP)',
  consultancy: 'Consultancy',
  research_project: 'Collaborative Research',
};

export function AcademicianView({
  user,
  onToast,
}: {
  user: User;
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [opps, setOpps] = useState<FacultyOpportunity[]>([]);
  const [apps, setApps] = useState<FacultyApplication[]>([]);
  const [kindFilter, setKindFilter] = useState('all');

  const [applyTarget, setApplyTarget] = useState<FacultyOpportunity | null>(null);
  const [proposal, setProposal] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    kind: 'fdp' as FacultyOpportunity['kind'],
    title: '',
    domain: 'Cloud & Applied AI',
    duration: '4 Weeks',
    funding_or_honorarium: '₹1,50,000 Fellowship / Grant',
    description: '',
    required_expertise: 'Distributed Systems, Applied ML',
    deadline: '2027-02-20',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [o, a] = await Promise.all([
        api.get<{ opportunities: FacultyOpportunity[] }>('/api/faculty/opportunities'),
        api.get<{ applications: FacultyApplication[] }>('/api/faculty/applications'),
      ]);
      setOpps(o.opportunities);
      setApps(a.applications);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    try {
      await api.post(`/api/faculty/opportunities/${applyTarget.id}/apply`, { proposalSummary: proposal });
      onToast('Faculty proposal submitted!', 'success');
      setApplyTarget(null);
      setProposal('');
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Submission failed', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/faculty/opportunities', {
        ...form,
        required_expertise: form.required_expertise
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onToast('Faculty program published!', 'success');
      setCreateOpen(false);
      setForm((f) => ({ ...f, title: '', description: '' }));
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Publish failed', 'error');
    }
  };

  const handleUpdateFacultyApp = async (id: number, status: string) => {
    await api.patch(`/api/faculty/applications/${id}`, {
      status,
      progress_notes: `Status updated to ${status} by ${user.organization || user.name}.`,
    });
    onToast(`Proposal marked ${status}`, 'success');
    await loadData();
  };

  const canPublish = user.role === 'industry' || user.role === 'institution';
  const filtered = opps.filter((o) => (kindFilter === 'all' ? true : o.kind === kindFilter));

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Faculty Internships, FDPs & Research
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Explore industrial training, Faculty Development Programs, consultancy retainers, and sponsored R&D grants.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[12.5px]"
          >
            <option value="all">All Categories</option>
            {Object.entries(KIND_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          {canPublish && (
            <button
              onClick={() => setCreateOpen(true)}
              className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              <Plus className="w-4 h-4" />
              Post Faculty Track
            </button>
          )}
        </div>
      </div>

      {/* Opportunities Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((opp) => (
          <div
            key={opp.id}
            className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Badge tone="indigo">{KIND_LABELS[opp.kind] || opp.kind}</Badge>
                {opp.applicationStatus && (
                  <Badge tone="emerald" className="capitalize">
                    {opp.applicationStatus.replace('_', ' ')}
                  </Badge>
                )}
              </div>
              <div>
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">{opp.title}</h3>
                <div className="text-[12.5px] text-indigo-400 font-medium mt-0.5">
                  {opp.organization} · {opp.domain}
                </div>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{opp.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {opp.required_expertise.map((ex) => (
                  <span
                    key={ex}
                    className="px-2.5 py-0.5 rounded-[6px] text-[11px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    {ex}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div className="text-[12px] text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">{opp.funding_or_honorarium}</strong> · {opp.duration} · Due {opp.deadline}
              </div>
              {user.role === 'academician' && (
                <button
                  disabled={Boolean(opp.applicationStatus)}
                  onClick={() => setApplyTarget(opp)}
                  className="px-3.5 py-1.5 rounded-[10px] text-[12.5px] font-semibold text-white disabled:opacity-45 shrink-0"
                  style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
                >
                  {opp.applicationStatus ? 'Submitted' : 'Submit Proposal'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Active Proposals / Reviews */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-violet-400" />
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            {user.role === 'academician' ? 'My Proposals & Active Fellowships' : 'Faculty Collaboration Proposals'}
          </h2>
        </div>

        <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
          {apps.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-[var(--text-muted)]">
              No proposals submitted yet.
            </div>
          ) : (
            apps.map((app) => (
              <div key={app.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[14.5px] font-semibold text-[var(--text-primary)]">{app.title}</span>
                    <Badge tone={app.status === 'approved' || app.status === 'active' ? 'emerald' : 'cyan'} className="capitalize">
                      {app.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {app.academician_name ? `${app.academician_name} (${app.department}) · ` : ''}
                    {app.organization}
                  </div>
                  <p className="text-[12.5px] text-[var(--text-secondary)] pt-1">{app.proposal_summary}</p>
                  {app.progress_notes && (
                    <div className="text-[12px] text-indigo-400 pt-0.5">Note: {app.progress_notes}</div>
                  )}
                </div>

                {canPublish && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleUpdateFacultyApp(app.id, 'approved')}
                      className="px-3 py-1.5 rounded-[8px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[12px] font-medium"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleUpdateFacultyApp(app.id, 'active')}
                      className="px-3 py-1.5 rounded-[8px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 text-[12px] font-medium"
                    >
                      Mark Active
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Submit Proposal Modal */}
      <Modal
        open={Boolean(applyTarget)}
        onClose={() => setApplyTarget(null)}
        title={`Submit Faculty Proposal — ${applyTarget?.title || ''}`}
        subtitle={applyTarget ? `${applyTarget.organization} · ${applyTarget.funding_or_honorarium}` : ''}
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
              Research / Curriculum Proposal Summary
            </label>
            <textarea
              required
              rows={4}
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
              placeholder="Outline your lab expertise, expected deliverables, and student co-involvement..."
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setApplyTarget(null)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              <Send className="w-3.5 h-3.5" />
              Submit Proposal
            </button>
          </div>
        </form>
      </Modal>

      {/* Publish Faculty Opportunity Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Publish Faculty Program / R&D Track"
        subtitle="Connect with university faculty for FDPs, fellowships, and consultancy"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Type</label>
              <select
                value={form.kind}
                onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as FacultyOpportunity['kind'] }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                {Object.entries(KIND_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Domain</label>
              <input
                value={form.domain}
                onChange={(e) => setForm((f) => ({ ...f, domain: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Duration</label>
              <input
                value={form.duration}
                onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                Funding / Honorarium
              </label>
              <input
                value={form.funding_or_honorarium}
                onChange={(e) => setForm((f) => ({ ...f, funding_or_honorarium: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              Publish
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
