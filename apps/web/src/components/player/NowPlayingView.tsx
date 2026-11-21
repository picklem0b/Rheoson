"use client";

import { formatDuration } from "@music/shared";
import {
  IconChevronDown,
  IconChevronRight,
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

import { usePreferences } from "@/hooks/usePreferences";
import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { openPlayerPanel, togglePlayerPanel } from "@/lib/playerPanels";
import { seekTo } from "@/lib/previewPlayer";

import { ArtistAboutCard } from "./ArtistAboutCard";
import { LyricsPreview } from "./LyricsPreview";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressSlider } from "./ProgressSlider";
import { QueuePreview } from "./QueuePreview";
import { SaveButton } from "./SaveButton";

const tabs = [
  { id: "np-about", label: "About" },
  { id: "np-lyrics", label: "Lyrics" },
  { id: "np-queue", label: "Up next" },
] as const;

export function NowPlayingView() {
  const router = useRouter();
  const { track, queue, error } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(250);
  const { preferences } = usePreferences();
  const [tab, setTab] = useState<string>("np-about");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  /* The tab follows the section in the middle of the screen as the page scrolls. */
  useEffect(() => {
    if (!track) {
      return;
    }

    const sections = tabs
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => node !== null);

    if (sections.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visible) {
          setTab(visible.target.id);
        }
      },
      { rootMargin: "-28% 0px -52% 0px", threshold: [0, 0.2, 0.6] },
    );

    for (const section of sections) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, [track]);

  function close() {
    const state = window.history.state as { idx?: number } | null;

    if ((state?.idx ?? 0) > 0) {
      router.back();
      return;
    }

    router.push("/");
  }

  function goToSection(id: string) {
    setTab(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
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

          {/* The options live in the ••• button pinned to the bottom corner. */}
          <span aria-hidden className="size-10" />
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

          <div
            role="tablist"
            aria-label="Now playing sections"
            className="sticky top-[calc(3.5rem+env(safe-area-inset-top)+0.25rem)] z-20 -mx-1 mt-5 flex gap-1 rounded-full border border-border/50 bg-secondary/70 p-1 backdrop-blur-xl"
          >
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => goToSection(item.id)}
                className={`flex-1 rounded-full px-2 py-1.5 text-[11px] font-semibold tracking-tight outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  tab === item.id
                    ? "bg-background text-foreground shadow-[0_2px_10px_-6px_rgba(0,0,0,0.8)] ring-1 ring-border/70"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <section id="np-about" className="scroll-mt-28 pt-6">
          <ArtistAboutCard
            artistId={track.artistId}
            artistName={track.artist}
            artworkUrl={track.artworkUrl}
          />
        </section>

        <section id="np-lyrics" className="scroll-mt-28 pt-6">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-medium">Lyrics</h2>
            <button
              type="button"
              onClick={() => openPlayerPanel("lyrics")}
              className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Full lyrics
              <IconChevronRight aria-hidden stroke={1.9} className="size-3.5" />
            </button>
          </div>

          <div className="mt-2 rounded-2xl border border-border/50 bg-card/40 p-4">
            <LyricsPreview track={track} />
          </div>
        </section>

        <section id="np-queue" className="scroll-mt-28 pt-6">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-medium">Up next</h2>
            <button
              type="button"
              onClick={() => openPlayerPanel("queue")}
              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Queue
              <span className="rounded-full bg-secondary px-1.5 text-[10px] font-semibold tabular-nums">
                {queue.length}
              </span>
            </button>
          </div>

          <div className="mt-2 rounded-2xl border border-border/50 bg-card/40 p-1.5">
            <QueuePreview />
          </div>
        </section>
      </main>

      <button
        type="button"
        onClick={() => togglePlayerPanel("menu")}
        aria-label="Open player options"
        title="Player options"
        className="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 grid size-12 place-items-center rounded-full border border-border/60 bg-popover/90 text-foreground shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)] backdrop-blur-xl outline-none transition-transform hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconDots aria-hidden stroke={2} className="size-5" />
        {queue.length > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] leading-4 font-bold text-primary-foreground">
            {queue.length}
          </span>
        ) : null}
      </button>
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
