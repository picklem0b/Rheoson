import { APP_NAME, APP_VERSION } from "@music/shared";

import { SettingsHeader } from "@/components/settings/SettingsHeader";

export const metadata = { title: "About" };

const facts = [
  { label: "Version", value: `v${APP_VERSION}` },
  { label: "Catalogue", value: "Audius" },
  { label: "Framework", value: "Next.js 16 · React 19" },
  { label: "Auth", value: "Clerk (publishable key set, secret pending)" },
  { label: "Database", value: "Postgres · Drizzle" },
  { label: "Hosting", value: "Vercel · $0 tier" },
];

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="About"
        description={`${APP_NAME} plays open catalogues with nothing behind a paywall.`}
      />

      <dl className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card/60">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-center justify-between gap-4 px-3 py-3">
            <dt className="text-sm text-muted-foreground">{fact.label}</dt>
            <dd className="text-right text-sm font-medium">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
