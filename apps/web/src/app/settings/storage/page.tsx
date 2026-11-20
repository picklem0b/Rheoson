"use client";

import { IconRefresh, IconTrash } from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { usePreferences } from "@/hooks/usePreferences";
import { clearSearchHistory, readSearchHistory } from "@/lib/searchHistory";

export default function StoragePage() {
  const { reset } = usePreferences();
  const [historyCount, setHistoryCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setHistoryCount(readSearchHistory().length);
  }, []);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => setNotice(null), 2400);

    return () => window.clearTimeout(timer);
  }, [notice]);

  function clearHistory() {
    clearSearchHistory();
    setHistoryCount(0);
    setNotice("Search history cleared.");
  }

  function resetPlayback() {
    reset();
    setNotice("Playback preferences are back to their defaults.");
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Storage"
        description="What this browser keeps. Nothing here is uploaded, and nothing is shared with your account."
      />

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
            onClick={clearHistory}
            disabled={historyCount === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-40"
          >
            <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
            Clear
          </button>
        </li>

        <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Playback preferences</span>
            <span className="block text-xs text-muted-foreground">
              Quality, autoplay and volume normalisation.
            </span>
          </span>
          <button
            type="button"
            onClick={resetPlayback}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconRefresh aria-hidden stroke={1.8} className="size-3.5" />
            Reset
          </button>
        </li>
      </ul>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        Audio is never downloaded: every play streams straight from the catalogue, so there is no
        media cache to clear.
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
