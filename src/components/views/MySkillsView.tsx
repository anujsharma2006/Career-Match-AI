import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Clock,
  FileCheck2,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { ProficiencyLevel, StudentSkill, VerificationStatus } from '../../types.ts';
import { Badge, Modal, SkeletonBlock, StatTile } from '../ui/Primitives.tsx';

const PREDEFINED_CATEGORIES = [
  'Programming Languages',
  'Web Development',
  'App Development',
  'Data Structures and Algorithms',
  'Database Management',
  'Artificial Intelligence and Machine Learning',
  'Generative AI and RAG',
  'Cybersecurity',
  'Cloud Computing',
  'Development Tools',
  'Soft Skills',
];

const PROFICIENCY_LEVELS: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

const VERIFICATION_BADGE_TONE: Record<VerificationStatus, 'slate' | 'indigo' | 'emerald' | 'amber'> = {
  'Self-declared': 'slate',
  'Assessment verified': 'indigo',
  'Certificate verified': 'emerald',
  'Pending review': 'amber',
};

export function MySkillsView({
  onToast,
  onNavigate,
}: {
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [skills, setSkills] = useState<StudentSkill[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [verificationFilter, setVerificationFilter] = useState('All');

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<StudentSkill | null>(null);
  const [useCustomCategory, setUseCustomCategory] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: PREDEFINED_CATEGORIES[0],
    customCategory: '',
    proficiency_level: 'Intermediate' as ProficiencyLevel,
    experience_duration: '6 months',
    description: '',
  });
  const [saving, setSaving] = useState(false);

  // Certificate Verification Upload Modal
  const [verifyTarget, setVerifyTarget] = useState<StudentSkill | null>(null);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certFile, setCertFile] = useState<File | null>(null);
  const [uploadingCert, setUploadingCert] = useState(false);

  // Per-Skill Quiz Verification Modal
  const [quizTarget, setQuizTarget] = useState<StudentSkill | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<Array<{ id: string; question: string; options: string[] }>>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const openSkillQuiz = async (sk: StudentSkill) => {
    try {
      const res = await api.get<{ questions: Array<{ id: string; question: string; options: string[] }> }>(
        `/api/skills/${sk.id}/quiz`
      );
      setQuizQuestions(res.questions);
      setQuizAnswers({});
      setQuizTarget(sk);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to load skill quiz', 'error');
    }
  };

  const handleSubmitSkillQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTarget) return;
    setSubmittingQuiz(true);
    try {
      const res = await api.post<{ passed: boolean; scorePercent: number; correctCount: number; total: number }>(
        `/api/skills/${quizTarget.id}/verify-quiz`,
        { answers: quizAnswers }
      );
      if (res.passed) {
        onToast(
          `Passed (${res.correctCount}/${res.total})! "${quizTarget.name}" is now Assessment verified.`,
          'success'
        );
      } else {
        onToast(
          `Scored ${res.correctCount}/${res.total} (${res.scorePercent}%). Need at least 2/3 to verify.`,
          'info'
        );
      }
      setQuizTarget(null);
      await loadSkills();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to grade quiz', 'error');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const loadSkills = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ skills: StudentSkill[] }>('/api/skills');
      setSkills(res.skills);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const allCategories = useMemo(() => {
    const set = new Set<string>(PREDEFINED_CATEGORIES);
    skills.forEach((s) => set.add(s.category));
    return ['All', ...Array.from(set)];
  }, [skills]);

  const filtered = useMemo(() => {
    return skills.filter((sk) => {
      if (categoryFilter !== 'All' && sk.category !== categoryFilter) return false;
      if (verificationFilter !== 'All' && sk.verification_status !== verificationFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          sk.name.toLowerCase().includes(q) ||
          sk.category.toLowerCase().includes(q) ||
          sk.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [skills, categoryFilter, verificationFilter, search]);

  const openAddModal = () => {
    setEditingSkill(null);
    setUseCustomCategory(false);
    setForm({
      name: '',
      category: PREDEFINED_CATEGORIES[0],
      customCategory: '',
      proficiency_level: 'Intermediate',
      experience_duration: '6 months',
      description: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (sk: StudentSkill) => {
    const isPredefined = PREDEFINED_CATEGORIES.includes(sk.category);
    setEditingSkill(sk);
    setUseCustomCategory(!isPredefined);
    setForm({
      name: sk.name,
      category: isPredefined ? sk.category : PREDEFINED_CATEGORIES[0],
      customCategory: isPredefined ? '' : sk.category,
      proficiency_level: sk.proficiency_level,
      experience_duration: sk.experience_duration,
      description: sk.description,
    });
    setModalOpen(true);
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCategory = useCustomCategory ? form.customCategory.trim() : form.category;
    if (!form.name.trim() || !resolvedCategory) {
      onToast('Skill name and category are required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingSkill) {
        await api.patch(`/api/skills/${editingSkill.id}`, {
          name: form.name.trim(),
          category: resolvedCategory,
          proficiency_level: form.proficiency_level,
          experience_duration: form.experience_duration.trim(),
          description: form.description.trim(),
        });
        onToast(`Updated "${form.name.trim()}"`, 'success');
      } else {
        await api.post('/api/skills', {
          name: form.name.trim(),
          category: resolvedCategory,
          proficiency_level: form.proficiency_level,
          experience_duration: form.experience_duration.trim(),
          description: form.description.trim(),
        });
        onToast(`Added "${form.name.trim()}" as Self-declared`, 'success');
      }
      setModalOpen(false);
      await loadSkills();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save skill', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sk: StudentSkill) => {
    try {
      await api.delete(`/api/skills/${sk.id}`);
      onToast(`Removed "${sk.name}"`, 'info');
      await loadSkills();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete skill', 'error');
    }
  };

  const handleSubmitCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyTarget || !certFile) {
      onToast('Select a certificate file first', 'error');
      return;
    }
    setUploadingCert(true);
    try {
      const fd = new FormData();
      fd.append('file', certFile);
      fd.append('title', certTitle.trim() || `${verifyTarget.name} Certificate`);
      fd.append('issuer', certIssuer.trim() || 'External Provider');
      await api.post(`/api/skills/${verifyTarget.id}/submit-certificate`, fd);
      onToast(`Certificate submitted for "${verifyTarget.name}" (Pending review)`, 'success');
      setVerifyTarget(null);
      setCertTitle('');
      setCertIssuer('');
      setCertFile(null);
      await loadSkills();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Certificate upload failed', 'error');
    } finally {
      setUploadingCert(false);
    }
  };

  const totalCount = skills.length;
  const verifiedCount = skills.filter(
    (s) => s.verification_status === 'Assessment verified' || s.verification_status === 'Certificate verified'
  ).length;
  const pendingCount = skills.filter((s) => s.verification_status === 'Pending review').length;
  const gapCount = skills.filter((s) => s.proficiency_score < 70).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-24" />
        </div>
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            My Skills & Verification
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Add technical or soft skills, verify proficiency via assessments or certificates, and track progress.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => onNavigate('assessment')}
            className="px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#111827] hover:border-[#6366F1]/50 text-[12.5px] font-medium inline-flex items-center gap-2"
          >
            <Target className="w-3.5 h-3.5 text-[#6366F1]" />
            Verify via Assessment
          </button>
          <button
            onClick={openAddModal}
            className="px-4 py-2 rounded-[10px] text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
          >
            <Plus className="w-4 h-4" />
            Add Skill
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total Skills" value={totalCount} hint="Across all categories" icon={Award} accent="indigo" />
        <StatTile
          label="Verified Skills"
          value={verifiedCount}
          hint="Assessment or certificate verified"
          icon={ShieldCheck}
          accent="emerald"
        />
        <StatTile label="Pending Review" value={pendingCount} hint="Certificate submissions" icon={Clock} accent="cyan" />
        <StatTile
          label="Needs Improvement"
          value={gapCount}
          hint="Below target proficiency"
          icon={ShieldAlert}
          accent="violet"
        />
      </div>

      {/* Search & Filters */}
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills by name, category, or description (e.g. C++, Python, RAG)..."
            className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
          />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[12.5px] text-[#F8FAFC]"
          >
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>
          <select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[12.5px] text-[#F8FAFC]"
          >
            <option value="All">All Verification Statuses</option>
            <option value="Self-declared">Self-declared</option>
            <option value="Assessment verified">Assessment verified</option>
            <option value="Certificate verified">Certificate verified</option>
            <option value="Pending review">Pending review</option>
          </select>
        </div>
      </div>

      {/* Skill Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[var(--border-subtle)] bg-[#111827] p-12 text-center space-y-3">
          <Award className="w-9 h-9 text-[#6366F1] mx-auto" />
          <h3 className="text-[16px] font-semibold text-[#F8FAFC]">
            {skills.length === 0 ? 'No skills added yet' : 'No skills match your filters'}
          </h3>
          <p className="text-[13px] text-[#94A3B8] max-w-md mx-auto">
            {skills.length === 0
              ? 'Start building your skill inventory by adding languages, frameworks, tools, and soft skills.'
              : 'Try clearing the search query or switching the category filter.'}
          </p>
          <button
            onClick={openAddModal}
            className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center gap-1.5"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
          >
            <Plus className="w-4 h-4" />
            Add Your First Skill
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((sk) => (
            <motion.div
              key={sk.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-5 flex flex-col justify-between gap-4 hover:border-[#6366F1]/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[15.5px] font-semibold text-[#F8FAFC]">{sk.name}</h3>
                    <div className="text-[11.5px] text-[#94A3B8] mt-0.5">{sk.category}</div>
                  </div>
                  <Badge tone={VERIFICATION_BADGE_TONE[sk.verification_status] || 'slate'}>
                    {sk.verification_status === 'Certificate verified' || sk.verification_status === 'Assessment verified' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : null}
                    {sk.verification_status}
                  </Badge>
                </div>

                {/* Proficiency Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="font-medium text-[#60A5FA]">{sk.proficiency_level}</span>
                    <span className="text-[#94A3B8] tabular-nums">
                      {sk.proficiency_score}% · {sk.experience_duration || 'Self-paced'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#070B14] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${sk.proficiency_score}%`,
                        background:
                          sk.proficiency_level === 'Expert' || sk.proficiency_level === 'Advanced'
                            ? 'linear-gradient(90deg, #6366F1, #22D3EE)'
                            : 'linear-gradient(90deg, #3B82F6, #6366F1)',
                      }}
                    />
                  </div>
                </div>

                {sk.description && (
                  <p className="text-[12.5px] text-[#94A3B8] leading-relaxed line-clamp-2">{sk.description}</p>
                )}

                {sk.verification_note && (
                  <div className="text-[11.5px] text-[#60A5FA] bg-[#0B1220] border border-[var(--border-subtle)] rounded-[8px] px-2.5 py-1.5">
                    {sk.verification_note}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11.5px]">
                <span className="text-[#64748B]">Added {sk.date_added?.slice(0, 10)}</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {sk.verification_status === 'Self-declared' && (
                    <>
                      <button
                        onClick={() => openSkillQuiz(sk)}
                        className="px-2.5 py-1 rounded-[8px] bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 font-medium inline-flex items-center gap-1 hover:bg-[#3B82F6]/25"
                      >
                        <Target className="w-3 h-3" />
                        Quiz
                      </button>
                      <button
                        onClick={() => {
                          setVerifyTarget(sk);
                          setCertTitle(`${sk.name} Verification Certificate`);
                        }}
                        className="px-2.5 py-1 rounded-[8px] bg-[#6366F1]/15 text-[#818CF8] border border-[#6366F1]/30 font-medium inline-flex items-center gap-1 hover:bg-[#6366F1]/25"
                      >
                        <FileCheck2 className="w-3 h-3" />
                        Cert
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => openEditModal(sk)}
                    aria-label={`Edit ${sk.name}`}
                    className="p-1.5 rounded-[8px] text-[#94A3B8] hover:text-white hover:bg-[#172238]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(sk)}
                    aria-label={`Delete ${sk.name}`}
                    className="p-1.5 rounded-[8px] text-[#94A3B8] hover:text-rose-400 hover:bg-[#172238]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add / Edit Skill Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSkill ? `Edit Skill — ${editingSkill.name}` : 'Add New Skill'}
        subtitle={
          editingSkill
            ? 'Update proficiency or experience details'
            : 'Manually added skills start as Self-declared until verified by assessment or certificate'
        }
      >
        <form onSubmit={handleSaveSkill} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Skill Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., C++, Python, RAG, React, Docker"
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[12px] font-medium text-[#94A3B8]">Category</label>
              <button
                type="button"
                onClick={() => setUseCustomCategory((v) => !v)}
                className="text-[11.5px] text-[#60A5FA] hover:underline"
              >
                {useCustomCategory ? 'Choose predefined category' : '+ Use custom category'}
              </button>
            </div>
            {useCustomCategory ? (
              <input
                required
                value={form.customCategory}
                onChange={(e) => setForm((f) => ({ ...f, customCategory: e.target.value }))}
                placeholder="e.g., Robotics, Embedded Firmware, Product Design"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
              />
            ) : (
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
              >
                {PREDEFINED_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Proficiency Level</label>
              <select
                value={form.proficiency_level}
                onChange={(e) => setForm((f) => ({ ...f, proficiency_level: e.target.value as ProficiencyLevel }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
              >
                {PROFICIENCY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Experience Duration</label>
              <input
                value={form.experience_duration}
                onChange={(e) => setForm((f) => ({ ...f, experience_duration: e.target.value }))}
                placeholder="e.g., 1.5 years, 6 months"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Description / Practical Usage</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe projects, coursework, or systems built with this skill..."
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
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
              disabled={saving}
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
            >
              {saving ? 'Saving...' : editingSkill ? 'Save Changes' : 'Add Skill'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Certificate Verification Upload Modal */}
      <Modal
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        title={`Verify Skill — ${verifyTarget?.name || ''}`}
        subtitle="Upload an official certificate for institutional review"
      >
        <form onSubmit={handleSubmitCertificate} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Certificate Title</label>
            <input
              required
              value={certTitle}
              onChange={(e) => setCertTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Issuing Organization</label>
            <input
              required
              value={certIssuer}
              onChange={(e) => setCertIssuer(e.target.value)}
              placeholder="e.g., Coursera, AWS, NPTEL, LinearCloud"
              className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Certificate File (PDF, PNG, TXT)</label>
            <input
              type="file"
              required
              onChange={(e) => setCertFile(e.target.files?.[0] ?? null)}
              className="w-full text-[12px] text-[#94A3B8] file:mr-3 file:py-1.5 file:px-3 file:rounded-[8px] file:border-0 file:bg-[#172238] file:text-[#F8FAFC]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setVerifyTarget(null)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploadingCert}
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white inline-flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
            >
              <Upload className="w-3.5 h-3.5" />
              {uploadingCert ? 'Submitting...' : 'Submit for Review'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Per-Skill Quiz Verification Modal */}
      <Modal
        open={Boolean(quizTarget)}
        onClose={() => setQuizTarget(null)}
        title={`Skill Verification Quiz — ${quizTarget?.name || ''}`}
        subtitle="Answer at least 2 of 3 questions correctly to earn Assessment verified status"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmitSkillQuiz} className="space-y-5">
          {quizQuestions.map((q, idx) => (
            <div key={q.id} className="p-4 rounded-[12px] border border-[var(--border-subtle)] bg-[#0B1220] space-y-2.5">
              <div className="text-[13.5px] font-medium text-[#F8FAFC]">
                {idx + 1}. {q.question}
              </div>
              <div className="space-y-1.5">
                {q.options.map((opt, optIdx) => {
                  const chosen = quizAnswers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`w-full text-left px-3 py-2 rounded-[8px] border text-[12.5px] transition-colors ${
                        chosen
                          ? 'border-[#6366F1] bg-[#6366F1]/15 text-[#F8FAFC]'
                          : 'border-[var(--border-subtle)] bg-[#111827] text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuizTarget(null)}
              className="px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingQuiz || Object.keys(quizAnswers).length < quizQuestions.length}
              className="px-4 py-2 rounded-[10px] text-[13px] font-semibold text-white disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
            >
              {submittingQuiz ? 'Grading...' : 'Submit & Verify Skill'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
