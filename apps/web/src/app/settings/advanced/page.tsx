"use client";

import { APP_NAME, APP_VERSION } from "@music/shared";

import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";
import { searchProviderChoices, trackKindChoices } from "@/lib/preferences";

const facts = [
  { label: "Active catalogue", value: "Audius" },
  { label: "Search route", value: "/api/search" },
  { label: "Stream routing", value: "307 redirect" },
  { label: "Audio cache", value: "None (streamed)" },
  { label: "Local data", value: "Theme, preferences, searches" },
  { label: "Build", value: `v${APP_VERSION} · Vercel Hobby` },
];

export default function AdvancedPage() {
  const { preferences, update } = usePreferences();

  function toggleProvider(id: (typeof searchProviderChoices)[number]["id"]) {
    const next = preferences.searchProviders.includes(id)
      ? preferences.searchProviders.filter((entry) => entry !== id)
      : [...preferences.searchProviders, id];

    update("searchProviders", next);
  }

  function toggleKind(id: (typeof trackKindChoices)[number]["id"]) {
    const next = preferences.searchKinds.includes(id)
      ? preferences.searchKinds.filter((entry) => entry !== id)
      : [...preferences.searchKinds, id];

    update("searchKinds", next);
  }

  return (
    <div className="settings-page flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Catalogues
        </h2>
        <p className="px-1 text-xs leading-relaxed text-muted-foreground">
          Which catalogues search and Discover may read. None selected means all of them.
        </p>

        <ul className="flex flex-col gap-2">
          {searchProviderChoices.map((choice) => (
            <ToggleRow
              key={choice.id}
              title={choice.label}
              note={choice.note}
              checked={
                preferences.searchProviders.length === 0 ||
                preferences.searchProviders.includes(choice.id)
              }
              onChange={() => toggleProvider(choice.id)}
            />
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Song types
        </h2>
        <p className="px-1 text-xs leading-relaxed text-muted-foreground">
          Which shapes of song results may show. Each track is read from its own title, genre and
          length. None selected means every shape.
        </p>

        <ul className="flex flex-col gap-2">
          {trackKindChoices.map((choice) => (
            <ToggleRow
              key={choice.id}
              title={choice.label}
              note={choice.note}
              checked={
                preferences.searchKinds.length === 0 || preferences.searchKinds.includes(choice.id)
              }
              onChange={() => toggleKind(choice.id)}
            />
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Build
        </h2>

        <dl className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 pane">
          {facts.map((fact) => (
            <div key={fact.label} className="flex items-center justify-between gap-4 px-3 py-3">
              <dt className="text-sm text-muted-foreground">{fact.label}</dt>
              <dd className="text-right text-sm font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
          {APP_NAME} never proxies audio through the app server: the browser is redirected straight
          to the catalogue's own stream, so bandwidth stays off Vercel's bill.
        </p>
      </section>
    </div>
  );
}
