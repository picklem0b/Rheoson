import { IconChevronLeft } from "@tabler/icons-react";
import Link from "next/link";

type SettingsHeaderProps = {
  title: string;
  /** Optional: most sections explain themselves through their controls. */
  description?: string;
  backHref?: string;
  /** Only used for the back button's accessible name. */
  backLabel?: string;
};

/**
 * The section bar every settings subpage uses: a back chevron on the left and
 * the screen's own name centred, iOS style. No breadcrumb — "Settings /
 * Appearance" made the reader parse two labels to learn one thing.
 */
export function SettingsHeader({
  title,
  description,
  backHref = "/settings",
  backLabel = "Settings",
}: SettingsHeaderProps) {
  return (
    <header
      className="-mx-3 -mt-4 sticky top-14 z-20 border-b border-border/60 px-3 backdrop-blur-xl"
      style={{
        backgroundColor:
          "color-mix(in oklab, var(--background) calc(var(--glass-alpha, 0.85) * 100%), transparent)",
      }}
    >
      <div className="relative flex h-12 items-center">
        <Link
          href={backHref}
          aria-label={`Back to ${backLabel}`}
          className="-ml-1.5 grid size-9 shrink-0 place-items-center rounded-md text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
        >
          <IconChevronLeft aria-hidden stroke={2.1} className="size-5" />
        </Link>

        <h1 className="pointer-events-none absolute inset-x-11 truncate text-center text-[17px] font-semibold tracking-tight">
          {title}
        </h1>
      </div>

      {description ? (
        <p className="pb-3 text-center text-xs text-muted-foreground">{description}</p>
      ) : null}
    </header>
  );
}
