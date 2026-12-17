import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export function BrandLogo({ compact = false, subtitle = 'AI Career Intelligence' }: { compact?: boolean; subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 border"
        style={{
          background: 'linear-gradient(135deg, rgba(59,130,246,0.95) 0%, rgba(139,92,246,0.95) 100%)',
          borderColor: 'rgba(96,165,250,0.35)',
          boxShadow: '0 4px 18px -4px rgba(59, 130, 246, 0.55)',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="5" stroke="white" strokeWidth="1.9" />
          <circle cx="12" cy="12" r="2" fill="#22D3EE" />
          <path
            d="M4.5 19.5L8.5 15.5M15.5 8.5L19.5 4.5M4.5 4.5L8.5 8.5M15.5 15.5L19.5 19.5"
            stroke="#93C5FD"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-[14px] font-semibold tracking-tight text-[var(--text-primary)]">
            Career Match <span className="text-[#60A5FA]">AI</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-muted)] font-medium">
            {subtitle}
          </div>
        </div>
      )}
    </div>
  );
}

export function CircularProgress({
  value,
  size = 128,
  strokeWidth = 9,
  label = 'Readiness',
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="aicRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#aicRingGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
          {clamped}%
        </span>
        <span className="text-[11px] font-medium text-[var(--text-muted)]">{label}</span>
      </div>
    </div>
  );
}

type BadgeTone = 'indigo' | 'violet' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';

const TONE_MAP: Record<BadgeTone, string> = {
  indigo: 'bg-indigo-500/12 text-indigo-400 border-indigo-500/25',
  violet: 'bg-violet-500/12 text-violet-400 border-violet-500/25',
  cyan: 'bg-cyan-500/12 text-cyan-400 border-cyan-500/25',
  emerald: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
  amber: 'bg-amber-500/12 text-amber-400 border-amber-500/25',
  rose: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
  slate: 'bg-slate-500/12 text-[var(--text-secondary)] border-[var(--border-subtle)]',
};

export function Badge({
  children,
  tone = 'slate',
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'indigo',
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'indigo' | 'emerald' | 'cyan' | 'violet';
}) {
  const iconTone =
    accent === 'emerald'
      ? 'text-emerald-400 bg-emerald-500/10'
      : accent === 'cyan'
        ? 'text-cyan-400 bg-cyan-500/10'
        : accent === 'violet'
          ? 'text-violet-400 bg-violet-500/10'
          : 'text-indigo-400 bg-indigo-500/10';

  return (
    <div className="glass-card-3d rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[12px] font-medium text-[var(--text-secondary)]">{label}</span>
        <span className={`w-7 h-7 rounded-[8px] flex items-center justify-center ${iconTone}`}>
          <Icon className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
        {value}
      </div>
      <div className="text-[12px] text-[var(--text-muted)] mt-1">{hint}</div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={`relative z-10 w-full ${maxWidth} rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl overflow-hidden`}
          >
            <div className="flex items-start justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{title}</h3>
                {subtitle && <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-6 py-5 max-h-[78vh] overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export interface ToastMessage {
  id: string;
  title: string;
  tone: 'success' | 'error' | 'info';
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-lg"
          >
            {t.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : t.tone === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-indigo-400 shrink-0" />
            )}
            <span className="text-[13px] font-medium text-[var(--text-primary)] flex-1">{t.title}</span>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function SkeletonBlock({ className = 'h-24 w-full' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-[12px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] ${className}`}
    />
  );
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic text-[var(--text-secondary)]">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-indigo-400 text-[12px] font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={i} className="text-[14.5px] font-semibold text-[var(--text-primary)] pt-1">
              {renderInline(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('#### ')) {
          return (
            <h5 key={i} className="text-[13px] font-semibold text-indigo-400 pt-1">
              {renderInline(trimmed.slice(5))}
            </h5>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="border-l-2 border-indigo-500 pl-3 py-1 bg-indigo-500/5 rounded-r-[8px] text-[13px] text-[var(--text-primary)]"
            >
              {renderInline(trimmed.slice(2))}
            </blockquote>
          );
        }
        if (trimmed.startsWith('- ') || /^\d+\.\s/.test(trimmed)) {
          const isOrdered = /^\d+\.\s/.test(trimmed);
          const clean = isOrdered ? trimmed.replace(/^\d+\.\s/, '') : trimmed.slice(2);
          const prefix = isOrdered ? trimmed.match(/^\d+\./)?.[0] : '•';
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-indigo-400 font-semibold shrink-0">{prefix}</span>
              <span>{renderInline(clean)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}
