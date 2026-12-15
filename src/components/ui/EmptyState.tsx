import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-soft)]">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[var(--accent-tint)] text-[var(--accent-primary)] mb-4">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-md leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-5 py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
          style={{
            background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
