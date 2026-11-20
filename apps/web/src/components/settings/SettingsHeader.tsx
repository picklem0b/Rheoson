import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";

type SettingsHeaderProps = {
  title: string;
  /** Optional: most sections explain themselves through their controls. */
  description?: string;
  backHref?: string;
  backLabel?: string;
};

export function SettingsHeader({
  title,
  description,
  backHref = "/settings",
  backLabel = "Settings",
}: SettingsHeaderProps) {
  return (
    <header className="space-y-3">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconArrowLeft aria-hidden stroke={2} className="size-3.5" />
        {backLabel}
      </Link>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="max-w-prose text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </header>
  );
}
