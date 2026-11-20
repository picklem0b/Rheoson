"use client";

type SliderRowProps = {
  title: string;
  note: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
};

/** A labelled range input, styled to match the switch and radio rows. */
export function SliderRow({
  title,
  note,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: SliderRowProps) {
  const percent = Math.round(((value - min) / (max - min)) * 100);

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {format(value)}
        </span>
      </span>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={title}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{
          background: `linear-gradient(to right, var(--primary) ${percent}%, var(--secondary) ${percent}%)`,
        }}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/60 [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:ring-1 [&::-webkit-slider-thumb]:ring-border"
      />

      <span className="text-xs leading-relaxed text-muted-foreground">{note}</span>
    </li>
  );
}
