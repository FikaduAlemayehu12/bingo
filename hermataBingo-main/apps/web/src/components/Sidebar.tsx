import { useState } from 'react';
import {
  LayoutDashboard,
  Gamepad2,
  ShieldCheck,
  LogOut,
  List,
  FileText
} from 'lucide-react';
import { NavItem } from './NavItem';
import { NavSubMenu } from './NavSubMenu';
import { NavGroup } from './NavGroup';
import { cn } from '../utils/cn';

interface SidebarProps {
  view: string;
  setView: (view: any) => void;
  gameView?: any;
  setGameView?: (view: any) => void;
  isSuperAdmin: boolean;
  onLogout: () => void;
}

export const Sidebar = ({ view, setView, gameView, setGameView, isSuperAdmin, onLogout }: SidebarProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      {/* Backdrop for mobile/floating effect */}
      {isExpanded && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[45] transition-opacity duration-300"
          onClick={() => setIsExpanded(false)}
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 h-full z-50 transition-all duration-300 ease-in-out flex flex-col shadow-2xl",
          "bg-slate-900/90 backdrop-blur-xl border-r border-white/5",
          isExpanded ? "w-64" : "w-20"
        )}
      >
        <div className="p-4 flex flex-col items-center gap-6">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-3 rounded-xl bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all shadow-lg active:scale-95 group"
          >
            <List size={24} className={cn("transition-transform duration-300 group-hover:scale-110", isExpanded && "rotate-90")} />
          </button>
          
          {isExpanded && (
            <span className="text-2xl font-black bg-gradient-to-r from-indigo-400 via-blue-400 to-purple-400 bg-clip-text text-transparent tracking-tighter animate-in fade-in slide-in-from-left-2 duration-500">
              
            </span>
          )}
        </div>

        <div className="flex-1 px-3 py-4 overflow-y-auto custom-scrollbar space-y-6">
          <NavGroup label={!isExpanded ? '' : 'MAIN'}>
            <NavItem
              label={isExpanded ? "Dashboard" : ""}
              icon={LayoutDashboard}
              isActive={view === 'profile'}
              onClick={() => { setView('profile'); setIsExpanded(false); }}
              className={cn(!isExpanded && "justify-center p-3")}
            />
            <NavSubMenu
              label={isExpanded ? "Game Center" : ""}
              icon={Gamepad2}
              isActive={view === 'game'}
              isCollapsed={!isExpanded}
              items={[
                { 
                  label: 'Select Cards', 
                  onClick: () => { setView('game'); setGameView?.('setup'); setIsExpanded(false); },
                  isActive: view === 'game' && gameView === 'setup'
                },
                { 
                  label: 'Winning Patterns', 
                  onClick: () => { setView('game'); setGameView?.('patterns'); setIsExpanded(false); },
                  isActive: view === 'game' && gameView === 'patterns'
                },
                { 
                  label: 'Game Audit', 
                  onClick: () => { setView('game'); setGameView?.('audit'); setIsExpanded(false); },
                  isActive: view === 'game' && gameView === 'audit'
                },
              ]}
            />
          </NavGroup>

          {!!isSuperAdmin && (
            <NavGroup label={!isExpanded ? '' : 'ADMINISTRATION'}>
              <NavItem
                label={isExpanded ? "User Management" : ""}
                icon={ShieldCheck}
                isActive={view === 'audit_users'}
                onClick={() => { setView('audit_users'); setIsExpanded(false); }}
                className={cn(!isExpanded && "justify-center p-3")}
              />
              <NavItem
                label={isExpanded ? "System Logs" : ""}
                icon={FileText}
                onClick={() => { setIsExpanded(false); }}
                className={cn(!isExpanded && "justify-center p-3")}
              />
            </NavGroup>
          )}
        </div>

        <div className="p-4 border-t border-white/5 bg-black/20">
          <NavItem
            label={isExpanded ? "Logout" : ""}
            icon={LogOut}
            onClick={onLogout}
            className={cn(
              "text-red-400 hover:text-red-300 hover:bg-red-500/10",
              !isExpanded && "justify-center p-3"
            )}
          />
        </div>
      </aside>
    </>
  );
};
