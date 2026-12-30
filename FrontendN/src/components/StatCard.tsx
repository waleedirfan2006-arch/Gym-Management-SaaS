import type { ReactNode } from "react";

export interface StatCardProps {
  label: string;
  value: string | number;
  helperText?: string;
  icon?: ReactNode;
}

export function StatCard({ label, value, helperText, icon }: StatCardProps) {
  return (
    <div className="surface-card lift-card rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm font-medium text-slate-500">{label}</p>
          <p className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
        </div>
        {icon && (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            {icon}
          </div>
        )}
      </div>
      {helperText && <p className="mt-3 text-xs text-slate-500">{helperText}</p>}
    </div>
  );
}
