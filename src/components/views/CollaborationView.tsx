import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Plus, Sparkles, Users } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { CollaborationItem, User } from '../../types.ts';
import { Badge, Modal, SkeletonBlock } from '../ui/Primitives.tsx';

const COLLAB_LABELS: Record<string, string> = {
  mentorship: 'Mentorship',
  workshop: 'Workshop',
  guest_lecture: 'Guest Lecture',
  innovation_challenge: 'Innovation Challenge',
  live_project: 'Live Project',
  research_partnership: 'Research Partnership',
};

export function CollaborationView({
  user,
  onToast,
}: {
  user: User;
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CollaborationItem[]>([]);
  const [kindFilter, setKindFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    kind: 'workshop' as CollaborationItem['kind'],
    title: '',
    description: '',
    target_audience: 'both' as 'students' | 'academicians' | 'both',
    event_date: '2027-01-22',
    seats: 80,
  });

  const loadCollabs = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ collaborations: CollaborationItem[] }>('/api/collaborations');
      setItems(res.collaborations);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCollabs();
  }, []);

  const handleToggleJoin = async (id: number) => {
    const res = await api.post<{ joined: boolean }>(`/api/collaborations/${id}/join`);
    onToast(res.joined ? 'Registered for collaboration initiative!' : 'Left collaboration initiative', 'info');
    await loadCollabs();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/collaborations', form);
      onToast('Collaboration event published!', 'success');
      setCreateOpen(false);
      setForm((f) => ({ ...f, title: '', description: '' }));
      await loadCollabs();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to create event', 'error');
    }
  };

  const canCreate = user.role !== 'student';
  const filtered = items.filter((c) => (kindFilter === 'all' ? true : c.kind === kindFilter));

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonBlock className="h-48" />
          <SkeletonBlock className="h-48" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Academia–Industry Collaboration Hub
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Mentorship cohorts, guest lectures, innovation challenges, workshops, and joint research partnerships.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[12.5px]"
          >
            <option value="all">All Initiatives</option>
            {Object.entries(COLLAB_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          {canCreate && (
            <button
              onClick={() => setCreateOpen(true)}
              className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              <Plus className="w-4 h-4" />
              Host Initiative
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Badge tone="cyan">{COLLAB_LABELS[item.kind] || item.kind}</Badge>
                <Badge tone={item.status === 'active' ? 'emerald' : 'indigo'} className="capitalize">
                  {item.status}
                </Badge>
              </div>
              <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)]">{item.title}</h3>
              <div className="text-[12.5px] text-indigo-400 font-medium">
                Hosted by {item.host_org} · Audience: {item.target_audience}
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{item.description}</p>
            </div>

            <div className="pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-[12px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {item.event_date}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="w-3.5 h-3.5" />
                  {item.participant_count}/{item.seats}
                </span>
              </div>

              <button
                onClick={() => handleToggleJoin(item.id)}
                className={`px-3.5 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors inline-flex items-center gap-1.5 ${
                  item.joined
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'text-white'
                }`}
                style={!item.joined ? { background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' } : undefined}
              >
                {item.joined ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Joined
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Participate
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Host Collaboration Initiative"
        subtitle="Engage students and faculty across workshops, mentorships, and live projects"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Format</label>
              <select
                value={form.kind}
                onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as CollaborationItem['kind'] }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                {Object.entries(COLLAB_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Audience</label>
              <select
                value={form.target_audience}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    target_audience: e.target.value as 'students' | 'academicians' | 'both',
                  }))
                }
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                <option value="both">Students & Academicians</option>
                <option value="students">Students</option>
                <option value="academicians">Academicians</option>
              </select>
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
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Event Date</label>
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Seats</label>
              <input
                type="number"
                value={form.seats}
                onChange={(e) => setForm((f) => ({ ...f, seats: Number(e.target.value) }))}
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
              Publish Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
