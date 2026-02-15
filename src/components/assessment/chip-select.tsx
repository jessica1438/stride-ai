"use client";

import { cn } from "@/lib/utils";

interface ChipSelectProps {
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function ChipSelect({ options, selected, onChange }: ChipSelectProps) {
  const toggle = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter((s) => s !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => toggle(option)}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium border transition-all",
            selected.includes(option)
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-surface text-text-secondary hover:border-text-muted"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
