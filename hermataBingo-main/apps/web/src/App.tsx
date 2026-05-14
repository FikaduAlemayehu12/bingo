import React, { useState, useEffect } from 'react';
import './styles.css';
import LoginPage from './components/LoginPage';
import ProfilePage from './components/ProfilePage';
import BingoGame from './components/BingoGame';
import AuditUsersPage from './components/AuditUsersPage';
import { GlobalLayout } from './components/GlobalLayout';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<{ id: string; username: string; email: string; role: string; isSuperAdmin: boolean } | null>(null);
  const [view, setView] = useState<'login' | 'profile' | 'game' | 'audit_users'>('login');

  // Auto-logout Timer (20 minutes)
  const IDLE_TIMEOUT = 20 * 60 * 1000;

  useEffect(() => {
    let idleTimer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(idleTimer);
      if (currentUser) {
        idleTimer = setTimeout(() => handleLogout(), IDLE_TIMEOUT);
      }
    };
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    if (currentUser) {
      resetTimer();
      events.forEach(e => document.addEventListener(e, resetTimer));
    }
    return () => {
      clearTimeout(idleTimer);
      events.forEach(e => document.removeEventListener(e, resetTimer));
    };
  }, [currentUser]);

  const [gameView, setGameView] = useState<any>(null);

  const handleLogin = async (user: { id: string; username: string; email: string; role: string; isSuperAdmin: boolean }) => {
    setCurrentUser(user);
    if (user.isSuperAdmin) {
      setView('audit_users');
      return;
    }
    // Default to Dashboard view
    setView('profile');
  };


  const handleLogout = () => {
    setCurrentUser(null);
    setView('login');
  };

  const bgImg = '/assets/images/background.webp';

  return (
    <GlobalLayout
      view={view}
      setView={(v) => { setView(v); setGameView(null); }}
      gameView={gameView}
      setGameView={setGameView}
      user={currentUser}
      onLogout={handleLogout}
      hideSidebar={view === 'login'}
    >
      {view === 'login' && (
        <div className='figma-app'>
          <div className="app-background">
            <div className="absolute inset-0 -z-10 bg-slate-900">
              <img src={bgImg} className="w-full h-full object-cover object-bottom opacity-50 brightness-[0.25]" alt="" />
            </div>
          </div>
          <LoginPage onLogin={handleLogin} />
        </div>
      )}

      {view === 'profile' && currentUser && (
        <div className='figma-app'>
          <div className="app-background">
            <div className="absolute inset-0 -z-10 bg-slate-900">
              <img src={bgImg} className="w-full h-full object-cover object-bottom opacity-50 brightness-[0.25]" alt="" />
            </div>
          </div>
          <ProfilePage user={currentUser} onNewGame={() => { setGameView('setup-fresh'); setView('game'); }} onLogout={handleLogout} />

        </div>
      )}

      {view === 'game' && (
        <BingoGame
          currentUser={currentUser}
          onLogout={handleLogout}
          onBack={() => setView('profile')}
          forceView={gameView}
        />
      )}

      {view === 'audit_users' && currentUser?.isSuperAdmin && (
        <AuditUsersPage
          onLogout={handleLogout}
          onGoToGame={() => setView('profile')}
        />
      )}
    </GlobalLayout>
  );
};

export default App;
