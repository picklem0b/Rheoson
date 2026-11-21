"use client";

import type { Artist } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
  IconChevronDown,
  IconDots,
  IconMicrophone2,
  IconMusic,
  IconPlaylist,
  IconPlaylistAdd,
  IconUserCircle,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useFollows } from "@/hooks/useFollows";
import { usePreferences } from "@/hooks/usePreferences";
import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { openPlayerPanel, togglePlayerPanel } from "@/lib/playerPanels";
import { seekTo } from "@/lib/previewPlayer";

import { PlaybackControls } from "./PlaybackControls";
import { ProgressSlider } from "./ProgressSlider";
import { SaveButton } from "./SaveButton";

export function NowPlayingView() {
  const router = useRouter();
  const { track, queue, error } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(250);
  const { preferences } = usePreferences();
  const { isFollowing, toggle: toggleFollow } = useFollows();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function close() {
    const state = window.history.state as { idx?: number } | null;

    if ((state?.idx ?? 0) > 0) {
      router.back();
      return;
    }

    router.push("/");
  }

  if (!track) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-secondary text-muted-foreground">
          <IconMusic aria-hidden stroke={1.4} className="size-7" />
        </span>
        <div className="space-y-1">
          <p className="text-base font-semibold">Nothing is playing</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            Pick a track from Home, Search or your Library and it opens here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={close}
            className="rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Go back
          </button>
          <Link
            href="/search"
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Find music
          </Link>
        </div>
      </div>
    );
  }

  const total = duration > 0 ? duration : track.durationSeconds;
  const showBackdrop = mounted && preferences.moodBackdrop;
  const artistHref = track.artistId ? `/artist/${track.artistId}` : null;
  const artist: Artist | null = track.artistId
    ? {
        id: track.artistId,
        provider: track.provider,
        name: track.artist,
        handle: null,
        artworkUrl: track.artworkUrl,
        permalinkUrl: null,
      }
    : null;
  const following = isFollowing(track.artistId);

  return (
    <div className="relative isolate min-h-svh overflow-x-hidden">
      {showBackdrop ? (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          {track.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img
              src={track.artworkUrl}
              alt=""
              className="size-full scale-150 object-cover opacity-40 blur-3xl saturate-150"
            />
          ) : (
            <div className="size-full bg-[radial-gradient(circle_at_30%_20%,var(--primary),transparent_65%)] opacity-40" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
        </div>
      ) : null}

      <header
        className="fixed inset-x-0 top-0 z-30 border-b border-border/40 backdrop-blur-xl backdrop-saturate-150"
        style={{
          backgroundColor: "color-mix(in oklab, var(--background) 72%, transparent)",
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="mx-auto flex h-14 w-full max-w-md items-center justify-between px-3">
          <button
            type="button"
            onClick={close}
            aria-label="Close now playing"
            className="grid size-10 place-items-center rounded-full text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
          >
            <IconChevronDown aria-hidden stroke={2} className="size-5" />
          </button>

          <p className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground/80 uppercase">
            Now playing
          </p>

          <button
            type="button"
            onClick={() => togglePlayerPanel("menu")}
            aria-label="Player options"
            title="Player options"
            className="relative grid size-10 place-items-center rounded-full text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
          >
            <IconDots aria-hidden stroke={2} className="size-5" />
            {queue.length > 0 ? (
              <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] leading-4 font-bold text-primary-foreground">
                {queue.length}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-5 pt-[calc(3.5rem+env(safe-area-inset-top)+0.5rem)] pb-28">
        {/* The cover and transport fill the screen; the sections start below it. */}
        <div className="flex min-h-[min(calc(100svh-5.5rem),46rem)] flex-col justify-center">
          <div className="relative mx-auto aspect-square w-full max-w-[min(17.5rem,36svh)] overflow-hidden rounded-[1.75rem] border border-border/50 bg-secondary shadow-[0_35px_70px_-30px_rgba(0,0,0,0.7)] motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-500">
            {track.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img
                src={track.artworkUrl}
                alt=""
                draggable={false}
                className="size-full object-cover"
              />
            ) : (
              <span className="grid size-full place-items-center text-muted-foreground">
                <IconMusic aria-hidden className="size-10" />
              </span>
            )}
          </div>

          <div className="mt-5 flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[22px] leading-tight font-semibold tracking-tight">
                {track.title}
              </h1>
              {artistHref ? (
                <Link
                  href={artistHref}
                  className="mt-1 inline-block max-w-full truncate text-[13px] text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  {track.artist}
                </Link>
              ) : (
                <p className="mt-1 truncate text-[13px] text-muted-foreground">{track.artist}</p>
              )}
            </div>

            <SaveButton track={track} />
          </div>

          {error ? (
            <p
              role="status"
              className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-[11px] text-destructive"
            >
              {error}
            </p>
          ) : null}

          <div className="mt-3">
            <ProgressSlider position={position} duration={total} onSeek={seekTo} />
            <div className="mt-1 flex justify-between text-[10px] text-muted-foreground tabular-nums">
              <span>{formatDuration(position)}</span>
              <span>{formatDuration(total)}</span>
            </div>
          </div>

          <div className="mt-2">
            <PlaybackControls />
          </div>

          <div className="mt-4 grid grid-cols-4 gap-1">
            <ActionButton label="Lyrics" onClick={() => openPlayerPanel("lyrics")}>
              <IconMicrophone2 aria-hidden stroke={1.7} className="size-[19px]" />
            </ActionButton>

            <ActionButton label="Add" onClick={() => openPlayerPanel("playlist")}>
              <IconPlaylistAdd aria-hidden stroke={1.7} className="size-[19px]" />
            </ActionButton>

            <ActionButton label="Queue" onClick={() => openPlayerPanel("queue")}>
              <IconPlaylist aria-hidden stroke={1.7} className="size-[19px]" />
            </ActionButton>

            {artistHref ? (
              <Link
                href={artistHref}
                className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <IconUserCircle aria-hidden stroke={1.7} className="size-[19px]" />
                Artist
              </Link>
            ) : (
              <span className="flex flex-col items-center gap-1 py-1.5 text-[10px] text-muted-foreground/40">
                <IconUserCircle aria-hidden stroke={1.7} className="size-[19px]" />
                Artist
              </span>
            )}
          </div>

          {artist && artistHref ? (
            <section className="mt-4 flex items-center gap-3 rounded-2xl border border-border/50 bg-card/40 p-3">
              <Link
                href={artistHref}
                aria-label={`Open ${track.artist}`}
                className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-border/50 bg-secondary outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {track.artworkUrl ? (
                  // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                  <img src={track.artworkUrl} alt="" className="size-full object-cover" />
                ) : (
                  <IconUserCircle
                    aria-hidden
                    stroke={1.5}
                    className="size-5 text-muted-foreground"
                  />
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Artist
                </p>
                <Link
                  href={artistHref}
                  className="block truncate text-[14px] leading-tight font-semibold tracking-tight outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  {track.artist}
                </Link>
              </div>

              <button
                type="button"
                onClick={() => toggleFollow(artist)}
                aria-pressed={following}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold outline-none transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  following
                    ? "border border-border/70 bg-secondary text-foreground"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {following ? "Following" : "Follow"}
              </button>
            </section>
          ) : null}
        </div>
      </main>
    </div>
  );
}

type ActionButtonProps = {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
};

function ActionButton({ label, onClick, children }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      {children}
      {label}
    </button>
  );
}
