import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Plus, Users } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { LearningProgram, User } from '../../types.ts';
import { Badge, Modal, SkeletonBlock } from '../ui/Primitives.tsx';

export function LearningProgramsView({
  user,
  onToast,
}: {
  user: User;
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [programs, setPrograms] = useState<LearningProgram[]>([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    type: 'certification' as 'training' | 'certification' | 'workshop' | 'mentorship',
    description: '',
    target_skills: 'Cloud & DevOps, Node.js & APIs',
    duration: '4 Weeks',
    mode: 'Online',
    level: 'Intermediate',
    seats: 100,
  });

  const loadPrograms = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ programs: LearningProgram[] }>('/api/programs');
      setPrograms(res.programs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrograms();
  }, []);

  const handleEnroll = async (id: number) => {
    try {
      await api.post(`/api/programs/${id}/enroll`);
      onToast('Enrolled! Track your completion to earn a verified credential.', 'success');
      await loadPrograms();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to enroll', 'error');
    }
  };

  const handleProgress = async (id: number, nextProgress: number) => {
    try {
      const res = await api.patch<{ progress: number; status: string; certificateCode: string | null }>(
        `/api/programs/${id}/progress`,
        { progress: nextProgress }
      );
      if (res.status === 'completed') {
        onToast(`Program completed! Verified credential ${res.certificateCode} added to your portfolio.`, 'success');
      } else {
        onToast(`Progress updated to ${res.progress}%`, 'info');
      }
      await loadPrograms();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/programs', {
        ...form,
        target_skills: form.target_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onToast('Learning program published!', 'success');
      setModalOpen(false);
      setForm((f) => ({ ...f, title: '', description: '' }));
      await loadPrograms();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Publish failed', 'error');
    }
  };

  const filtered = programs.filter((p) => (typeFilter === 'all' ? true : p.type === typeFilter));
  const canCreate = user.role === 'industry' || user.role === 'institution';

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonBlock className="h-52" />
          <SkeletonBlock className="h-52" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Industry Learning Programs
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Company-backed certifications, training cohorts, workshops, and mentorship tracks to close skill gaps.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex rounded-[10px] p-0.5 bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[12px]">
            {['all', 'certification', 'training', 'workshop', 'mentorship'].map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-[8px] capitalize font-medium transition-colors ${
                  typeFilter === t ? 'bg-indigo-500/15 text-indigo-400' : 'text-[var(--text-secondary)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          {canCreate && (
            <button
              onClick={() => setModalOpen(true)}
              className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              <Plus className="w-4 h-4" />
              Publish Program
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((prog) => (
          <div
            key={prog.id}
            className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge tone="violet" className="capitalize">
                      {prog.type}
                    </Badge>
                    <Badge tone="slate">{prog.level}</Badge>
                    {prog.certification_offered && (
                      <Badge tone="emerald">
                        <Award className="w-3 h-3" />
                        Verified Cert
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)] pt-1">{prog.title}</h3>
                  <div className="text-[12.5px] text-indigo-400 font-medium">{prog.provider_name}</div>
                </div>
              </div>

              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{prog.description}</p>

              <div className="flex flex-wrap gap-1.5">
                {prog.target_skills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-0.5 rounded-[6px] text-[11px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3.5 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {prog.duration} · {prog.mode}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {prog.seats} seats
                </span>
              </div>

              {prog.enrollment ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                      {prog.enrollment.status === 'completed' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          Completed · {prog.enrollment.certificate_code}
                        </>
                      ) : (
                        <>
                          <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                          In Progress
                        </>
                      )}
                    </span>
                    <span className="tabular-nums font-semibold text-indigo-400">{prog.enrollment.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        prog.enrollment.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-500'
                      }`}
                      style={{ width: `${prog.enrollment.progress}%` }}
                    />
                  </div>
                  {prog.enrollment.status !== 'completed' && (
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        onClick={() => handleProgress(prog.id, Math.min(100, prog.enrollment!.progress + 30))}
                        className="px-3 py-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[11.5px] font-medium hover:border-indigo-500/40"
                      >
                        Log Module (+30%)
                      </button>
                      <button
                        onClick={() => handleProgress(prog.id, 100)}
                        className="px-3 py-1 rounded-[8px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11.5px] font-medium"
                      >
                        Complete & Issue Cert
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => handleEnroll(prog.id)}
                  className="w-full py-2 rounded-[10px] text-[12.5px] font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
                >
                  Enroll in Program
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Publish Industry Learning Program"
        subtitle="Help students bridge skill gaps before applying"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Program Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Production Observability & OpenTelemetry"
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    type: e.target.value as 'training' | 'certification' | 'workshop' | 'mentorship',
                  }))
                }
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                <option value="certification">Certification</option>
                <option value="training">Training</option>
                <option value="workshop">Workshop</option>
                <option value="mentorship">Mentorship</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Duration</label>
              <input
                value={form.duration}
                onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Mode</label>
              <input
                value={form.mode}
                onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Target Skills (comma-separated)
            </label>
            <input
              value={form.target_skills}
              onChange={(e) => setForm((f) => ({ ...f, target_skills: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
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
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              Publish Program
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
