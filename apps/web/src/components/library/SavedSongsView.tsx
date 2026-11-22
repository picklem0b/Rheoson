"use client";

import { IconBookmark, IconPlayerPlay, IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { useHiddenTracks } from "@/hooks/useHiddenTracks";
import { useLibrary } from "@/hooks/usePreviewPlayer";
import { playQueue } from "@/lib/previewPlayer";

/**
 * The saved list as its own screen, so a save is something you can open and
 * read rather than only a play button on the Library index.
 */
export function SavedSongsView() {
  const { liked } = useLibrary();
  const { hidden } = useHiddenTracks();
  const [mounted, setMounted] = useState(false);

  /* The library lives in localStorage, so the first paint is the server's. */
  useEffect(() => {
    setMounted(true);
  }, []);

  const playable = liked.filter((track) => !hidden.includes(track.id));
  const minutes = Math.round(liked.reduce((sum, track) => sum + track.durationSeconds, 0) / 60);

  if (!mounted) {
    return (
      <div className="flex flex-col gap-3" aria-busy>
        <div className="h-12 w-52 animate-pulse rounded-xl bg-secondary/60" />
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-14 animate-pulse rounded-xl bg-secondary/30" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow text-muted-foreground">
            {liked.length} {liked.length === 1 ? "song" : "songs"}
            {liked.length > 0 ? ` · ${minutes} min` : ""}
          </p>
          <p className="mt-1 font-display text-[24px] leading-none tracking-[-0.015em]">
            Everything you kept
          </p>
        </div>

        <button
          type="button"
          onClick={() => playQueue(playable)}
          disabled={playable.length === 0}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <IconPlayerPlay aria-hidden stroke={2} className="size-4" />
          Play all
        </button>
      </header>

      {liked.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-foreground/25 px-5 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
            <IconBookmark aria-hidden stroke={1.5} className="size-5" />
          </span>
          <p className="font-display text-[24px] leading-tight">Nothing saved yet</p>
          <p className="max-w-xs text-[11.5px] leading-relaxed text-muted-foreground">
            Tap the bookmark beside any song and it lands here — on this device, ready to play.
          </p>
          <Link
            href="/discover"
            className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-[11px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <IconSearch aria-hidden stroke={2} className="size-3.5" />
            Find something
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col">
          {liked.map((track) => (
            <TrackRow key={track.id} track={track} queue={liked} />
          ))}
        </ul>
      )}
    </div>
  );
}
