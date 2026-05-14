import React from 'react';
import { Sidebar } from './Sidebar';
import { cn } from '../utils/cn';

interface GlobalLayoutProps {
  children: React.ReactNode;
  view: string;
  setView: (view: any) => void;
  gameView?: any;
  setGameView?: (view: any) => void;
  user: any;
  onLogout: () => void;
  hideSidebar?: boolean;
}

export const GlobalLayout = ({
  children,
  view,
  setView,
  gameView,
  setGameView,
  user,
  onLogout,
  hideSidebar
}: GlobalLayoutProps) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      {(!hideSidebar) && (
        <Sidebar
          view={view}
          setView={setView}
          gameView={gameView}
          setGameView={setGameView}
          isSuperAdmin={user?.isSuperAdmin}
          onLogout={onLogout}
        />
      )}

      <main
        className={cn(
          "transition-all duration-300 ease-in-out min-h-screen",
          !hideSidebar ? "pl-20" : "pl-0" 
        )}
      >
        {children}
      </main>
    </div>
  );
};
