import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../utils/cn';

interface NavGroupProps {
  label: string;
  children: React.ReactNode;
}

export const NavGroup = ({ label, children }: NavGroupProps) => {
  return (
    <div className="flex flex-col gap-2 mb-6">
      <div className="px-3 mb-2">
        <span className="text-xs uppercase tracking-wider font-semibold text-slate-500">
          {label}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        {children}
      </div>
    </div>
  );
};
