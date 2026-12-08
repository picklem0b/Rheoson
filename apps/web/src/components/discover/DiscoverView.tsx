"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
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
import { type KeyboardEvent, type UIEvent, useEffect, useRef, useState } from "react";

import { PlayerSheet } from "@/components/player/PlayerSheet";
import { PlaylistPicker } from "@/components/player/PlaylistPicker";
import { TrackArtwork } from "@/components/player/TrackArtwork";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePreferences } from "@/hooks/usePreferences";
import { useLibrary, usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { pausePlayback, playPreview, playQueue, togglePlayback } from "@/lib/previewPlayer";
import { providerLabel } from "@/lib/providers";
import { readRecentTracks } from "@/lib/recentTracks";
import { trackKind } from "@/lib/trackKind";
import { playableSeconds } from "@/lib/trackPlayback";
import { displayArtist, displayTitle } from "@/lib/trackTitle";

type Reel = { track: Track; label: string };
type Payload = { reels?: Reel[]; error?: string };
type Status = "loading" | "ready" | "error";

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
    <div className="flex h-full w-full flex-col gap-4 rounded-xl border border-border/50 bg-card p-4">
      <Skeleton className="h-6 w-40 rounded-full" />
      <Skeleton className="mx-auto mt-6 aspect-square w-full max-w-[19rem] rounded-xl" />
      <div className="mt-auto space-y-2">
        <Skeleton className="h-5 w-2/3 rounded" />
        <Skeleton className="h-3 w-1/3 rounded" />
      </div>
    </div>
  );
}

/**
 * Discover is a reel feed: one record fills the card, a swipe settles on the
 * next, and a preview only starts after the listener asks for sound once.
 */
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
  const [soundOn, setSoundOn] = useState(false);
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

    /* Advanced settings decide which catalogues and song shapes feed the reels;
       30-second preview cards stay in the feed like any other. */
    for (const provider of preferences.searchProviders) {
      query.append("provider", provider);
    }

    for (const kind of preferences.searchKinds) {
      query.append("kind", kind);
    }

    setStatus("loading");
    setError(null);

    fetch(`/api/discover?${query.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as Payload | null;

        if (!response.ok) {
          throw new Error(body?.error ?? "Discover is unavailable right now.");
        }

        setReels(body?.reels ?? []);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : "Discover is unavailable right now.");
        setStatus("error");
      });

    return () => controller.abort();
  }, [attempt, preferences.searchKinds, preferences.searchProviders, seed]);

  /* Discover has no player bar, so a full-length track carried in from Home
     would play with nothing to pause it. Arriving here silences the shared
     player; the reel's own button is the only way sound starts on this page. */
  useEffect(() => {
    pausePlayback();
  }, []);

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

  /* The preview stops itself; this rolls the feed to the next card. */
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

  function goTo(index: number) {
    const container = containerRef.current;
    const next = Math.min(Math.max(index, 0), reels.length - 1);

    if (!container) {
      return;
    }

    container.scrollTo({
      top: next * container.clientHeight,
      behavior: motionIsReduced() ? "auto" : "smooth",
    });
    setActive(next);
    enableSoundFromScroll();
  }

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

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      goTo(active + 1);
    }

    if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      goTo(active - 1);
    }
  }

  /* Scrolling is a gesture of its own, so the next reel starts playing once the
     reader lands on it. Browsers that block audio until activation stay quiet
     until the play button is pressed. */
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
  /* Up next is this feed, not the global queue: a page of 30-second cards must
     not list full-length tracks carried over from somewhere else. */
  const feedTracks = reels.map((reel) => reel.track);
  const upcoming = reels.slice(active + 1, active + 4).map((reel, offset) => ({
    reel,
    position: active + 1 + offset,
  }));
  /* No player bar on this page, so the reel keeps the height the bar would
     have taken. */
  const reelBox = "h-[calc(100svh-14.5rem)] max-h-[54rem] min-h-[24rem]";

  return (
    <div className="flex flex-col gap-3">
      <h1 className="sr-only">Discover</h1>

      <div className="flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-tight">Reels</p>
          <p aria-live="polite" className="truncate text-[11px] text-muted-foreground">
            {playingReel ? playingReel.track.title : `${reels.length} picks`}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            containerRef.current?.scrollTo({ top: 0 });
            setActive(0);
            setAttempt((value) => value + 1);
          }}
        >
          <IconRefresh aria-hidden stroke={1.8} />
          Refresh
        </Button>
      </div>

      {status === "loading" ? (
        <div aria-hidden className={`${reelBox} overflow-hidden rounded-xl`}>
          <ReelSkeleton />
        </div>
      ) : null}

      {status === "error" ? (
        <div
          role="alert"
          className="flex min-h-[50svh] flex-col items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/50 px-5 text-center"
        >
          <IconMusic aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">Couldn't load Discover</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </Button>
        </div>
      ) : null}

      {status === "ready" && reels.length === 0 ? (
        <div className="flex min-h-[50svh] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/60 px-5 text-center">
          <IconMusic aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">No previews right now</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            Discover plays 30-second previews only. Turn on a preview catalogue in Advanced settings
            and refresh.
          </p>
        </div>
      ) : null}

      {status === "ready" && reels.length > 0 ? (
        <div className="relative">
          <section
            ref={containerRef}
            onScroll={handleScroll}
            onKeyDown={handleKeys}
            aria-label="Discover reels"
            className={`${reelBox} snap-y snap-mandatory touch-pan-y overflow-y-auto overscroll-contain rounded-xl outline-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
          >
            {reels.map((reel, index) => {
              const { track } = reel;
              const isCurrent = currentTrack?.id === track.id;
              const playing = playingId === track.id;
              const loading = loadingId === track.id;
              const saved = isSaved(track.id);
              const kind = trackKind(track);
              const progress =
                isCurrent && duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

              return (
                <article
                  key={`${track.provider}-${track.id}`}
                  aria-roledescription="reel"
                  aria-label={`${index + 1} of ${reels.length}: ${displayTitle(track)} by ${displayArtist(track)}`}
                  className="relative flex h-full w-full snap-start flex-col overflow-hidden rounded-xl border border-border/50 bg-card"
                >
                  {track.artworkUrl ? (
                    // biome-ignore lint/performance/noImgElement: catalogue artwork rotates between CDN hosts
                    <img
                      src={track.artworkUrl}
                      alt=""
                      loading={index === 0 ? "eager" : "lazy"}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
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
                      <Badge
                        variant="secondary"
                        className="h-auto rounded-full border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-white/85 uppercase backdrop-blur"
                      >
                        {reel.label}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="h-auto rounded-full bg-black/25 px-2 py-1 text-[10px] font-medium text-white/70 tabular-nums backdrop-blur"
                      >
                        {index + 1}/{reels.length}
                      </Badge>
                    </div>

                    <div className="flex min-h-0 flex-1 items-center justify-center py-2">
                      <div
                        className={`relative flex h-full items-center justify-center transition-transform duration-700 ${
                          playing ? "scale-[1.015]" : "scale-100"
                        }`}
                      >
                        <div className="aspect-square h-full max-h-[min(21rem,46svh)] w-auto max-w-full overflow-hidden rounded-lg border border-white/15 bg-secondary shadow-[0_28px_70px_-28px_rgba(0,0,0,0.95)]">
                          <TrackArtwork
                            track={track}
                            className="size-full"
                            iconClassName="size-10"
                          />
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
                        {displayTitle(track)}
                      </h2>

                      {track.artistId ? (
                        <Link
                          href={`/artist/${track.artistId}?provider=${track.provider}`}
                          className="inline-block max-w-full truncate text-[13px] text-white/75 underline-offset-4 outline-none transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white/40"
                        >
                          {displayArtist(track)}
                        </Link>
                      ) : (
                        <p className="truncate text-[13px] text-white/75">{displayArtist(track)}</p>
                      )}

                      {track.releaseTitle && track.releaseTitle !== displayTitle(track) ? (
                        <p className="truncate text-[11px] text-white/50">{track.releaseTitle}</p>
                      ) : null}

                      <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-white/55 tabular-nums">
                        <span>{formatDuration(playableSeconds(track))}</span>
                        <span aria-hidden>·</span>
                        <span>{providerLabel(track.provider)}</span>
                        {track.previewSeconds ? (
                          <span className="rounded-full border border-white/25 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.06em] text-white/80 uppercase">
                            {track.previewSeconds}s preview
                          </span>
                        ) : null}
                        {track.genre ? (
                          <span className="rounded-full border border-white/20 px-1.5 py-0.5 text-[9px] tracking-[0.04em] text-white/70">
                            {track.genre}
                          </span>
                        ) : null}
                        <span
                          title={kind.reason}
                          className="rounded-full border border-white/20 px-1.5 py-0.5 text-[9px] tracking-[0.04em] text-white/70"
                        >
                          {kind.label}
                        </span>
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
                          <span>{formatDuration(duration || playableSeconds(track))}</span>
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleSaved(track)}
                        aria-pressed={saved}
                        className="h-10 rounded-full border-white/20 bg-white/10 px-4 text-[12px] font-semibold text-white backdrop-blur hover:bg-white/20 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                      >
                        {saved ? (
                          <IconBookmarkFilled aria-hidden stroke={1.6} />
                        ) : (
                          <IconBookmark aria-hidden stroke={1.8} />
                        )}
                        {saved ? "Saved" : "Save"}
                      </Button>

                      <Button
                        size="icon"
                        onClick={() =>
                          handlePrimary(
                            reel,
                            index,
                            reels.map((item) => item.track),
                          )
                        }
                        aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
                        className="size-11 rounded-full shadow-[0_12px_28px_-12px_var(--primary)]"
                      >
                        {loading ? (
                          <IconLoader2 aria-hidden stroke={2} className="animate-spin" />
                        ) : playing ? (
                          <IconPlayerPause aria-hidden stroke={2} />
                        ) : (
                          <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5" />
                        )}
                      </Button>

                      <Button
                        variant="secondary"
                        size="icon"
                        onClick={() => setPlaylistTrack(track)}
                        aria-label={`Add ${track.title} to a playlist`}
                        className="size-11 rounded-full border-white/20 bg-white/10 text-white/85 backdrop-blur hover:bg-white/20 hover:text-white"
                      >
                        <IconPlus aria-hidden stroke={2} />
                      </Button>

                      {track.artistId ? (
                        <Button
                          variant="secondary"
                          size="icon"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/artist/${track.artistId}?provider=${track.provider}`}
                              aria-label={`Go to ${track.artist}`}
                            />
                          }
                          className="size-11 rounded-full border-white/20 bg-white/10 text-white/85 backdrop-blur hover:bg-white/20 hover:text-white"
                        >
                          <IconUserCircle aria-hidden stroke={1.8} className="size-[18px]" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {reels.length > 1 ? (
            <div className="pointer-events-none absolute inset-y-0 right-1.5 flex flex-col items-center justify-center gap-1.5">
              {reels.map((reel, index) => (
                <button
                  key={`${reel.track.provider}-${reel.track.id}-dot`}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`Reel ${index + 1}`}
                  aria-current={index === active}
                  className={`pointer-events-auto w-1.5 rounded-full transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    index === active ? "h-5 bg-white" : "h-1.5 bg-white/35 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {status === "ready" && upcoming.length > 0 ? (
        <section className="rounded-xl border border-border bg-card p-2">
          <div className="flex items-baseline justify-between gap-2 px-1.5 pt-0.5 pb-1">
            <p className="text-[12px] font-semibold">Up next</p>
            <span className="text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
              30-second previews
            </span>
          </div>

          <ul className="flex flex-col gap-0.5">
            {upcoming.map(({ reel, position }) => (
              <li key={`${reel.track.provider}-${reel.track.id}-next`}>
                <button
                  type="button"
                  onClick={() => {
                    goTo(position);
                    playQueue(feedTracks, position);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <TrackArtwork
                    track={reel.track}
                    className="size-9 rounded-md border border-border"
                    iconClassName="size-4"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">
                      {displayTitle(reel.track)}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {displayArtist(reel.track)}
                    </span>
                  </span>

                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {formatDuration(playableSeconds(reel.track))}
                  </span>

                  <IconPlayerPlay
                    aria-hidden
                    stroke={1.9}
                    className="size-3.5 shrink-0 text-muted-foreground"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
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
