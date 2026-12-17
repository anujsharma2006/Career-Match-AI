import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  MapPin,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { ApplicationItem, DocumentItem, Opportunity, User } from '../../types.ts';
import { Badge, Modal, SkeletonBlock } from '../ui/Primitives.tsx';

export function OpportunitiesView({
  user,
  mode,
  onToast,
}: {
  user: User;
  mode: 'internships' | 'placements';
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'discover' | 'applications'>('discover');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);

  // Filters
  const [search, setSearch] = useState('');
  const [workMode, setWorkMode] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [minMatch, setMinMatch] = useState<number>(0);
  const [savedOnly, setSavedOnly] = useState(false);

  // Modals
  const [detailOpp, setDetailOpp] = useState<Opportunity | null>(null);
  const [applyOpp, setApplyOpp] = useState<Opportunity | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [newOpp, setNewOpp] = useState({
    kind: mode === 'placements' ? 'placement' : 'internship',
    title: '',
    location: 'Bengaluru, India',
    work_mode: 'Hybrid' as 'Remote' | 'Hybrid' | 'On-site',
    compensation: mode === 'placements' ? '₹14.0 LPA' : '₹40,000 / month',
    duration: mode === 'placements' ? 'Full-Time' : '6 Months',
    required_skills: 'TypeScript & React, Node.js & APIs, SQL & Databases',
    description: '',
    deadline: '2027-02-10',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [o, a, d] = await Promise.all([
        api.get<{ opportunities: Opportunity[] }>('/api/opportunities'),
        api.get<{ applications: ApplicationItem[] }>('/api/applications'),
        api.get<{ documents: DocumentItem[] }>('/api/documents'),
      ]);
      setOpportunities(o.opportunities);
      setApplications(a.applications);
      setDocs(d.documents.filter((doc) => doc.doc_type === 'resume'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setKindFilter('all');
    setNewOpp((prev) => ({
      ...prev,
      kind: mode === 'placements' ? 'placement' : 'internship',
      compensation: mode === 'placements' ? '₹14.0 LPA' : '₹40,000 / month',
      duration: mode === 'placements' ? 'Full-Time' : '6 Months',
    }));
    loadData();
  }, [mode]);

  const filtered = useMemo(() => {
    return opportunities
      .filter((o) => (mode === 'placements' ? o.kind === 'placement' : o.kind !== 'placement'))
      .filter((o) => (kindFilter === 'all' ? true : o.kind === kindFilter))
      .filter((o) => (workMode === 'all' ? true : o.work_mode === workMode))
      .filter((o) => o.matchScore >= minMatch)
      .filter((o) => (savedOnly ? o.saved : true))
      .filter((o) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          o.title.toLowerCase().includes(q) ||
          o.company_name.toLowerCase().includes(q) ||
          o.required_skills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [opportunities, mode, kindFilter, workMode, minMatch, savedOnly, search]);

  const toggleSave = async (oppId: number) => {
    const res = await api.post<{ saved: boolean }>(`/api/opportunities/${oppId}/save`);
    setOpportunities((prev) => prev.map((o) => (o.id === oppId ? { ...o, saved: res.saved } : o)));
    onToast(res.saved ? 'Opportunity saved to shortlist' : 'Removed from saved opportunities', 'info');
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyOpp) return;
    setSubmitting(true);
    try {
      await api.post(`/api/opportunities/${applyOpp.id}/apply`, {
        coverNote,
        resumeDocId: selectedResumeId ? Number(selectedResumeId) : null,
      });
      onToast(`Applied to ${applyOpp.title} at ${applyOpp.company_name}`, 'success');
      setApplyOpp(null);
      setCoverNote('');
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to apply', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/opportunities', {
        ...newOpp,
        required_skills: newOpp.required_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onToast('Opportunity published to student portal!', 'success');
      setPostModalOpen(false);
      setNewOpp((p) => ({ ...p, title: '', description: '' }));
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to publish', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const stageSteps = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Completed'];

  const getStageIndex = (status: string) => {
    if (status === 'applied') return 0;
    if (status === 'shortlisted') return 1;
    if (status === 'interview') return 2;
    if (status === 'offered') return 3;
    if (status === 'completed') return 4;
    return -1;
  };

  const canPost = user.role === 'industry' || user.role === 'institution';

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <SkeletonBlock className="lg:col-span-3 h-72" />
          <SkeletonBlock className="lg:col-span-9 h-72" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {mode === 'placements' ? 'Placement Opportunities' : 'Internships, Projects & Apprenticeships'}
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            {mode === 'placements'
              ? 'Full-time graduate roles ranked by skill compatibility and eligibility.'
              : 'Hands-on industry internships, apprenticeships, and live capstone projects.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {user.role === 'student' && (
            <div className="flex rounded-[10px] p-0.5 bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[12.5px]">
              <button
                onClick={() => setSubTab('discover')}
                className={`px-3.5 py-1.5 rounded-[8px] font-medium transition-colors ${
                  subTab === 'discover'
                    ? 'bg-indigo-500/15 text-indigo-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Discover ({filtered.length})
              </button>
              <button
                onClick={() => setSubTab('applications')}
                className={`px-3.5 py-1.5 rounded-[8px] font-medium transition-colors ${
                  subTab === 'applications'
                    ? 'bg-indigo-500/15 text-indigo-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                My Applications ({applications.length})
              </button>
            </div>
          )}

          {canPost && (
            <button
              onClick={() => setPostModalOpen(true)}
              className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              <Plus className="w-4 h-4" />
              Post {mode === 'placements' ? 'Job Role' : 'Internship'}
            </button>
          )}
        </div>
      </div>

      {subTab === 'discover' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Filter Sidebar */}
          <aside className="lg:col-span-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-indigo-400" />
                Filters
              </span>
              <button
                onClick={() => {
                  setSearch('');
                  setWorkMode('all');
                  setKindFilter('all');
                  setMinMatch(0);
                  setSavedOnly(false);
                }}
                className="text-[11.5px] text-indigo-400 hover:underline"
              >
                Reset
              </button>
            </div>

            <div>
              <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1.5">
                Search title, company or skill
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. React, Python..."
                  className="w-full pl-8 pr-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[12.5px] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {mode === 'internships' && (
              <div>
                <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1.5">
                  Opportunity Type
                </label>
                <select
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[12.5px] text-[var(--text-primary)]"
                >
                  <option value="all">All Types</option>
                  <option value="internship">Internships</option>
                  <option value="project">Live Projects</option>
                  <option value="apprenticeship">Apprenticeships</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1.5">
                Work Mode
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {['all', 'Remote', 'Hybrid', 'On-site'].map((wm) => (
                  <button
                    key={wm}
                    onClick={() => setWorkMode(wm)}
                    className={`px-2.5 py-1.5 rounded-[8px] text-[12px] font-medium border transition-colors ${
                      workMode === wm
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {wm === 'all' ? 'Any' : wm}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11.5px] mb-1.5">
                <span className="font-medium text-[var(--text-secondary)]">Min AI Compatibility</span>
                <span className="font-semibold text-indigo-400 tabular-nums">{minMatch}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                value={minMatch}
                onChange={(e) => setMinMatch(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            <label className="flex items-center gap-2.5 text-[12.5px] text-[var(--text-secondary)] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={savedOnly}
                onChange={(e) => setSavedOnly(e.target.checked)}
                className="rounded accent-indigo-500"
              />
              Saved opportunities only
            </label>
          </aside>

          {/* Opportunity Cards */}
          <div className="lg:col-span-9 space-y-4">
            {filtered.length === 0 ? (
              <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
                <p className="text-[14px] font-medium text-[var(--text-primary)]">No matching opportunities</p>
                <p className="text-[12.5px] text-[var(--text-muted)] mt-1">
                  Try clearing filters or lowering the minimum compatibility threshold.
                </p>
              </div>
            ) : (
              filtered.map((opp) => (
                <div
                  key={opp.id}
                  className="glass-card-3d rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {/* Company Monogram Logo */}
                      <div className="w-11 h-11 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-secondary)] flex items-center justify-center text-[14px] font-bold text-indigo-400 shrink-0">
                        {opp.company_name
                          .split(' ')
                          .slice(0, 2)
                          .map((w) => w[0])
                          .join('')}
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)]">{opp.title}</h3>
                          <Badge tone={opp.kind === 'placement' ? 'violet' : 'cyan'} className="capitalize">
                            {opp.kind}
                          </Badge>
                          {opp.applicationStatus && (
                            <Badge tone="emerald" className="capitalize">
                              {opp.applicationStatus}
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            {opp.company_name}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            {opp.location} · {opp.work_mode}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            {opp.duration}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            Due {opp.deadline}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Compatibility + Compensation */}
                    <div className="flex md:flex-col items-center md:items-end justify-between gap-1 shrink-0">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/12 border border-indigo-500/25 text-[12px] font-semibold text-indigo-400 tabular-nums">
                        <Sparkles className="w-3 h-3" />
                        {opp.matchScore}% AI Match
                      </div>
                      <div className="text-[13.5px] font-semibold text-[var(--text-primary)] mt-1">
                        {opp.compensation}
                      </div>
                    </div>
                  </div>

                  <p className="text-[13px] text-[var(--text-secondary)] mt-3 leading-relaxed line-clamp-2">
                    {opp.description}
                  </p>

                  <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {opp.required_skills.map((sk) => {
                        const matched = opp.matchedSkills.includes(sk);
                        return (
                          <span
                            key={sk}
                            className={`px-2.5 py-0.5 rounded-[6px] text-[11.5px] border ${
                              matched
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {sk}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleSave(opp.id)}
                        aria-label="Save opportunity"
                        className={`p-2 rounded-[10px] border transition-colors ${
                          opp.saved
                            ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-400'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDetailOpp(opp)}
                        className="px-3 py-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--border-strong)] text-[12.5px] font-medium text-[var(--text-primary)] flex items-center gap-1.5"
                      >
                        Details
                        <ExternalLink className="w-3 h-3" />
                      </button>
                      {user.role === 'student' && (
                        <button
                          disabled={Boolean(opp.applicationStatus)}
                          onClick={() => setApplyOpp(opp)}
                          className="px-3.5 py-1.5 rounded-[10px] text-[12.5px] font-semibold text-white disabled:opacity-45 transition-opacity"
                          style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
                        >
                          {opp.applicationStatus ? 'Applied' : 'Apply Now'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* APPLICATION TRACKER WITH TIMELINE */
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
              <p className="text-[14px] font-medium text-[var(--text-primary)]">No applications submitted yet</p>
              <p className="text-[12.5px] text-[var(--text-muted)] mt-1">
                Switch to Discover to apply to AI-matched roles with one click.
              </p>
            </div>
          ) : (
            applications.map((app) => {
              const currentIdx = getStageIndex(app.status);
              return (
                <div
                  key={app.id}
                  className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                          {app.opportunity_title}
                        </h3>
                        <Badge tone={app.status === 'rejected' ? 'rose' : 'indigo'} className="capitalize">
                          {app.status}
                        </Badge>
                      </div>
                      <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                        {app.company_name} · {app.location} · Match Score:{' '}
                        <strong className="text-emerald-400">{app.match_score}%</strong>
                      </p>
                    </div>
                    <div className="text-[12px] text-[var(--text-muted)]">
                      Updated {app.updated_at?.slice(0, 10)}
                    </div>
                  </div>

                  {/* Timeline Stage Stepper */}
                  {app.status !== 'rejected' && (
                    <div className="grid grid-cols-5 gap-2">
                      {stageSteps.map((st, idx) => {
                        const completed = idx <= currentIdx;
                        const active = idx === currentIdx;
                        return (
                          <div key={st} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                completed
                                  ? active
                                    ? 'bg-indigo-500'
                                    : 'bg-emerald-500'
                                  : 'bg-[var(--bg-secondary)]'
                              }`}
                            />
                            <div className="flex items-center gap-1 text-[11.5px]">
                              {completed && (
                                <CheckCircle2
                                  className={`w-3 h-3 shrink-0 ${active ? 'text-indigo-400' : 'text-emerald-400'}`}
                                />
                              )}
                              <span
                                className={
                                  completed ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                                }
                              >
                                {st}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Mentor Feedback & Timeline History */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
                    <div className="space-y-2">
                      <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Activity Timeline
                      </div>
                      <div className="space-y-2">
                        {app.timeline.map((ev, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 text-[12.5px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                            <div>
                              <span className="font-medium text-[var(--text-primary)]">{ev.stage}</span>{' '}
                              <span className="text-[var(--text-muted)]">({ev.date})</span> —{' '}
                              <span className="text-[var(--text-secondary)]">{ev.note}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Mentor / Recruiter Feedback
                      </div>
                      <div className="p-3 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[12.5px] text-[var(--text-secondary)]">
                        {app.mentor_feedback || 'Awaiting mentor or recruiter review notes.'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Opportunity Details Modal */}
      <Modal
        open={Boolean(detailOpp)}
        onClose={() => setDetailOpp(null)}
        title={detailOpp?.title || ''}
        subtitle={detailOpp ? `${detailOpp.company_name} · ${detailOpp.location} (${detailOpp.work_mode})` : ''}
      >
        {detailOpp && (
          <div className="space-y-4 text-[13px]">
            <div className="flex flex-wrap gap-2">
              <Badge tone="indigo">{detailOpp.matchScore}% AI Compatibility</Badge>
              <Badge tone="cyan">{detailOpp.compensation}</Badge>
              <Badge tone="slate">{detailOpp.duration}</Badge>
              <Badge tone={detailOpp.eligible ? 'emerald' : 'amber'}>
                {detailOpp.eligible ? 'Eligible' : `Min Readiness ${detailOpp.min_readiness}%`}
              </Badge>
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">{detailOpp.description}</p>
            {detailOpp.responsibilities.length > 0 && (
              <div>
                <div className="font-semibold text-[var(--text-primary)] mb-1.5">Key Responsibilities</div>
                <ul className="space-y-1 list-disc pl-5 text-[var(--text-secondary)]">
                  {detailOpp.responsibilities.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="p-3 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <div className="text-[11.5px] font-semibold text-[var(--text-muted)] mb-1">Eligibility Criteria</div>
              <div className="text-[var(--text-primary)]">{detailOpp.eligibility_criteria}</div>
            </div>
            {user.role === 'student' && !detailOpp.applicationStatus && (
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => {
                    const target = detailOpp;
                    setDetailOpp(null);
                    setApplyOpp(target);
                  }}
                  className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
                >
                  Apply to This Role
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Apply Modal */}
      <Modal
        open={Boolean(applyOpp)}
        onClose={() => setApplyOpp(null)}
        title={`Apply — ${applyOpp?.title || ''}`}
        subtitle={applyOpp ? `${applyOpp.company_name} · ${applyOpp.matchScore}% Skill Match` : ''}
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
              Attach Verified Resume (from Document Vault)
            </label>
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px] text-[var(--text-primary)]"
            >
              <option value="">Use Verified Digital Portfolio Summary</option>
              {docs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.file_name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
              Brief Pitch / Cover Note
            </label>
            <textarea
              required
              rows={4}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Highlight relevant projects, verified skills, and availability..."
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setApplyOpp(null)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Post Opportunity Modal (Industry / Institution) */}
      <Modal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        title={`Publish ${mode === 'placements' ? 'Placement Role' : 'Internship / Project'}`}
        subtitle="Students receive instant AI compatibility scores upon publishing"
      >
        <form onSubmit={handleCreateOpportunity} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Category</label>
              <select
                value={newOpp.kind}
                onChange={(e) => setNewOpp((p) => ({ ...p, kind: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                <option value="internship">Internship</option>
                <option value="project">Live Project</option>
                <option value="apprenticeship">Apprenticeship</option>
                <option value="placement">Placement (Full-Time)</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Work Mode</label>
              <select
                value={newOpp.work_mode}
                onChange={(e) =>
                  setNewOpp((p) => ({ ...p, work_mode: e.target.value as 'Remote' | 'Hybrid' | 'On-site' }))
                }
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Role Title</label>
            <input
              required
              value={newOpp.title}
              onChange={(e) => setNewOpp((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Backend Platform Engineering Intern"
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Location</label>
              <input
                value={newOpp.location}
                onChange={(e) => setNewOpp((p) => ({ ...p, location: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Stipend / CTC</label>
              <input
                value={newOpp.compensation}
                onChange={(e) => setNewOpp((p) => ({ ...p, compensation: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Deadline</label>
              <input
                type="date"
                value={newOpp.deadline}
                onChange={(e) => setNewOpp((p) => ({ ...p, deadline: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Required Skills (comma-separated)
            </label>
            <input
              value={newOpp.required_skills}
              onChange={(e) => setNewOpp((p) => ({ ...p, required_skills: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={newOpp.description}
              onChange={(e) => setNewOpp((p) => ({ ...p, description: e.target.value }))}
              placeholder="Role mission, team context, and expected outcomes..."
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPostModalOpen(false)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              {submitting ? 'Publishing...' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
