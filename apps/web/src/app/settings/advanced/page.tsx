import { APP_NAME, APP_VERSION } from "@music/shared";

import { SettingsHeader } from "@/components/settings/SettingsHeader";

export const metadata = { title: "Advanced" };

const facts = [
  { label: "Active catalogue", value: "Audius" },
  { label: "Search route", value: "/api/search" },
  { label: "Stream routing", value: "307 redirect" },
  { label: "Audio cache", value: "None (streamed)" },
  { label: "Local data", value: "Theme, preferences, searches" },
  { label: "Build", value: `v${APP_VERSION} · Vercel Hobby` },
];

export default function AdvancedPage() {
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Advanced"
        description="Read-only diagnostics. Anything that could break the free-tier limits is changed in code, not on this screen."
      />

      <dl className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card/60">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-center justify-between gap-4 px-3 py-3">
            <dt className="text-sm text-muted-foreground">{fact.label}</dt>
            <dd className="text-right text-sm font-medium">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        {APP_NAME} never proxies audio through the app server: the browser is redirected straight to
        the catalogue's own stream, so bandwidth stays off Vercel's bill.
      </p>
    </div>
  );
}
