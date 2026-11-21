"use client";

type ToggleRowProps = {
  title: string;
  note: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function ToggleRow({ title, note, checked, onChange }: ToggleRowProps) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{note}</span>
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
          checked ? "border-primary/50 bg-primary/85" : "border-border bg-secondary"
        }`}
      >
        <span
          aria-hidden
          className={`absolute top-1/2 size-4.5 -translate-y-1/2 rounded-full bg-background shadow-sm transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-200 ${
            checked ? "left-[1.5rem]" : "left-0.5"
          }`}
        />
      </button>
    </li>
  );
}
