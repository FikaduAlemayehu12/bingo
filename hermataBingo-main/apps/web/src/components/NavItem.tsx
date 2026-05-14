import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../utils/cn'; // Assuming a utility for tailwind classes exists, if not I'll create one

interface NavItemProps {
  label: string;
  icon: LucideIcon;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
}

export const NavItem = ({ label, icon: Icon, isActive, onClick, className }: NavItemProps) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group w-full",
        "text-slate-400 hover:text-white hover:bg-slate-800",
        isActive && "bg-gradient-to-r from-indigo-600 to-blue-500 text-white shadow-lg shadow-indigo-500/30",
        className
      )}
    >
      <Icon size={20} className={cn("transition-colors", isActive ? "text-white" : "group-hover:text-white")} />
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
};
