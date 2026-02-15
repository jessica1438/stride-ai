"use client";

import { cn } from "@/lib/utils";

interface SelectCardProps {
  label: string;
  description?: string;
  selected: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
}

export function SelectCard({
  label,
  description,
  selected,
  onClick,
  icon,
}: SelectCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full text-left p-4 rounded-xl border-2 transition-all",
        selected
          ? "border-primary bg-primary/10 text-text-primary"
          : "border-border bg-surface hover:border-text-muted text-text-secondary"
      )}
    >
      <div className="flex items-start gap-3">
        {icon && <div className="mt-0.5 text-lg">{icon}</div>}
        <div>
          <p className="font-medium text-sm">{label}</p>
          {description && (
            <p className="text-xs text-text-muted mt-1">{description}</p>
          )}
        </div>
      </div>
    </button>
  );
}
