import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Moon,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, downloadDocument } from '../../lib/api.ts';
import type { DocumentItem, StudentSkill, User } from '../../types.ts';
import { Badge, Modal, SkeletonBlock } from '../ui/Primitives.tsx';

export function DocumentsView({
  user,
  onToast,
}: {
  user: User;
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [skillQueue, setSkillQueue] = useState<StudentSkill[]>([]);
  const [docType, setDocType] = useState<DocumentItem['doc_type']>('resume');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [extractResult, setExtractResult] = useState<{
    fileName: string;
    detectedSkills: Array<{ name: string; category: string; alreadyAdded: boolean }>;
  } | null>(null);
  const [importingSkills, setImportingSkills] = useState(false);

  const handleExtractSkills = async (docId: number) => {
    try {
      const res = await api.post<{
        fileName: string;
        detectedSkills: Array<{ name: string; category: string; alreadyAdded: boolean }>;
      }>(`/api/documents/${docId}/extract-skills`);
      setExtractResult(res);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to parse resume skills', 'error');
    }
  };

  const handleImportMissingSkills = async () => {
    if (!extractResult) return;
    const toAdd = extractResult.detectedSkills.filter((s) => !s.alreadyAdded);
    if (toAdd.length === 0) {
      setExtractResult(null);
      return;
    }
    setImportingSkills(true);
    let added = 0;
    for (const sk of toAdd) {
      try {
        await api.post('/api/skills', {
          name: sk.name,
          category: sk.category,
          proficiency_level: 'Intermediate',
          experience_duration: 'From Resume',
          description: `Extracted from ${extractResult.fileName}`,
        });
        added += 1;
      } catch {
        // skip duplicates
      }
    }
    setImportingSkills(false);
    setExtractResult(null);
    onToast(`Imported ${added} skill(s) into My Skills as Self-declared!`, 'success');
  };

  const canVerify = user.role === 'institution' || user.role === 'industry';

  const loadDocs = async () => {
    setLoading(true);
    try {
      const [docRes, queueRes] = await Promise.all([
        api.get<{ documents: DocumentItem[] }>('/api/documents'),
        canVerify
          ? api.get<{ queue: StudentSkill[] }>('/api/skills/verification-queue')
          : Promise.resolve({ queue: [] }),
      ]);
      setDocs(docRes.documents);
      setSkillQueue(queueRes.queue);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSkill = async (skillId: number, decision: 'approve' | 'reject') => {
    await api.patch(`/api/skills/${skillId}/review`, { decision });
    onToast(
      decision === 'approve' ? 'Skill certificate verified!' : 'Submission returned to student',
      decision === 'approve' ? 'success' : 'info'
    );
    await loadDocs();
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      onToast('Select a file to upload', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('doc_type', docType);
      fd.append('title', title.trim() || file.name);
      await api.post('/api/documents', fd);
      onToast('Document uploaded securely to vault!', 'success');
      setTitle('');
      setFile(null);
      await loadDocs();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleVerify = async (id: number) => {
    await api.patch(`/api/documents/${id}/verify`);
    onToast('Document verified and stamped!', 'success');
    await loadDocs();
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/api/documents/${id}`);
    onToast('Document removed', 'info');
    await loadDocs();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Secure Document Vault
        </h1>
        <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
          Manage and verify resumes, certificates, internship reports, and academic transcripts.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-3">
          <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Document Type</label>
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as DocumentItem['doc_type'])}
            className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
          >
            <option value="resume">Resume / CV</option>
            <option value="certificate">Certificate</option>
            <option value="internship_report">Internship Report</option>
            <option value="academic_record">Academic Record</option>
          </select>
        </div>
        <div className="md:col-span-4">
          <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Document Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., 2026 Engineering Resume"
            className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">File (max 10 MB)</label>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-[12px] text-[var(--text-secondary)] file:mr-2 file:py-1.5 file:px-3 file:rounded-[8px] file:border-0 file:bg-[var(--bg-elevated)] file:text-[var(--text-primary)] file:text-[12px]"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2 px-3 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center justify-center gap-1.5"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </form>

      {/* Skill Certificate Verification Queue (Institution / Industry Admins) */}
      {canVerify && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Student Skill Certificate Verification Queue
            </h2>
            <Badge tone="amber">{skillQueue.length} pending</Badge>
          </div>
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
            {skillQueue.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[var(--text-muted)]">
                No pending skill certificate verification requests.
              </div>
            ) : (
              skillQueue.map((sk) => (
                <div key={sk.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-semibold text-[var(--text-primary)]">{sk.name}</span>
                      <Badge tone="indigo">{sk.category}</Badge>
                      <Badge tone="amber">Pending review</Badge>
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)]">
                      {sk.student_name} ({sk.student_branch}) · Proficiency: {sk.proficiency_level}
                    </div>
                    {sk.certificate_file_name && (
                      <div className="text-[11.5px] text-[var(--text-muted)]">
                        Certificate: {sk.certificate_title} ({sk.certificate_file_name})
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {sk.certificate_doc_id && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadDocument(
                            `/api/documents/${sk.certificate_doc_id}/download`,
                            sk.certificate_file_name || 'certificate'
                          )
                        }
                        className="px-3 py-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[12px] font-medium inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    )}
                    <button
                      onClick={() => handleReviewSkill(sk.id, 'approve')}
                      className="px-3 py-1.5 rounded-[8px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[12px] font-medium"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleReviewSkill(sk.id, 'reject')}
                      className="px-3 py-1.5 rounded-[8px] bg-rose-500/10 text-rose-400 border border-rose-500/25 text-[12px] font-medium"
                    >
                      Return
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Documents List */}
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
        {docs.length === 0 ? (
          <div className="p-8 text-center text-[13px] text-[var(--text-muted)]">
            No documents uploaded yet.
          </div>
        ) : (
          docs.map((doc) => (
            <div key={doc.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-indigo-500/12 text-indigo-400 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[14px] font-semibold text-[var(--text-primary)] truncate">{doc.title}</span>
                    <Badge tone="slate" className="capitalize">
                      {doc.doc_type.replace('_', ' ')}
                    </Badge>
                    {Boolean(doc.verified) ? (
                      <Badge tone="emerald">
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge tone="amber">Pending Review</Badge>
                    )}
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)] mt-0.5">
                    {doc.owner_name ? `${doc.owner_name} (${doc.owner_branch || doc.owner_role}) · ` : ''}
                    {doc.file_name} · {(doc.file_size / 1024).toFixed(1)} KB
                    {doc.verified_by ? ` · Verified by ${doc.verified_by}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {doc.doc_type === 'resume' && doc.user_id === user.id && (
                  <button
                    onClick={() => handleExtractSkills(doc.id)}
                    className="px-3 py-1.5 rounded-[8px] bg-[#6366F1]/15 text-[#818CF8] border border-[#6366F1]/30 text-[12px] font-medium inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Extract Skills
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => downloadDocument(`/api/documents/${doc.id}/download`, doc.file_name)}
                  className="px-3 py-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[12px] font-medium inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                {canVerify && !Boolean(doc.verified) && (
                  <button
                    onClick={() => handleVerify(doc.id)}
                    className="px-3 py-1.5 rounded-[8px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[12px] font-medium inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify
                  </button>
                )}
                {(doc.user_id === user.id || user.role === 'institution') && (
                  <button
                    onClick={() => handleDelete(doc.id)}
                    aria-label="Delete document"
                    className="p-2 rounded-[8px] text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Extracted Resume Skills Modal */}
      <Modal
        open={Boolean(extractResult)}
        onClose={() => setExtractResult(null)}
        title={`Skills Detected — ${extractResult?.fileName || ''}`}
        subtitle="Review extracted skills before importing into My Skills (added as Self-declared)"
      >
        {extractResult && (
          <div className="space-y-4">
            {extractResult.detectedSkills.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                No recognizable skill keywords were found in this file. Try uploading a plain-text or UTF-8 PDF resume.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {extractResult.detectedSkills.map((sk) => (
                  <Badge key={sk.name} tone={sk.alreadyAdded ? 'slate' : 'indigo'}>
                    {sk.name} · {sk.category} {sk.alreadyAdded ? '(Already added)' : ''}
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtractResult(null)}
                className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
              >
                Close
              </button>
              {extractResult.detectedSkills.some((s) => !s.alreadyAdded) && (
                <button
                  disabled={importingSkills}
                  onClick={handleImportMissingSkills}
                  className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
                >
                  {importingSkills ? 'Importing...' : 'Import Missing Skills'}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function SettingsView({
  user,
  theme,
  onToggleTheme,
  onUserUpdated,
  onToast,
}: {
  user: User;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onUserUpdated: (user: User) => void;
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [form, setForm] = useState({
    name: user.name,
    title: user.title,
    organization: user.organization,
    department: user.department,
    branch: user.branch,
    cgpa: user.cgpa ? String(user.cgpa) : '',
    graduation_year: user.graduation_year ? String(user.graduation_year) : '',
    location: user.location,
    bio: user.bio,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch<{ user: User }>('/api/profile', {
        ...form,
        cgpa: form.cgpa ? Number(form.cgpa) : null,
        graduation_year: form.graduation_year ? Number(form.graduation_year) : null,
      });
      onUserUpdated(res.user);
      onToast('Profile settings saved!', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Account & Workspace Settings
        </h1>
        <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
          Manage your profile identity, academic/industry metadata, and theme appearance.
        </p>
      </div>

      {/* Theme Preference */}
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-[14.5px] font-semibold text-[var(--text-primary)]">Appearance Theme</div>
          <div className="text-[12.5px] text-[var(--text-secondary)]">
            Dark mode is optimized for low-glare clarity; switch anytime to Light mode.
          </div>
        </div>
        <button
          onClick={onToggleTheme}
          className="px-4 py-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-secondary)] text-[13px] font-medium inline-flex items-center gap-2"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-400" />}
          {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
        </button>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSave}
        className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Headline / Title</label>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Institution / Company
            </label>
            <input
              value={form.organization}
              onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Location</label>
            <input
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
            />
          </div>
          {user.role === 'student' && (
            <>
              <div>
                <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Branch</label>
                <input
                  value={form.branch}
                  onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))}
                  className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.cgpa}
                    onChange={(e) => setForm((f) => ({ ...f, cgpa: e.target.value }))}
                    className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Grad Year</label>
                  <input
                    type="number"
                    value={form.graduation_year}
                    onChange={(e) => setForm((f) => ({ ...f, graduation_year: e.target.value }))}
                    className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
                  />
                </div>
              </div>
            </>
          )}
        </div>
        <div>
          <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Bio / Summary</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center gap-2"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
