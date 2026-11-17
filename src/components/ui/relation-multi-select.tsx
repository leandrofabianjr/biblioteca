"use client";

import { Check } from "lucide-react";

import type { RelationOption } from "@/dto/common";

type RelationMultiSelectProps = {
  emptyMessage: string;
  onChange: (selectedIds: string[]) => void;
  options: RelationOption[];
  selectedIds: string[];
};

export function RelationMultiSelect({
  emptyMessage,
  onChange,
  options,
  selectedIds,
}: RelationMultiSelectProps) {
  function toggle(id: string) {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((selectedId) => selectedId !== id)
        : [...selectedIds, id],
    );
  }

  if (options.length === 0) {
    return <p className="text-sm text-muted">{emptyMessage}</p>;
  }

  return (
    <ul className="space-y-2">
      {options.map((option) => {
        const isSelected = selectedIds.includes(option.id);

        return (
          <li key={option.id}>
            <button
              aria-pressed={isSelected}
              className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-focus ${isSelected ? "bg-secondary text-secondary-foreground" : "bg-background text-foreground"}`}
              onClick={() => toggle(option.id)}
              type="button"
            >
              <span
                aria-hidden="true"
                className={`inline-flex size-5 items-center justify-center rounded-sm ${isSelected ? "bg-primary text-primary-foreground" : "bg-surface text-muted"}`}
              >
                {isSelected ? <Check className="size-4" /> : null}
              </span>
              {option.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
