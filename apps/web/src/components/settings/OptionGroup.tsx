"use client";

import { IconCheck } from "@tabler/icons-react";
import type { ReactNode } from "react";

export type Option<Value extends string | number> = {
  value: Value;
  label: string;
  note?: string;
  swatch?: ReactNode;
};

type OptionGroupProps<Value extends string | number> = {
  title: string;
  note?: string;
  options: readonly Option<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  layout?: "list" | "grid";
};

/** A single-choice group: the same control used by every settings page. */
export function OptionGroup<Value extends string | number>({
  title,
  note,
  options,
  value,
  onChange,
  layout = "list",
}: OptionGroupProps<Value>) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {title}
      </h2>

      <ul
        className={
          layout === "grid" ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : "flex flex-col gap-2"
        }
      >
        {options.map((option) => {
          const selected = option.value === value;

          return (
            <li key={String(option.value)}>
              <button
                type="button"
                onClick={() => onChange(option.value)}
                aria-pressed={selected}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  selected
                    ? "border-primary/50 bg-card"
                    : "border-border/60 bg-card/60 hover:border-border hover:bg-card"
                }`}
              >
                {option.swatch}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{option.label}</span>
                  {option.note ? (
                    <span className="block text-xs leading-relaxed text-muted-foreground">
                      {option.note}
                    </span>
                  ) : null}
                </span>
                {selected ? (
                  <IconCheck aria-hidden stroke={2.4} className="size-4 shrink-0 text-primary" />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      {note ? <p className="px-1 text-xs text-muted-foreground/80">{note}</p> : null}
    </section>
  );
}
