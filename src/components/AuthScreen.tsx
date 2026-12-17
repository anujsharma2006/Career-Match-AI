import React, { Suspense, lazy, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Landmark,
  Moon,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { User, UserRole } from '../types.ts';
import { BrandLogo, Modal } from './ui/Primitives.tsx';
import { Safe3DContainer, StaticNeuralFallback, useWebGLAndMotion } from './three/WebGLGuard.tsx';

const NeuralSphereScene = lazy(() => import('./three/NeuralSphereScene.tsx'));

const DEMO_ROLES: Array<{
  role: UserRole;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { role: 'student', label: 'Student', icon: GraduationCap },
  { role: 'academician', label: 'Academician', icon: BookOpen },
  { role: 'industry', label: 'Industry', icon: Building2 },
  { role: 'institution', label: 'Institution', icon: Landmark },
];

const FLOATING_PANELS = [
  { label: 'Skill Analysis', metric: '92% Precision', pos: 'top-6 left-4', icon: Target, delay: 0 },
  { label: 'Career Match', metric: 'AI Role Fit', pos: 'top-14 right-4', icon: Sparkles, delay: 0.35 },
  { label: 'AI Recommendations', metric: 'Live Roadmap', pos: 'bottom-20 left-4', icon: Sparkles, delay: 0.7 },
  { label: 'Industry Opportunities', metric: 'Verified Roles', pos: 'bottom-12 right-4', icon: Briefcase, delay: 1.05 },
];

export function AuthScreen({
  initialMode = 'login',
  onAuthenticated,
  onBackToLanding,
  theme,
  onToggleTheme,
}: {
  initialMode?: 'login' | 'register';
  onAuthenticated: (user: User) => void;
  onBackToLanding?: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('student@aic.edu');
  const [password, setPassword] = useState('Demo@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [organization, setOrganization] = useState('');
  const [branch, setBranch] = useState('Computer Science & Engineering');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { isMobile } = useWebGLAndMotion();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.post<{ user: User }>('/api/auth/login', { email, password });
        onAuthenticated(res.user);
      } else {
        const res = await api.post<{ user: User }>('/api/auth/register', {
          name,
          email,
          password,
          role,
          organization,
          branch,
        });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoRole: UserRole) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ user: User }>('/api/auth/demo', { role: demoRole });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to launch demo workspace');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
      {/* LEFT SIDE — 3D VISUAL EXPERIENCE */}
      <div className="lg:col-span-6 xl:col-span-7 relative flex flex-col justify-between p-6 sm:p-10 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[#070B14] text-[#F8FAFC] overflow-hidden">
        {/* Soft volumetric backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 48% 42%, rgba(59,130,246,0.22), rgba(139,92,246,0.12) 45%, rgba(7,11,20,0.98) 78%)',
          }}
        />

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between">
          {onBackToLanding ? (
            <button
              onClick={onBackToLanding}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-[#94A3B8] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Overview
            </button>
          ) : (
            <BrandLogo subtitle="Your Skills. Your Future." />
          )}
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-blue-500/25 bg-blue-500/10 text-[11.5px] font-medium text-[#60A5FA]">
            <Sparkles className="w-3 h-3" />
            Neural Career Engine v2.0
          </span>
        </div>

        {/* Center 3D Neural Sphere + Floating Glass Panels */}
        <div className="relative z-10 my-4 h-[260px] sm:h-[380px] lg:h-[430px] w-full">
          {isMobile ? (
            <StaticNeuralFallback label="Career Match AI" />
          ) : (
            <Safe3DContainer fallback={<StaticNeuralFallback label="Career Match AI" />}>
              <Suspense fallback={<StaticNeuralFallback label="Initializing 3D Core" />}>
                <NeuralSphereScene compact={false} interactive />
              </Suspense>
            </Safe3DContainer>
          )}

          {/* Floating glass panels (never block pointer interactions) */}
          {FLOATING_PANELS.map((panel) => {
            const Icon = panel.icon;
            return (
              <motion.div
                key={panel.label}
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut', delay: panel.delay }}
                className={`pointer-events-none hidden sm:flex items-center gap-2.5 absolute ${panel.pos} px-3 py-2 rounded-[12px] border border-blue-400/20 bg-[#111A2B]/75 backdrop-blur-md shadow-xl`}
              >
                <span className="w-7 h-7 rounded-[8px] bg-blue-500/15 text-[#60A5FA] flex items-center justify-center">
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div>
                  <div className="text-[11.5px] font-semibold text-[#F8FAFC]">{panel.label}</div>
                  <div className="text-[10.5px] text-[#22D3EE]">{panel.metric}</div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Headline */}
        <div className="relative z-10 max-w-xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Where Skills Meet Opportunities
          </h2>
          <p className="text-[13.5px] sm:text-[14.5px] text-[#94A3B8] leading-relaxed">
            Discover your strengths, unlock career opportunities, and build a future aligned with your potential.
          </p>
        </div>
      </div>

      {/* RIGHT SIDE — GLASSMORPHISM LOGIN / REGISTER PANEL */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 relative">
        <div className="flex items-center justify-between">
          <BrandLogo subtitle="Career Match AI" />
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md mx-auto my-8 space-y-6"
        >
          <div
            className="glass-panel rounded-[18px] p-6 sm:p-8 space-y-6"
            style={{ boxShadow: 'var(--shadow-card), var(--shadow-glow-blue)' }}
          >
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
              </h1>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {mode === 'login'
                  ? 'Sign in to Career Match AI to access your intelligence workspace.'
                  : 'Join Career Match AI as a student, academician, industry or institution.'}
              </p>
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-[10px] border border-rose-500/35 bg-rose-500/10 text-rose-400 text-[12.5px]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                      Full Name
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Ananya Deshmukh"
                      className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13.5px] text-[var(--text-primary)] focus:outline-none focus:border-[#3B82F6] transition-colors"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                        Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[#3B82F6]"
                      >
                        <option value="student">Student</option>
                        <option value="academician">Academician</option>
                        <option value="industry">Industry</option>
                        <option value="institution">Institution</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                        Organization
                      </label>
                      <input
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="University / Company"
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[#3B82F6]"
                      />
                    </div>
                  </div>
                  {role === 'student' && (
                    <div>
                      <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                        Branch / Discipline
                      </label>
                      <input
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[#3B82F6]"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@institution.edu"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13.5px] text-[var(--text-primary)] focus:outline-none focus:border-[#3B82F6] transition-colors"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13.5px] text-[var(--text-primary)] focus:outline-none focus:border-[#3B82F6] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'login' && (
                <div className="flex items-center justify-between text-[12.5px]">
                  <label className="inline-flex items-center gap-2 text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded accent-[#3B82F6]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-[#60A5FA] hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-[10px] text-[13.5px] font-semibold text-white transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-blue-500/20"
                style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)' }}
              >
                {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center text-[12.5px] text-[var(--text-secondary)] pt-1 border-t border-[var(--border-subtle)]">
              {mode === 'login' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                    }}
                    className="text-[#60A5FA] hover:underline font-semibold"
                  >
                    Register now
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="text-[#60A5FA] hover:underline font-semibold"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Instant Demo Role Access */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] text-center">
              Quick Demo Workspace Access (Password: Demo@2026)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(item.role)}
                    className="px-2.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[#3B82F6]/50 hover:bg-[var(--bg-elevated)] text-[12px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#60A5FA]" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>

        <div className="text-center text-[11.5px] text-[var(--text-muted)]">
          Career Match AI · Your Skills. Your Future. Your Career.
        </div>
      </div>

      {/* Forgot Password Helper Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Recovery"
        subtitle="Career Match AI credential assistance"
      >
        <div className="space-y-3 text-[13px] text-[var(--text-secondary)]">
          <p>
            Institutional accounts managed via campus SSO can be reset through your university IT / Placement Cell administrator.
          </p>
          <div className="p-3.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1">
            <div className="font-semibold text-[var(--text-primary)]">Preset Demo Credentials</div>
            <div>Student: <code className="text-[#60A5FA]">student@aic.edu</code></div>
            <div>Academician: <code className="text-[#60A5FA]">faculty@aic.edu</code></div>
            <div>Industry: <code className="text-[#60A5FA]">industry@aic.edu</code></div>
            <div>Institution: <code className="text-[#60A5FA]">institution@aic.edu</code></div>
            <div>Password: <code className="text-emerald-400">Demo@2026</code></div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
