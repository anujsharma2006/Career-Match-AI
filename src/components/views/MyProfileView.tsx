import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Camera,
  CheckCircle2,
  Github,
  GraduationCap,
  Linkedin,
  MapPin,
  Phone,
  Plus,
  Save,
  User as UserIcon,
  X,
} from 'lucide-react';
import { api, apiUrl } from '../../lib/api.ts';
import type { User } from '../../types.ts';
import { Badge, SkeletonBlock } from '../ui/Primitives.tsx';

function TagEditor({
  label,
  tags,
  onChange,
  placeholder,
}: {
  label: string;
  tags: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const clean = draft.trim();
    if (!clean || tags.includes(clean)) {
      setDraft('');
      return;
    }
    onChange([...tags, clean]);
    setDraft('');
  };

  return (
    <div className="space-y-2">
      <label className="block text-[12px] font-medium text-[var(--text-secondary)]">{label}</label>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[#6366F1]"
        />
        <button
          type="button"
          onClick={addTag}
          className="px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[12.5px] font-medium inline-flex items-center gap-1 hover:border-[#6366F1]/50"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] bg-[#6366F1]/12 text-[#818CF8] border border-[#6366F1]/25"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(tags.filter((t) => t !== tag))}
                aria-label={`Remove ${tag}`}
                className="hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function MyProfileView({
  user,
  onUserUpdated,
  onToast,
}: {
  user: User;
  onUserUpdated: (user: User) => void;
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || '',
    location: user.location || '',
    linkedin_url: user.linkedin_url || '',
    github_url: user.github_url || '',
    organization: user.organization || '',
    university: user.university || '',
    degree: user.degree || '',
    branch: user.branch || '',
    current_year: user.current_year || '',
    semester: user.semester || '',
    cgpa: user.cgpa !== null && user.cgpa !== undefined ? String(user.cgpa) : '',
    graduation_year:
      user.graduation_year !== null && user.graduation_year !== undefined ? String(user.graduation_year) : '',
    career_interests: user.career_interests || [],
    preferred_roles: user.preferred_roles || [],
    preferred_industries: user.preferred_industries || [],
    preferred_location: user.preferred_location || '',
    career_objective: user.career_objective || '',
  });

  useEffect(() => {
    api
      .get<{ user: User }>('/api/profile')
      .then((res) => {
        const u = res.user;
        onUserUpdated(u);
        setForm({
          name: u.name,
          phone: u.phone || '',
          location: u.location || '',
          linkedin_url: u.linkedin_url || '',
          github_url: u.github_url || '',
          organization: u.organization || '',
          university: u.university || '',
          degree: u.degree || '',
          branch: u.branch || '',
          current_year: u.current_year || '',
          semester: u.semester || '',
          cgpa: u.cgpa !== null && u.cgpa !== undefined ? String(u.cgpa) : '',
          graduation_year:
            u.graduation_year !== null && u.graduation_year !== undefined ? String(u.graduation_year) : '',
          career_interests: u.career_interests || [],
          preferred_roles: u.preferred_roles || [],
          preferred_industries: u.preferred_industries || [],
          preferred_location: u.preferred_location || '',
          career_objective: u.career_objective || '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await api.post<{ user: User }>('/api/profile/photo', fd);
      onUserUpdated(res.user);
      onToast('Profile photo updated!', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Photo upload failed', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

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
      onToast(`Profile saved! (${res.user.profile_completion}% complete)`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-28" />
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header & Completion Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">My Profile</h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] mt-1">
            Manage your personal, academic, and career preferences used by Career Match AI.
          </p>
        </div>
        <Badge tone={user.profile_completion >= 85 ? 'emerald' : 'indigo'}>
          <CheckCircle2 className="w-3.5 h-3.5" />
          {user.profile_completion}% Profile Complete
        </Badge>
      </div>

      {/* Photo & Completion Summary Card */}
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            {user.photo_url ? (
              <img
                src={apiUrl(user.photo_url)}
                alt={user.name}
                className="w-16 h-16 rounded-[14px] object-cover border border-[var(--border-strong)]"
              />
            ) : (
              <div
                className="w-16 h-16 rounded-[14px] flex items-center justify-center text-xl font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
              >
                {user.avatar_initials}
              </div>
            )}
            <label
              title="Upload profile photo"
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#172238] border border-[var(--border-strong)] flex items-center justify-center cursor-pointer hover:border-[#6366F1] transition-colors"
            >
              <Camera className="w-3.5 h-3.5 text-[#60A5FA]" />
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </label>
          </div>
          <div>
            <div className="text-[16px] font-semibold text-[#F8FAFC]">{user.name}</div>
            <div className="text-[12.5px] text-[#94A3B8]">{user.email}</div>
            <div className="text-[11.5px] text-[#60A5FA] mt-0.5">
              {uploadingPhoto ? 'Uploading photo...' : `${form.degree || 'Degree'} · ${form.branch || 'Branch'}`}
            </div>
          </div>
        </div>

        <div className="w-full md:w-72 space-y-2">
          <div className="flex justify-between text-[12px]">
            <span className="text-[#94A3B8]">Profile Completion</span>
            <span className="font-semibold tabular-nums text-[#F8FAFC]">{user.profile_completion}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#070B14] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${user.profile_completion}%`,
                background: 'linear-gradient(90deg, #6366F1 0%, #3B82F6 100%)',
              }}
            />
          </div>
          <p className="text-[11.5px] text-[#94A3B8]">
            Complete academic and career fields improve AI role matching accuracy.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* SECTION 1: PERSONAL INFORMATION */}
        <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
            <UserIcon className="w-4 h-4 text-[#6366F1]" />
            <h2 className="text-[15px] font-semibold text-[#F8FAFC]">Personal Information</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Email Address</label>
              <input
                disabled
                value={user.email}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#070B14] text-[13px] text-[#64748B] cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="w-full pl-8 pr-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Current Location</label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="City, Country"
                  className="w-full pl-8 pr-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">LinkedIn URL</label>
              <div className="relative">
                <Linkedin className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={form.linkedin_url}
                  onChange={(e) => setForm((f) => ({ ...f, linkedin_url: e.target.value }))}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full pl-8 pr-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">GitHub URL</label>
              <div className="relative">
                <Github className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={form.github_url}
                  onChange={(e) => setForm((f) => ({ ...f, github_url: e.target.value }))}
                  placeholder="https://github.com/..."
                  className="w-full pl-8 pr-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: ACADEMIC INFORMATION */}
        <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
            <GraduationCap className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="text-[15px] font-semibold text-[#F8FAFC]">Academic Information</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">College Name</label>
              <input
                value={form.organization}
                onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
                placeholder="e.g., National Institute of Technology"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">University</label>
              <input
                value={form.university}
                onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                placeholder="Affiliating University"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Degree</label>
              <input
                value={form.degree}
                onChange={(e) => setForm((f) => ({ ...f, degree: e.target.value }))}
                placeholder="B.Tech / B.E / MCA"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Branch</label>
              <input
                value={form.branch}
                onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))}
                placeholder="Computer Science"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Current Year</label>
              <input
                value={form.current_year}
                onChange={(e) => setForm((f) => ({ ...f, current_year: e.target.value }))}
                placeholder="4th Year"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Semester</label>
              <input
                value={form.semester}
                onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
                placeholder="7th Semester"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">CGPA (0–10)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={form.cgpa}
                onChange={(e) => setForm((f) => ({ ...f, cgpa: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1">Graduation Year</label>
              <input
                type="number"
                min={2020}
                max={2035}
                value={form.graduation_year}
                onChange={(e) => setForm((f) => ({ ...f, graduation_year: e.target.value }))}
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>
        </section>

        {/* SECTION 3: CAREER INFORMATION */}
        <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[#111827] p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
            <Briefcase className="w-4 h-4 text-[#22D3EE]" />
            <h2 className="text-[15px] font-semibold text-[#F8FAFC]">Career Information</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <TagEditor
              label="Career Interests"
              tags={form.career_interests}
              onChange={(next) => setForm((f) => ({ ...f, career_interests: next }))}
              placeholder="e.g., Distributed Systems, Generative AI"
            />
            <TagEditor
              label="Preferred Job Roles"
              tags={form.preferred_roles}
              onChange={(next) => setForm((f) => ({ ...f, preferred_roles: next }))}
              placeholder="e.g., Full Stack Developer, AI/ML Engineer"
            />
            <TagEditor
              label="Preferred Industries"
              tags={form.preferred_industries}
              onChange={(next) => setForm((f) => ({ ...f, preferred_industries: next }))}
              placeholder="e.g., Cloud SaaS, FinTech, HealthTech"
            />
            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-2">Preferred Work Location</label>
              <input
                value={form.preferred_location}
                onChange={(e) => setForm((f) => ({ ...f, preferred_location: e.target.value }))}
                placeholder="e.g., Bengaluru / Remote / Hybrid"
                className="w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">Career Objective</label>
            <textarea
              rows={3}
              value={form.career_objective}
              onChange={(e) => setForm((f) => ({ ...f, career_objective: e.target.value }))}
              placeholder="Summarize your career goals and the impact you want to build..."
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[#0B1220] text-[13px] text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-[10px] text-[13.5px] font-semibold text-white inline-flex items-center gap-2 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #3B82F6 100%)' }}
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
