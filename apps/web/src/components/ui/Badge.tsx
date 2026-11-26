import type { ReactNode } from 'react';

export type BadgeVariant = 'default' | 'published' | 'draft' | 'archived' | 'accent';

const badgeClasses: Record<BadgeVariant, string> = {
  default: 'bg-ivory-200 text-charcoal-800 border-ivory-300',
  published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  draft: 'bg-amber-50 text-amber-800 border-amber-200',
  archived: 'bg-charcoal-100 text-charcoal-600 border-charcoal-200',
  accent: 'bg-ivory-200 text-accent-bronze border-accent-brass/50',
};

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
