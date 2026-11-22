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

/**
 * A single-choice group: the same control used by every settings page. The
 * swatch keeps its own fixed box so a circle, a letter and a swatch of paint
 * all start the label on the same line, and the tick always sits in the same
 * corner instead of landing wherever the note wraps.
 */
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
            <li key={String(option.value)} className={layout === "grid" ? "h-full" : undefined}>
              <button
                type="button"
                onClick={() => onChange(option.value)}
                aria-pressed={selected}
                className={`flex h-full w-full rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  layout === "grid" ? "flex-col gap-2.5" : "items-center gap-3 py-2.5"
                } ${
                  selected
                    ? "border-primary/60 bg-primary/[0.06] ring-1 ring-primary/25"
                    : "border-border/60 pane hover:border-border"
                }`}
              >
                {layout === "grid" ? (
                  <>
                    <span className="flex w-full items-start justify-between gap-2">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg text-foreground">
                        {option.swatch ?? null}
                      </span>
                      <Tick selected={selected} />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-sm leading-snug font-medium">{option.label}</span>
                      {option.note ? (
                        <span className="mt-1 block text-[11.5px] leading-snug text-muted-foreground">
                          {option.note}
                        </span>
                      ) : null}
                    </span>
                  </>
                ) : (
                  <>
                    {option.swatch ? (
                      <span className="grid size-9 shrink-0 place-items-center text-foreground">
                        {option.swatch}
                      </span>
                    ) : null}

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{option.label}</span>
                      {option.note ? (
                        <span className="block text-xs leading-relaxed text-muted-foreground">
                          {option.note}
                        </span>
                      ) : null}
                    </span>

                    <Tick selected={selected} />
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {note ? <p className="px-1 text-xs text-muted-foreground/80">{note}</p> : null}
    </section>
  );
}

/** The tick has a permanent footprint, so selecting a card never shifts the row. */
function Tick({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border/70 text-transparent"
      }`}
    >
      <IconCheck stroke={2.6} className="size-3" />
    </span>
  );
}
