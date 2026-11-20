"use client";

import { formatDuration } from "@music/shared";
import {
  IconChevronDown,
  IconMicrophone2,
  IconMusic,
  IconPlaylist,
  IconPlaylistAdd,
  IconUserCircle,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { usePreferences } from "@/hooks/usePreferences";
import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { seekTo } from "@/lib/previewPlayer";

import { LikeButton } from "./LikeButton";
import { LyricsPanel } from "./LyricsPanel";
import { PlaybackControls } from "./PlaybackControls";
import { PlayerSheet } from "./PlayerSheet";
import { PlaylistPicker } from "./PlaylistPicker";
import { ProgressSlider } from "./ProgressSlider";
import { QueuePanel } from "./QueuePanel";

type Sheet = "queue" | "lyrics" | "playlist" | null;

export function NowPlayingView() {
  const router = useRouter();
  const { track, queue, error } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(250);
  const { preferences } = usePreferences();
  const [sheet, setSheet] = useState<Sheet>(null);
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

  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-x-hidden">
      {showBackdrop ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          {track.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img
              src={track.artworkUrl}
              alt=""
              className="size-full scale-150 object-cover opacity-45 blur-3xl saturate-150"
            />
          ) : (
            <div className="size-full bg-[radial-gradient(circle_at_30%_20%,var(--primary),transparent_65%)] opacity-40" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/75 to-background" />
        </div>
      ) : null}

      <header className="flex shrink-0 items-center justify-between px-3 pt-[max(0.6rem,env(safe-area-inset-top))]">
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
          onClick={() => setSheet("playlist")}
          aria-label="Add to a playlist"
          className="grid size-10 place-items-center rounded-full text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
        >
          <IconPlaylistAdd aria-hidden stroke={1.8} className="size-[19px]" />
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="relative mx-auto aspect-square w-full max-w-[min(19rem,44svh)] overflow-hidden rounded-[1.75rem] border border-border/50 bg-secondary shadow-[0_35px_70px_-30px_rgba(0,0,0,0.7)] motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-500">
          {track.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img src={track.artworkUrl} alt="" className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground">
              <IconMusic aria-hidden className="size-10" />
            </span>
          )}
        </div>

        <div className="mt-6 flex items-start gap-3">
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

          <LikeButton track={track} />
        </div>

        {error ? (
          <p
            role="status"
            className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-[11px] text-destructive"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-4">
          <ProgressSlider position={position} duration={total} onSeek={seekTo} />
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground tabular-nums">
            <span>{formatDuration(position)}</span>
            <span>{formatDuration(total)}</span>
          </div>
        </div>

        <div className="mt-3">
          <PlaybackControls />
        </div>

        <div className="mt-auto grid grid-cols-4 gap-1 pt-6">
          <ActionButton label="Lyrics" onClick={() => setSheet("lyrics")}>
            <IconMicrophone2 aria-hidden stroke={1.7} className="size-[19px]" />
          </ActionButton>

          <ActionButton
            label="Queue"
            badge={queue.length > 0 ? String(queue.length) : undefined}
            onClick={() => setSheet("queue")}
          >
            <IconPlaylist aria-hidden stroke={1.7} className="size-[19px]" />
          </ActionButton>

          <ActionButton label="Add" onClick={() => setSheet("playlist")}>
            <IconPlaylistAdd aria-hidden stroke={1.7} className="size-[19px]" />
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
      </main>

      <PlayerSheet
        open={sheet === "queue"}
        onClose={() => setSheet(null)}
        title="Queue"
        subtitle={`${queue.length} ${queue.length === 1 ? "track" : "tracks"} from where you pressed play`}
      >
        <QueuePanel />
      </PlayerSheet>

      <PlayerSheet
        open={sheet === "lyrics"}
        onClose={() => setSheet(null)}
        title="Lyrics"
        subtitle={`${track.title} · ${track.artist}`}
      >
        <LyricsPanel track={track} />
      </PlayerSheet>

      <PlayerSheet
        open={sheet === "playlist"}
        onClose={() => setSheet(null)}
        title="Add to playlist"
        subtitle={track.title}
      >
        <PlaylistPicker track={track} />
      </PlayerSheet>
    </div>
  );
}

type ActionButtonProps = {
  label: string;
  badge?: string;
  onClick: () => void;
  children: React.ReactNode;
};

function ActionButton({ label, badge, onClick, children }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      {children}
      {label}
      {badge ? (
        <span className="absolute top-0 right-1/2 translate-x-3.5 rounded-full bg-primary px-1 text-[8px] leading-[13px] font-bold text-primary-foreground">
          {badge}
        </span>
      ) : null}
    </button>
  );
}
