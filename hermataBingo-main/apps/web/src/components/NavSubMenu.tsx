import { useState } from 'react';
import { LucideIcon, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '../utils/cn';

interface SubMenuItemProps {
  label: string;
  onClick: () => void;
  isActive?: boolean;
}

const SubMenuItem = ({ label, onClick, isActive }: SubMenuItemProps) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center px-3 py-2 rounded-md text-sm transition-all duration-200 w-full text-left",
      "text-slate-400 hover:text-white hover:bg-slate-800/50",
      isActive && "text-indigo-400 bg-indigo-500/10 font-medium"
    )}
  >
    {label}
  </button>
);

interface NavSubMenuProps {
  label: string;
  icon: LucideIcon;
  items: { label: string; onClick: () => void; isActive?: boolean }[];
  isActive?: boolean;
  isCollapsed?: boolean;
  onClick?: () => void;
}

export const NavSubMenu = ({ label, icon: Icon, items, isActive, isCollapsed, onClick }: NavSubMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex flex-col w-full">
      <button
        onClick={() => {
          if (isCollapsed) return;
          setIsOpen(!isOpen);
          onClick?.();
        }}
        className={cn(
          "flex items-center px-3 py-2 rounded-lg transition-all duration-200 group w-full",
          "text-slate-400 hover:text-white hover:bg-slate-800",
          isActive && "bg-slate-800 text-white",
          isCollapsed ? "justify-center p-3" : "justify-between"
        )}
      >
        <div className="flex items-center gap-3">
          <Icon size={20} className={cn("transition-colors", isActive ? "text-indigo-400" : "group-hover:text-white")} />
          {!isCollapsed && <span className="font-medium text-sm">{label}</span>}
        </div>
        {!isCollapsed && (isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
      </button>

      {isOpen && !isCollapsed && (
        <div className={cn(
          "overflow-hidden transition-all duration-300 ease-in-out",
          "max-h-60 opacity-100 mt-1"
        )}>
          <div className="pl-8 flex flex-col gap-1">
            {items.map((item, idx) => (
              <SubMenuItem key={idx} {...item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
