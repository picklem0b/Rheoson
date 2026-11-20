import type { TablerIcon } from "@/lib/icons";

type ComingSoonProps = {
  icon: TablerIcon;
  title: string;
  note: string;
};

/** Honest placeholder so every nav target renders while its tab is built. */
export function ComingSoon({ icon: Icon, title, note }: ComingSoonProps) {
  return (
    <section className="flex min-h-[60svh] flex-col items-center justify-center gap-4 text-center">
      <span className="grid size-14 place-items-center rounded-2xl border border-border/60 bg-card text-muted-foreground">
        <Icon aria-hidden stroke={1.4} className="size-7" />
      </span>
      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{note}</p>
      </div>
    </section>
  );
}
