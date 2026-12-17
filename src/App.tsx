import { useEffect, useState } from 'react';
import { api } from './lib/api.ts';
import type { User, UserRole } from './types.ts';
import { LandingPage } from './components/LandingPage.tsx';
import { AuthScreen } from './components/AuthScreen.tsx';
import { LayoutShell } from './components/LayoutShell.tsx';
import { ToastContainer, type ToastMessage } from './components/ui/Primitives.tsx';
import { StudentDashboardView } from './components/views/StudentDashboardView.tsx';
import { MyProfileView } from './components/views/MyProfileView.tsx';
import { MySkillsView } from './components/views/MySkillsView.tsx';
import { AISkillGapView } from './components/views/AISkillGapView.tsx';
import { SkillAssessmentView } from './components/views/SkillAssessmentView.tsx';
import { RecommendationsView } from './components/views/RecommendationsView.tsx';
import { OpportunitiesView } from './components/views/OpportunitiesView.tsx';
import { LearningProgramsView } from './components/views/LearningProgramsView.tsx';
import { PortfolioView } from './components/views/PortfolioView.tsx';
import { IndustryPortalView } from './components/views/IndustryPortalView.tsx';
import { InstitutionPortalView } from './components/views/InstitutionPortalView.tsx';
import { AcademicianView } from './components/views/AcademicianView.tsx';
import { CollaborationView } from './components/views/CollaborationView.tsx';
import { AIAssistantView } from './components/views/AIAssistantView.tsx';
import { DocumentsView, SettingsView } from './components/views/DocumentsAndSettingsView.tsx';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [publicView, setPublicView] = useState<'landing' | 'login' | 'register'>('landing');
  const [activeTab, setActiveTab] = useState('overview');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('aic-theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    localStorage.setItem('aic-theme', theme);
  }, [theme]);

  useEffect(() => {
    api
      .get<{ user: User }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setBooting(false));
  }, []);

  const pushToast = (title: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user) {
      api.patch('/api/profile', { theme_preference: next }).catch(() => {});
    }
  };

  const handleLogout = async () => {
    await api.post('/api/auth/logout');
    setUser(null);
    setPublicView('login');
    setActiveTab('overview');
    pushToast('Signed out cleanly', 'info');
  };

  const handleSwitchRole = async (role: UserRole) => {
    try {
      const res = await api.post<{ user: User }>('/api/auth/demo', { role });
      setUser(res.user);
      setActiveTab('overview');
      pushToast(`Switched to ${role} workspace (${res.user.name})`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to switch role', 'error');
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[var(--bg-main)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-[12px] animate-pulse"
            style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)' }}
          />
          <span className="text-[13px] text-[var(--text-secondary)]">Loading Career Match AI...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    if (publicView === 'landing') {
      return (
        <>
          <LandingPage
            onGetStarted={() => setPublicView('register')}
            onSignIn={() => setPublicView('login')}
            onDemoRole={handleSwitchRole}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        </>
      );
    }

    return (
      <>
        <AuthScreen
          key={publicView}
          initialMode={publicView === 'register' ? 'register' : 'login'}
          onAuthenticated={(u) => {
            setUser(u);
            setActiveTab('overview');
            pushToast(`Welcome to Career Match AI, ${u.name}`, 'success');
          }}
          onBackToLanding={() => setPublicView('landing')}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  const renderView = () => {
    if (activeTab === 'overview') {
      if (user.role === 'student') {
        return <StudentDashboardView user={user} onNavigate={setActiveTab} />;
      }
      if (user.role === 'academician') {
        return <AcademicianView user={user} onToast={pushToast} />;
      }
      if (user.role === 'industry') {
        return <IndustryPortalView view="overview" onToast={pushToast} onNavigate={setActiveTab} />;
      }
      return <InstitutionPortalView onToast={pushToast} onNavigate={setActiveTab} />;
    }

    switch (activeTab) {
      case 'profile':
        return <MyProfileView user={user} onUserUpdated={setUser} onToast={pushToast} />;
      case 'skills':
        return <MySkillsView onToast={pushToast} onNavigate={setActiveTab} />;
      case 'skill-gap':
        return <AISkillGapView onToast={pushToast} onNavigate={setActiveTab} />;
      case 'assessment':
        return <SkillAssessmentView onToast={pushToast} onNavigate={setActiveTab} />;
      case 'recommendations':
        return <RecommendationsView onNavigate={setActiveTab} />;
      case 'internships':
        return <OpportunitiesView user={user} mode="internships" onToast={pushToast} />;
      case 'placements':
        return <OpportunitiesView user={user} mode="placements" onToast={pushToast} />;
      case 'programs':
        return <LearningProgramsView user={user} onToast={pushToast} />;
      case 'portfolio':
        return <PortfolioView onToast={pushToast} />;
      case 'collaboration':
        return <CollaborationView user={user} onToast={pushToast} />;
      case 'assistant':
        return <AIAssistantView user={user} onToast={pushToast} />;
      case 'faculty-programs':
        return <AcademicianView user={user} onToast={pushToast} />;
      case 'candidates':
        return <IndustryPortalView view="candidates" onToast={pushToast} onNavigate={setActiveTab} />;
      case 'analytics':
        return <InstitutionPortalView onToast={pushToast} onNavigate={setActiveTab} />;
      case 'documents':
        return <DocumentsView user={user} onToast={pushToast} />;
      case 'settings':
        return (
          <SettingsView
            user={user}
            theme={theme}
            onToggleTheme={toggleTheme}
            onUserUpdated={setUser}
            onToast={pushToast}
          />
        );
      default:
        return <StudentDashboardView user={user} onNavigate={setActiveTab} />;
    }
  };

  return (
    <>
      <LayoutShell
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        onSwitchRole={handleSwitchRole}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        {renderView()}
      </LayoutShell>
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </>
  );
}

export default App;
