"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
  IconArrowUp,
  IconBookmark,
  IconBookmarkFilled,
  IconLoader2,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconRefresh,
  IconUserCircle,
} from "@tabler/icons-react";
import Link from "next/link";
import { type UIEvent, useEffect, useRef, useState } from "react";
import { PlayerSheet } from "@/components/player/PlayerSheet";
import { PlaylistPicker } from "@/components/player/PlaylistPicker";
import { usePreferences } from "@/hooks/usePreferences";
import { useLibrary, usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { playPreview, playQueue, togglePlayback } from "@/lib/previewPlayer";
import { readRecentTracks } from "@/lib/recentTracks";

type Reel = { track: Track; label: string };
type Payload = { reels?: Reel[]; error?: string };
type Status = "loading" | "ready" | "error";

/** The auto-advance jump follows both the OS setting and the in-app switch. */
function motionIsReduced(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.reduceMotion === "true"
  );
}

function ReelSkeleton() {
  return (
    <div className="flex h-full w-full snap-start flex-col gap-4 rounded-[3px] border border-border/50 bg-card p-4">
      <div className="h-7 w-40 animate-pulse rounded-full bg-secondary" />
      <div className="mx-auto mt-6 aspect-square w-full max-w-[19rem] animate-pulse rounded-[2px] bg-secondary" />
      <div className="mt-auto space-y-2">
        <div className="h-5 w-2/3 animate-pulse rounded bg-secondary" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-secondary/70" />
      </div>
    </div>
  );
}

export function DiscoverView() {
  const { preferences } = usePreferences();
  const { track: currentTrack, playingId, loadingId } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress();
  const { isSaved, toggleSaved } = useLibrary();

  const [status, setStatus] = useState<Status>("loading");
  const [reels, setReels] = useState<Reel[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState(0);
  /* Audio may only start after a gesture, so the feed stays quiet until the
     listener presses play once. After that, reels preview themselves. */
  const [soundOn, setSoundOn] = useState(false);
  /* The reel being filed into a playlist. */
  const [playlistTrack, setPlaylistTrack] = useState<Track | null>(null);

  const [seed] = useState(() => readRecentTracks());
  const containerRef = useRef<HTMLDivElement>(null);
  const manualPauseRef = useRef(false);
  const activeRef = useRef(0);
  const settleTimerRef = useRef<number | null>(null);

  activeRef.current = active;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    const artists = [...new Set(seed.map((track) => track.artist))].slice(0, 2);

    for (const artist of artists) {
      query.append("artist", artist);
    }

    if (attempt > 0) {
      query.set("retry", String(attempt));
    }

    setStatus("loading");
    setError(null);

    fetch(`/api/discover?${query.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as Payload | null;

        if (!response.ok) {
          throw new Error(body?.error ?? "The catalogue did not answer.");
        }

        setReels(body?.reels ?? []);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : "The catalogue did not answer.");
        setStatus("error");
      });

    return () => controller.abort();
  }, [attempt, seed]);

  /* A swiped-in reel previews itself, but only after the listener has opted into
     sound by pressing play. The first card never autoplays on load. */
  useEffect(() => {
    manualPauseRef.current = false;

    if (!soundOn || !preferences.reelAutoplay) {
      return;
    }

    const reel = reels[active];

    if (!reel || currentTrack?.id === reel.track.id) {
      return;
    }

    void playPreview(
      reel.track,
      reels.map((item) => item.track),
      preferences.previewLength,
    );
  }, [
    active,
    currentTrack?.id,
    preferences.previewLength,
    preferences.reelAutoplay,
    reels,
    soundOn,
  ]);

  /* The preview stops itself; this rolls the feed to the next card, matching the
     "Auto-advance" switch in Discovery settings. */
  useEffect(() => {
    if (!soundOn || !preferences.reelAutoplay) {
      return;
    }

    const timer = window.setTimeout(
      () => {
        if (manualPauseRef.current || activeRef.current !== active) {
          return;
        }

        const next = active + 1;
        const container = containerRef.current;

        if (next < reels.length && container) {
          container.scrollTo({
            top: next * container.clientHeight,
            behavior: motionIsReduced() ? "auto" : "smooth",
          });
        }
      },
      preferences.previewLength * 1000 + 400,
    );

    return () => window.clearTimeout(timer);
  }, [active, preferences.previewLength, preferences.reelAutoplay, reels.length, soundOn]);

  /* Swiping is deliberately deliberate: a drag has to pass half the card before
     it changes the reel, and a hard flick still moves exactly one card. */
  function handleScroll(event: UIEvent<HTMLDivElement>) {
    const container = event.currentTarget;
    const height = container.clientHeight;

    if (height === 0) {
      return;
    }

    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }

    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;

      const current = activeRef.current;
      const ratio = container.scrollTop / height;
      const moved = ratio - current;

      if (Math.abs(moved) < 0.5) {
        /* A light swipe springs back instead of costing a track. */
        container.scrollTo({
          top: current * height,
          behavior: motionIsReduced() ? "auto" : "smooth",
        });
        return;
      }

      const next = moved > 0 ? Math.min(current + 1, reels.length - 1) : Math.max(current - 1, 0);

      container.scrollTo({
        top: next * height,
        behavior: motionIsReduced() ? "auto" : "smooth",
      });

      if (next !== current) {
        setActive(next);
        enableSoundFromScroll();
      }
    }, 140);
  }

  /* Scrolling is a gesture of its own, so the next reel starts playing once the
     reader lands on it. Browsers that block audio until activation just stay
     quiet until the play button is pressed. */
  function enableSoundFromScroll() {
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } })
      .userActivation;

    if (activation?.hasBeenActive === false) {
      return;
    }

    manualPauseRef.current = false;
    setSoundOn(true);
  }

  function handlePrimary(reel: Reel, index: number, tracks: Track[]) {
    setSoundOn(true);
    manualPauseRef.current = false;

    if (currentTrack?.id === reel.track.id && playingId === reel.track.id) {
      manualPauseRef.current = true;
      void togglePlayback();
      return;
    }

    playQueue(tracks, index);
  }

  const playingReel = reels.find((reel) => reel.track.id === playingId);

  return (
    <div className="flex flex-col gap-3">
      <h1 className="sr-only">Discover</h1>

      <div className="flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-tight">Reels</p>
          <p aria-live="polite" className="text-[11px] text-muted-foreground">
            {playingReel ? `Playing ${playingReel.track.title}` : "Swipe up for the next track"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            containerRef.current?.scrollTo({ top: 0 });
            setActive(0);
            setAttempt((value) => value + 1);
          }}
          aria-label="Load a fresh set of reels"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:border-border hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconRefresh aria-hidden stroke={1.8} className="size-3.5" />
          Refresh
        </button>
      </div>

      {status === "loading" ? (
        <div
          aria-hidden
          className="h-[calc(100svh-18.5rem)] min-h-[22rem] max-h-[44rem] overflow-hidden rounded-[3px]"
        >
          <ReelSkeleton />
        </div>
      ) : null}

      {status === "error" ? (
        <div
          role="alert"
          className="flex min-h-[50svh] flex-col items-center justify-center gap-2 rounded-[3px] border border-border/60 bg-card/50 px-5 text-center"
        >
          <IconMusic aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">Discover needs the catalogue</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-2 rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Try again
          </button>
        </div>
      ) : null}

      {status === "ready" && reels.length === 0 ? (
        <div className="flex min-h-[50svh] flex-col items-center justify-center gap-2 rounded-[3px] border border-dashed border-border/60 px-5 text-center">
          <IconMusic aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">No reels right now</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            The catalogue had nothing to surface. Refresh in a moment.
          </p>
        </div>
      ) : null}

      {status === "ready" && reels.length > 0 ? (
        <>
          <section
            ref={containerRef}
            onScroll={handleScroll}
            aria-label="Discover reels"
            className="h-[calc(100svh-18.5rem)] max-h-[44rem] min-h-[22rem] touch-pan-y overflow-y-auto overscroll-contain rounded-[3px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {reels.map((reel, index) => {
              const { track } = reel;
              const isCurrent = currentTrack?.id === track.id;
              const playing = playingId === track.id;
              const loading = loadingId === track.id;
              const saved = isSaved(track.id);
              const progress =
                isCurrent && duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

              return (
                <article
                  key={`${track.provider}-${track.id}`}
                  aria-roledescription="reel"
                  aria-label={`${index + 1} of ${reels.length}: ${track.title} by ${track.artist}`}
                  className="relative flex h-full w-full flex-col overflow-hidden rounded-[3px] border border-border/50 bg-card"
                >
                  {track.artworkUrl ? (
                    // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                    <img
                      src={track.artworkUrl}
                      alt=""
                      loading={index === 0 ? "eager" : "lazy"}
                      className={`pointer-events-none absolute inset-0 size-full scale-125 object-cover transition-opacity duration-700 ${
                        preferences.moodBackdrop ? "opacity-40 blur-3xl" : "opacity-20 blur-2xl"
                      }`}
                    />
                  ) : null}

                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,8,12,0.35),rgba(6,8,12,0.55)_45%,rgba(6,8,12,0.92))]"
                  />

                  <div className="relative flex h-full flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-white/85 uppercase backdrop-blur">
                        {reel.label}
                      </span>
                      <span className="rounded-full bg-black/25 px-2 py-1 text-[10px] font-medium text-white/70 tabular-nums backdrop-blur">
                        {index + 1}/{reels.length}
                      </span>
                    </div>

                    <div className="flex min-h-0 flex-1 items-center justify-center py-3">
                      <div
                        className={`relative flex h-full items-center justify-center transition-transform duration-700 ${
                          playing ? "scale-[1.015]" : "scale-100"
                        }`}
                      >
                        <div className="aspect-square h-full max-h-[19rem] overflow-hidden rounded-[2px] border border-white/15 bg-secondary shadow-[0_28px_70px_-28px_rgba(0,0,0,0.95)]">
                          {track.artworkUrl ? (
                            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                            <img
                              src={track.artworkUrl}
                              alt={`Artwork for ${track.title}`}
                              loading={index === 0 ? "eager" : "lazy"}
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="grid size-full place-items-center text-muted-foreground">
                              <IconMusic aria-hidden className="size-10" />
                            </span>
                          )}
                        </div>

                        {playing ? (
                          <span
                            aria-hidden
                            className="absolute right-3 bottom-3 flex h-3.5 items-end gap-0.5 rounded-full bg-black/40 px-2 py-1 backdrop-blur"
                          >
                            <span className="h-full w-0.5 origin-bottom animate-[equalize_900ms_ease-in-out_infinite] rounded-full bg-white" />
                            <span className="h-full w-0.5 origin-bottom animate-[equalize_700ms_ease-in-out_infinite_120ms] rounded-full bg-white" />
                            <span className="h-full w-0.5 origin-bottom animate-[equalize_1100ms_ease-in-out_infinite_240ms] rounded-full bg-white" />
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h2 className="line-clamp-2 text-[22px] leading-tight font-semibold tracking-tight text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.7)]">
                        {track.title}
                      </h2>

                      {track.artistId ? (
                        <Link
                          href={`/artist/${track.artistId}`}
                          className="inline-block max-w-full truncate text-[13px] text-white/75 underline-offset-4 outline-none transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white/40"
                        >
                          {track.artist}
                        </Link>
                      ) : (
                        <p className="truncate text-[13px] text-white/75">{track.artist}</p>
                      )}

                      <p className="text-[11px] text-white/55 tabular-nums">
                        {formatDuration(track.durationSeconds)} ·{" "}
                        {track.provider === "audius" ? "Audius" : "Jamendo"}
                      </p>
                    </div>

                    {isCurrent ? (
                      <div className="mt-3">
                        <div className="h-1 overflow-hidden rounded-full bg-white/15">
                          <span
                            className="block h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div className="mt-1 flex justify-between text-[10px] text-white/50 tabular-nums">
                          <span>{formatDuration(position)}</span>
                          <span>{formatDuration(duration || track.durationSeconds)}</span>
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSaved(track)}
                        aria-pressed={saved}
                        aria-label={
                          saved ? `Remove ${track.title} from saved songs` : `Save ${track.title}`
                        }
                        className={`inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] font-semibold outline-none transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-200 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/40 ${
                          saved
                            ? "bg-primary text-primary-foreground shadow-[0_10px_24px_-12px_var(--primary)]"
                            : "border border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/20"
                        }`}
                      >
                        {saved ? (
                          <IconBookmarkFilled aria-hidden stroke={1.6} className="size-4" />
                        ) : (
                          <IconBookmark aria-hidden stroke={1.8} className="size-4" />
                        )}
                        {saved ? "Saved" : "Save"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handlePrimary(
                            reel,
                            index,
                            reels.map((item) => item.track),
                          )
                        }
                        aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
                        className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_28px_-12px_var(--primary)] outline-none transition-transform duration-200 hover:scale-105 active:scale-90 focus-visible:ring-2 focus-visible:ring-white/40"
                      >
                        {loading ? (
                          <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
                        ) : playing ? (
                          <IconPlayerPause aria-hidden stroke={2} className="size-4" />
                        ) : (
                          <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5 size-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setPlaylistTrack(track)}
                        aria-label={`Add ${track.title} to a playlist`}
                        title="Add to playlist"
                        className="grid size-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-white/85 backdrop-blur outline-none transition-colors hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40"
                      >
                        <IconPlus aria-hidden stroke={2} className="size-4" />
                      </button>

                      {track.artistId ? (
                        <Link
                          href={`/artist/${track.artistId}`}
                          aria-label={`Go to ${track.artist}`}
                          title="Go to artist"
                          className="grid size-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-white/85 backdrop-blur outline-none transition-colors hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40"
                        >
                          <IconUserCircle aria-hidden stroke={1.8} className="size-[18px]" />
                        </Link>
                      ) : null}
                    </div>

                    <p className="mt-2 text-[10px] leading-relaxed text-white/45">
                      {soundOn
                        ? `Previews stop at ${preferences.previewLength}s — press play for the whole track.`
                        : "Press play once and every reel previews as you swipe."}
                    </p>

                    {index === 0 && reels.length > 1 ? (
                      <span
                        aria-hidden
                        className="mt-2 inline-flex items-center justify-center gap-1 self-center text-[10px] font-medium text-white/50"
                      >
                        <IconArrowUp stroke={1.8} className="size-3 motion-safe:animate-bounce" />
                        Swipe up
                      </span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </section>

          <p className="px-1 text-center text-[11px] text-muted-foreground/70">
            Saved reels land in Library → Saved songs. The + files a reel into any playlist.
          </p>
        </>
      ) : null}

      <PlayerSheet
        open={playlistTrack !== null}
        onClose={() => setPlaylistTrack(null)}
        title="Add to playlist"
        subtitle={playlistTrack?.title}
      >
        {playlistTrack ? (
          <PlaylistPicker track={playlistTrack} onAdded={() => setPlaylistTrack(null)} />
        ) : null}
      </PlayerSheet>
    </div>
  );
}
