import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderGit2,
  GraduationCap,
  MapPin,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  Trophy,
} from 'lucide-react';
import { api, downloadDocument } from '../../lib/api.ts';
import type { Assessment, DocumentItem, PortfolioItem, User } from '../../types.ts';
import { Badge, Modal, SkeletonBlock } from '../ui/Primitives.tsx';

export function PortfolioView({
  onToast,
}: {
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [publicPreview, setPublicPreview] = useState(false);
  const [student, setStudent] = useState<User | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    kind: 'project' as 'skill' | 'certification' | 'project' | 'internship' | 'achievement',
    title: '',
    issuer_or_org: '',
    date_label: 'Dec 2026',
    description: '',
    tech_stack: 'TypeScript, React, Node.js',
    credential_url: '',
  });

  const loadPortfolio = async () => {
    setLoading(true);
    try {
      const res = await api.get<{
        student: User;
        assessment: Assessment | null;
        items: PortfolioItem[];
        documents: DocumentItem[];
      }>('/api/portfolio');
      setStudent(res.student);
      setAssessment(res.assessment);
      setItems(res.items);
      setDocs(res.documents);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolio();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/portfolio', {
        ...form,
        tech_stack: form.tech_stack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onToast('Portfolio entry added!', 'success');
      setAddOpen(false);
      setForm((f) => ({ ...f, title: '', description: '', credential_url: '' }));
      await loadPortfolio();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to add item', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/api/portfolio/${id}`);
    onToast('Portfolio entry removed', 'info');
    await loadPortfolio();
  };

  if (loading || !student) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-36" />
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  const projects = items.filter((i) => i.kind === 'project');
  const certifications = items.filter((i) => i.kind === 'certification');
  const internships = items.filter((i) => i.kind === 'internship');
  const achievements = items.filter((i) => i.kind === 'achievement');
  const resumes = docs.filter((d) => d.doc_type === 'resume');

  const renderSection = (
    title: string,
    icon: React.ComponentType<{ className?: string }>,
    list: PortfolioItem[]
  ) => {
    const Icon = icon;
    return (
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-indigo-400" />
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">{title}</h2>
          <span className="text-[12px] text-[var(--text-muted)]">({list.length})</span>
        </div>
        {list.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[var(--border-subtle)] p-5 text-[12.5px] text-[var(--text-muted)]">
            No {title.toLowerCase()} added yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {list.map((item) => (
              <div
                key={item.id}
                className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">{item.title}</h3>
                      {item.verified && (
                        <Badge tone="emerald">
                          <ShieldCheck className="w-3 h-3" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                      {item.issuer_or_org} · {item.date_label}
                    </div>
                  </div>
                  {!publicPreview && (
                    <button
                      onClick={() => handleDelete(item.id)}
                      aria-label="Remove item"
                      className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">{item.description}</p>
                {item.tech_stack.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {item.tech_stack.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-[6px] text-[11px] bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {item.verified_by && (
                  <div className="text-[11px] text-emerald-400/90">Verified by {item.verified_by}</div>
                )}
                {item.credential_url && item.credential_url.startsWith('http') && (
                  <a
                    href={item.credential_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] text-indigo-400 hover:underline"
                  >
                    View Artifact <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-8">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Digital Portfolio
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Verified skills, projects, certifications, internships, and resume shared with recruiters.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setPublicPreview((p) => !p)}
            className={`px-3.5 py-2 rounded-[10px] border text-[12.5px] font-medium flex items-center gap-2 transition-colors ${
              publicPreview
                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {publicPreview ? 'Exit Public Preview' : 'Public Portfolio Preview'}
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[12.5px] font-medium flex items-center gap-2"
          >
            <Printer className="w-3.5 h-3.5" />
            Export PDF
          </button>
          {!publicPreview && (
            <button
              onClick={() => setAddOpen(true)}
              className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              <Plus className="w-4 h-4" />
              Add Entry
            </button>
          )}
        </div>
      </div>

      {/* Portfolio Profile Header */}
      <div className="rounded-[16px] border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div
              className="w-16 h-16 rounded-[14px] flex items-center justify-center text-xl font-bold text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              {student.avatar_initials}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-semibold text-[var(--text-primary)]">{student.name}</h2>
                {assessment && <Badge tone="indigo">{assessment.overallReadiness}% Industry Readiness</Badge>}
                <Badge tone="emerald">Verified Student Profile</Badge>
              </div>
              <p className="text-[13.5px] text-indigo-400 font-medium">{student.title}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {student.organization} · {student.branch}
                </span>
                {student.cgpa && <span>CGPA: {student.cgpa.toFixed(2)}</span>}
                {student.graduation_year && <span>Class of {student.graduation_year}</span>}
                {student.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {student.location}
                  </span>
                )}
              </div>
              {student.bio && <p className="text-[13px] text-[var(--text-secondary)] max-w-2xl pt-1">{student.bio}</p>}
            </div>
          </div>
        </div>

        {/* Verified Skills */}
        {assessment && (
          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
            <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
              Verified Technical & Soft Skills
            </div>
            <div className="flex flex-wrap gap-2">
              {assessment.strengths.map((st) => (
                <span
                  key={st.skill}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {st.skill}
                  <span className="text-[11px] text-indigo-400 tabular-nums">{st.score}%</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Portfolio Sections */}
      {renderSection('Projects', FolderGit2, projects)}
      {renderSection('Internship Experience', Briefcase, internships)}
      {renderSection('Certifications', Award, certifications)}
      {renderSection('Achievements', Trophy, achievements)}

      {/* Resume Preview Section */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-400" />
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Resume & Academic Documents</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resumes.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[var(--border-subtle)] p-5 text-[12.5px] text-[var(--text-muted)]">
              Upload your resume in Documents to enable instant recruiter download.
            </div>
          ) : (
            resumes.map((doc) => (
              <div
                key={doc.id}
                className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">{doc.title}</span>
                    {Boolean(doc.verified) && <Badge tone="emerald">Verified</Badge>}
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)] mt-0.5 truncate">{doc.file_name}</div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadDocument(`/api/documents/${doc.id}/download`, doc.file_name)}
                  className="px-3 py-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-indigo-500/40 text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Portfolio Credential"
        subtitle="Showcase projects, certifications, internships, or awards"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Category</label>
              <select
                value={form.kind}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    kind: e.target.value as 'skill' | 'certification' | 'project' | 'internship' | 'achievement',
                  }))
                }
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
              >
                <option value="project">Project</option>
                <option value="certification">Certification</option>
                <option value="internship">Internship Experience</option>
                <option value="achievement">Achievement</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Date / Period</label>
              <input
                value={form.date_label}
                onChange={(e) => setForm((f) => ({ ...f, date_label: e.target.value }))}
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
              placeholder="e.g., Distributed Cache Visualizer"
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Organization / Issuer
            </label>
            <input
              required
              value={form.issuer_or_org}
              onChange={(e) => setForm((f) => ({ ...f, issuer_or_org: e.target.value }))}
              placeholder="e.g., NIT Capstone / AWS"
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Tech Stack / Tags (comma-separated)
            </label>
            <input
              value={form.tech_stack}
              onChange={(e) => setForm((f) => ({ ...f, tech_stack: e.target.value }))}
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
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Repository or Credential URL (optional)
            </label>
            <input
              value={form.credential_url}
              onChange={(e) => setForm((f) => ({ ...f, credential_url: e.target.value }))}
              placeholder="https://github.com/..."
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
            >
              Save to Portfolio
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
