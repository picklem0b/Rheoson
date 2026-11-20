"use client";

import { IconRefresh, IconTrash } from "@tabler/icons-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { usePreferences } from "@/hooks/usePreferences";
import { readLocalUsage } from "@/lib/backup";
import { clearSearchHistory, readSearchHistory } from "@/lib/searchHistory";
import { defaultTheme } from "@/lib/themes";

function formatBytes(bytes: number): string {
  if (bytes <= 0) {
    return "0 KB";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  return `${(bytes / 1024).toFixed(1)} KB`;
}

export default function StoragePage() {
  const { reset } = usePreferences();
  const { setTheme } = useTheme();
  const [historyCount, setHistoryCount] = useState(0);
  const [usage, setUsage] = useState({ bytes: 0, keys: 0 });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setHistoryCount(readSearchHistory().length);
    setUsage(readLocalUsage());
  }, []);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => setNotice(null), 2400);

    return () => window.clearTimeout(timer);
  }, [notice]);

  function refresh() {
    setHistoryCount(readSearchHistory().length);
    setUsage(readLocalUsage());
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Storage"
        description="Everything Rheoson keeps on this device. Audio is streamed from the catalogue, so there is no media cache to clear."
      />

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5 text-xs text-muted-foreground">
        <span>
          <span className="font-medium text-foreground tabular-nums">
            {formatBytes(usage.bytes)}
          </span>{" "}
          across {usage.keys} {usage.keys === 1 ? "key" : "keys"}
        </span>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-2 py-1 font-medium outline-none transition-colors hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconRefresh aria-hidden stroke={1.8} className="size-3.5" />
          Recount
        </button>
      </div>

      <ul className="flex flex-col gap-2">
        <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Search history</span>
            <span className="block text-xs text-muted-foreground">
              {historyCount === 0
                ? "Nothing saved yet."
                : `${historyCount} recent ${
                    historyCount === 1 ? "search" : "searches"
                  } kept for one-tap recall.`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              clearSearchHistory();
              setHistoryCount(0);
              setUsage(readLocalUsage());
              setNotice("Search history cleared.");
            }}
            disabled={historyCount === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-40"
          >
            <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
            Clear
          </button>
        </li>

        <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Preferences</span>
            <span className="block text-xs text-muted-foreground">
              Appearance, navigation, sound and privacy choices — all back to their defaults.
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              reset();
              setUsage(readLocalUsage());
              setNotice("Preferences reset to their defaults.");
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconRefresh aria-hidden stroke={1.8} className="size-3.5" />
            Reset
          </button>
        </li>

        <li className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Reset everything</span>
            <span className="block text-xs text-muted-foreground">
              Defaults for settings and theme, and forgets every saved search.
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              reset();
              clearSearchHistory();
              setTheme(defaultTheme);
              setHistoryCount(0);
              setUsage(readLocalUsage());
              setNotice("Everything is back to defaults, including the theme.");
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-destructive/40 px-2.5 py-1.5 text-xs font-medium text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
            Reset all
          </button>
        </li>
      </ul>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        Theme, preferences and searches are the only things stored. A backup of them can be exported
        from Privacy before resetting.
      </p>

      {notice ? (
        <p
          role="status"
          className="rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-secondary-foreground"
        >
          {notice}
        </p>
      ) : null}
    </div>
  );
}
