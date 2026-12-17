import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Target,
  Sparkles,
  Briefcase,
  Building2,
  BookOpen,
  FolderKanban,
  Users,
  Bot,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  HelpCircle,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  Menu,
  X,
  FileText,
  BarChart3,
  ShieldCheck,
  GraduationCap,
  User as UserIcon,
  Award,
  GitCompareArrows,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { NotificationItem, User, UserRole } from '../types.ts';
import { Badge, BrandLogo, Modal } from './ui/Primitives.tsx';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function getNavForRole(role: UserRole): NavItem[] {
  if (role === 'student') {
    return [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'profile', label: 'My Profile', icon: UserIcon },
      { id: 'skills', label: 'My Skills', icon: Award },
      { id: 'assessment', label: 'Skill Assessment', icon: Target },
      { id: 'skill-gap', label: 'AI Skill Gap Analysis', icon: GitCompareArrows },
      { id: 'recommendations', label: 'Career Recommendations', icon: Sparkles },
      { id: 'internships', label: 'Internships', icon: Briefcase },
      { id: 'placements', label: 'Placements', icon: Building2 },
      { id: 'programs', label: 'Learning Programs', icon: BookOpen },
      { id: 'portfolio', label: 'My Portfolio', icon: FolderKanban },
      { id: 'collaboration', label: 'Collaboration', icon: Users },
      { id: 'assistant', label: 'AI Career Assistant', icon: Bot },
      { id: 'documents', label: 'Documents', icon: FileText },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];
  }
  if (role === 'academician') {
    return [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'faculty-programs', label: 'Faculty & FDPs', icon: GraduationCap },
      { id: 'collaboration', label: 'Collaboration', icon: Users },
      { id: 'programs', label: 'Learning Programs', icon: BookOpen },
      { id: 'assistant', label: 'AI Career Assistant', icon: Bot },
      { id: 'documents', label: 'Documents', icon: FileText },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];
  }
  if (role === 'industry') {
    return [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'candidates', label: 'Candidates & Pipeline', icon: Users },
      { id: 'internships', label: 'Internships & Projects', icon: Briefcase },
      { id: 'placements', label: 'Placements', icon: Building2 },
      { id: 'programs', label: 'Learning Programs', icon: BookOpen },
      { id: 'faculty-programs', label: 'Faculty Partnerships', icon: GraduationCap },
      { id: 'collaboration', label: 'Collaboration', icon: Sparkles },
      { id: 'assistant', label: 'AI Assistant', icon: Bot },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];
  }
  return [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'analytics', label: 'Institution Analytics', icon: BarChart3 },
    { id: 'placements', label: 'Placements & Internships', icon: Building2 },
    { id: 'documents', label: 'Verification & Docs', icon: ShieldCheck },
    { id: 'faculty-programs', label: 'Faculty & FDPs', icon: GraduationCap },
    { id: 'collaboration', label: 'Collaboration', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];
}

const ROLE_LABEL: Record<UserRole, string> = {
  student: 'Student Workspace',
  academician: 'Academician Portal',
  industry: 'Industry Partner',
  institution: 'Institution Admin',
};

export function LayoutShell({
  user,
  activeTab,
  onSelectTab,
  onLogout,
  onSwitchRole,
  theme,
  onToggleTheme,
  children,
}: {
  user: User;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onLogout: () => void;
  onSwitchRole: (role: UserRole) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ id: number; title: string; subtitle: string; category: string; tab: string }>
  >([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const navItems = getNavForRole(user.role);
  const activeNav = navItems.find((n) => n.id === activeTab) ?? navItems[0];

  useEffect(() => {
    api
      .get<{ notifications: NotificationItem[] }>('/api/notifications')
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
  }, [activeTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const el = document.getElementById('aic-global-search');
        el?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get<{ results: Array<{ id: number; title: string; subtitle: string; category: string; tab: string }> }>(
          `/api/search?q=${encodeURIComponent(searchQuery)}`
        )
        .then((res) => {
          setSearchResults(res.results);
          setSearchOpen(true);
        })
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    await api.post('/api/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: 1 })));
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-[var(--border-subtle)] shrink-0">
        <BrandLogo compact={collapsed && !isMobile} />
        {!isMobile ? (
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        ) : (
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                setMobileOpen(false);
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`relative w-full flex items-center gap-3 px-3 py-2 rounded-[10px] text-[13px] font-medium transition-all ${
                active
                  ? 'bg-blue-500/12 text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
              }`}
            >
              {active && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full"
                  style={{ backgroundColor: '#3B82F6' }}
                />
              )}
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#60A5FA]' : ''}`} />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile Card */}
      <div className="p-2.5 border-t border-[var(--border-subtle)] shrink-0">
        <div
          className={`flex items-center gap-2.5 p-2 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
        >
          <div
            className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[12px] font-semibold text-white shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            {user.avatar_initials || 'AC'}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">{user.name}</div>
              <div className="text-[11px] text-[var(--text-muted)] truncate capitalize">{user.role}</div>
            </div>
          )}
          {(!collapsed || isMobile) && (
            <button
              onClick={onLogout}
              title="Sign out"
              className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-rose-400 hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-10 w-[256px] bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] h-full"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/85 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-1.5 rounded-[8px] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-[12.5px] truncate">
              <span className="text-[var(--text-muted)] hidden sm:inline">Career Match AI</span>
              <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
              <span className="text-[var(--text-secondary)] hidden lg:inline">{ROLE_LABEL[user.role]}</span>
              <span className="text-[var(--text-muted)] hidden lg:inline">/</span>
              <span className="font-semibold text-[var(--text-primary)] truncate">{activeNav?.label}</span>
            </div>
          </div>

          {/* Global Search */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="aic-global-search"
              value={searchQuery}
              onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search roles, programs, collaborations..."
              className="w-full pl-8 pr-14 py-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] font-medium text-[var(--text-muted)] border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              ⌘K
            </kbd>

            {searchOpen && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl overflow-hidden z-40">
                {searchResults.map((res, idx) => (
                  <button
                    key={`${res.tab}-${res.id}-${idx}`}
                    onMouseDown={() => {
                      onSelectTab(res.tab === 'opportunities' ? 'internships' : res.tab);
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 flex items-center justify-between hover:bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)] last:border-0"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{res.title}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)] truncate">{res.subtitle}</div>
                    </div>
                    <Badge tone="indigo">{res.category}</Badge>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-80 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl z-40 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                      <span className="text-[13px] font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-[11.5px] text-indigo-400 hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-[12.5px] text-[var(--text-muted)] text-center">
                          No recent notifications.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              onSelectTab(n.link_tab || 'overview');
                              setNotifOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-[var(--bg-secondary)] transition-colors ${
                              !n.read ? 'bg-indigo-500/5' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] font-medium text-[var(--text-primary)]">{n.title}</span>
                              {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />}
                            </div>
                            <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 leading-snug">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Help */}
            <button
              onClick={() => setHelpOpen(true)}
              aria-label="Help guide"
              className="p-2 rounded-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Theme toggle */}
            <button
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile Dropdown */}
            <div className="relative ml-1">
              <button
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] transition-colors"
              >
                <span
                  className="w-6 h-6 rounded-[7px] flex items-center justify-center text-[11px] font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
                >
                  {user.avatar_initials}
                </span>
                <span className="hidden lg:inline text-[12.5px] font-medium text-[var(--text-primary)]">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-60 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl z-40 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
                      <div className="text-[13px] font-semibold text-[var(--text-primary)]">{user.name}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)] truncate">{user.email}</div>
                      <Badge tone="indigo" className="mt-1.5 capitalize">
                        {user.role}
                      </Badge>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      <button
                        onClick={() => {
                          onSelectTab(user.role === 'student' ? 'profile' : 'settings');
                          setProfileOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-[8px] text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                      >
                        {user.role === 'student' ? 'My Profile & Completion' : 'Profile & Preferences'}
                      </button>
                      <div className="px-3 pt-2 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Quick Switch Demo Role
                      </div>
                      {(['student', 'academician', 'industry', 'institution'] as UserRole[]).map((r) => (
                        <button
                          key={r}
                          onClick={() => {
                            onSwitchRole(r);
                            setProfileOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-[8px] text-[12px] capitalize flex items-center justify-between ${
                            user.role === r
                              ? 'text-indigo-400 bg-indigo-500/10 font-medium'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                          }`}
                        >
                          <span>{r}</span>
                          {user.role === r && <span className="text-[10px]">Active</span>}
                        </button>
                      ))}
                      <div className="my-1 border-t border-[var(--border-subtle)]" />
                      <button
                        onClick={onLogout}
                        className="w-full text-left px-3 py-2 rounded-[8px] text-[12.5px] text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 max-w-[1400px] w-full mx-auto">
          <motion.div
            key={`${user.role}-${activeTab}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[var(--bg-sidebar)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] flex items-center justify-around px-2">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center gap-1 px-2 py-1 rounded-[8px] text-[10.5px] font-medium ${
                active ? 'text-indigo-400' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[60px]">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating AI Career Assistant Quick Launcher */}
      {activeTab !== 'assistant' && user.role !== 'institution' && (
        <motion.button
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelectTab('assistant')}
          aria-label="Open AI Career Assistant"
          className="no-print fixed bottom-20 md:bottom-6 right-5 z-30 flex items-center gap-2 px-4 py-2.5 rounded-full text-[12.5px] font-semibold text-white border border-blue-400/35 shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, rgba(59,130,246,0.95) 0%, rgba(139,92,246,0.95) 100%)',
            boxShadow: '0 10px 30px -8px rgba(59, 130, 246, 0.65)',
          }}
        >
          <Bot className="w-4 h-4" />
          <span className="hidden sm:inline">AI Career Assistant</span>
        </motion.button>
      )}

      {/* Help Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Career Match AI Quick Guide"
        subtitle="Keyboard shortcuts and role-based workflow overview"
      >
        <div className="space-y-4 text-[13px] text-[var(--text-secondary)]">
          <div className="p-3.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1.5">
            <div className="font-semibold text-[var(--text-primary)]">Shortcuts</div>
            <div className="flex items-center justify-between">
              <span>Focus global search</span>
              <kbd className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px]">
                Ctrl / ⌘ + K
              </kbd>
            </div>
            <div className="flex items-center justify-between">
              <span>Close active dialog</span>
              <kbd className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px]">
                Esc
              </kbd>
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-[var(--text-primary)]">Core Lifecycle</div>
            <p>
              1. <strong>Skill Assessment</strong> benchmarks technical, soft, and aptitude readiness against real industry thresholds.
            </p>
            <p>
              2. <strong>Career Recommendations</strong> maps gaps to targeted learning programs, internships, and full-time placements.
            </p>
            <p>
              3. <strong>Digital Portfolio</strong> aggregates verified skills, completed certifications, projects, and mentor sign-offs.
            </p>
            <p>
              4. Use the top-right profile menu to switch instantly between <strong>Student, Academician, Industry, and Institution</strong> workspaces.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
