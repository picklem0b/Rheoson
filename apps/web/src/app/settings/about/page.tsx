import { APP_NAME, APP_VERSION } from "@music/shared";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";

export const metadata = { title: "About" };

const facts = [
  { label: "Version", value: `v${APP_VERSION}` },
  { label: "Catalogue", value: "Audius" },
  { label: "Framework", value: "Next.js 16 · React 19" },
  { label: "Auth", value: "Clerk (pending keys)" },
  { label: "Database", value: "Postgres · Drizzle" },
];

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-3">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconArrowLeft aria-hidden stroke={2} className="size-3.5" />
          Settings
        </Link>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">About</h1>
          <p className="text-sm text-muted-foreground">
            {APP_NAME} plays open catalogues with nothing behind a paywall.
          </p>
        </div>
      </header>

      <dl className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card/60">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-center justify-between gap-4 px-3 py-3">
            <dt className="text-sm text-muted-foreground">{fact.label}</dt>
            <dd className="text-sm font-medium">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
