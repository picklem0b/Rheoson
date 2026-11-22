"use client";

import type { Artist } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
  IconChevronDown,
  IconDisc,
  IconDots,
  IconHistory,
  IconMicrophone2,
  IconMoon,
  IconMusic,
  IconPlaylist,
  IconPlaylistAdd,
  IconShare,
  IconUserCircle,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { useFollows } from "@/hooks/useFollows";
import { usePreferences } from "@/hooks/usePreferences";
import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { openPlayerPanel, togglePlayerPanel } from "@/lib/playerPanels";
import {
  clearHistory,
  jumpToHistoryItem,
  seekTo,
  setSleepTimer,
  sleepLengths,
} from "@/lib/previewPlayer";
import { providerLabel } from "@/lib/providers";
import { shareTrack } from "@/lib/shareTrack";
import { trackKind } from "@/lib/trackKind";
import { fullSeconds, playableSeconds } from "@/lib/trackPlayback";
import { displayArtist, displayTitle } from "@/lib/trackTitle";

import { ArtistAboutCard } from "./ArtistAboutCard";
import { LyricsPreview } from "./LyricsPreview";
import { PlaybackControls } from "./PlaybackControls";
import { ProgressSlider } from "./ProgressSlider";
import { SaveButton } from "./SaveButton";
import { TrackArtwork } from "./TrackArtwork";

/** Shared heading rule for the sections under the sleeve. */
function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-foreground/55 pb-1.5">
      <h2 className="font-display text-[19px] leading-none">{title}</h2>
      {action}
    </div>
  );
}

export function NowPlayingView() {
  const router = useRouter();
  const { track, queue, history, error, toggle, sleepMinutes, sleepAt } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(250);
  const { preferences } = usePreferences();
  const { isFollowing, toggle: toggleFollow } = useFollows();
  const [mounted, setMounted] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!shared) {
      return;
    }

    const timer = window.setTimeout(() => setShared(false), 1800);

    return () => window.clearTimeout(timer);
  }, [shared]);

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
        <span className="grid size-16 place-items-center border border-foreground/25 text-muted-foreground">
          <IconMusic aria-hidden stroke={1.4} className="size-7" />
        </span>
        <div className="space-y-1">
          <p className="font-display text-[24px] leading-tight">Nothing is playing</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            Pick a track from Home, Search or your Library and it opens here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={close}
            className="rounded-[2px] border border-foreground/30 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Go back
          </button>
          <Link
            href="/search"
            className="rounded-[2px] bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Find music
          </Link>
        </div>
      </div>
    );
  }

  const total = duration > 0 ? duration : playableSeconds(track);
  const showBackdrop = mounted && preferences.moodBackdrop;
  const title = displayTitle(track);
  const artistName = displayArtist(track);
  const format = trackKind(track);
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

  /* The three records after this one, so the sleeve is never a dead end. */
  const head = queue.findIndex((item) => item.id === track.id);
  const nextUp = head >= 0 ? queue.slice(head + 1, head + 4) : queue.slice(0, 3);

  /* The sleep timer cycles through the same lengths as the player menu. */
  const sleepIndex =
    sleepMinutes === null
      ? -1
      : sleepLengths.indexOf(sleepMinutes as (typeof sleepLengths)[number]);
  const nextSleep = sleepIndex + 1 >= sleepLengths.length ? null : sleepLengths[sleepIndex + 1];
  const sleepRemaining =
    sleepAt === null ? 0 : Math.max(0, Math.ceil((sleepAt - Date.now()) / 60_000));
  const sleepLabel = sleepMinutes === null ? "Sleep" : `Sleep · ${sleepRemaining}m`;

  async function share() {
    if (!track) {
      return;
    }

    const result = await shareTrack(track);

    if (result === "copied") {
      setShared(true);
    }
  }

  return (
    <div className="relative isolate min-h-svh overflow-x-hidden">
      {showBackdrop ? (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          {track.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: the backdrop is the playing artwork
            <img
              src={track.artworkUrl}
              alt=""
              className="size-full scale-125 object-cover opacity-20 grayscale"
            />
          ) : (
            <div className="size-full bg-[radial-gradient(circle_at_30%_20%,var(--primary),transparent_65%)] opacity-20" />
          )}
          {/* A halftone screen rather than a glass blur: the cover is printed
              behind the page, not smeared across it. */}
          <div className="absolute inset-0 bg-background/70" />
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "radial-gradient(color-mix(in oklab, var(--foreground) 22%, transparent) 0.5px, transparent 0.7px)",
              backgroundSize: "3px 3px",
            }}
          />
        </div>
      ) : null}

      <header
        className="glass sticky inset-x-0 top-0 z-30 rounded-b-2xl border-b border-border"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="relative mx-auto flex min-h-16 w-full max-w-md items-center gap-3 px-3 py-1.5 lg:max-w-6xl lg:px-8">
          <button
            type="button"
            onClick={close}
            aria-label="Close now playing"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
          >
            <IconChevronDown aria-hidden stroke={2} className="size-[18px]" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="eyebrow flex items-center gap-1.5 text-[8px]">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              Now playing · {providerLabel(track.provider)}
              {track.previewSeconds ? ` · ${track.previewSeconds}s preview` : ""}
            </p>
            <p className="mt-1 truncate font-display text-[19px] leading-none tracking-[-0.01em]">
              {title}
            </p>
          </div>

          <button
            type="button"
            onClick={() => togglePlayerPanel("menu")}
            aria-label="Player options"
            title="Player options"
            className="relative grid size-9 shrink-0 place-items-center rounded-full text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
          >
            <IconDots aria-hidden stroke={2} className="size-5" />
            {queue.length > 0 ? (
              <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] leading-4 font-bold text-primary-foreground">
                {queue.length}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-5 pt-[calc(4rem+env(safe-area-inset-top)+1.25rem)] pb-20 lg:max-w-6xl lg:px-8">
        <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start lg:gap-12">
          {/* The sleeve and its transport: one column on a phone, the left
              plate of a spread on a desktop. */}
          <div className="flex flex-col lg:sticky lg:top-[5.5rem]">
            <div className="relative mx-auto aspect-square w-full max-w-[min(17.5rem,36svh)] overflow-hidden rounded-2xl border border-border bg-secondary shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 lg:mx-0 lg:max-w-[20rem]">
              <TrackArtwork track={track} className="size-full" iconClassName="size-10" />
            </div>

            <div className="mt-5 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[30px] leading-[1.02] tracking-[-0.02em]">
                  {title}
                </h1>
                {artistHref ? (
                  <Link
                    href={artistHref}
                    className="eyebrow mt-1.5 inline-block max-w-full truncate underline-offset-4 outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {artistName}
                  </Link>
                ) : (
                  <p className="eyebrow mt-1.5 truncate">{artistName}</p>
                )}
                {track.releaseTitle ? (
                  <p className="mt-1 truncate text-[10px] leading-relaxed text-muted-foreground">
                    from {track.releaseTitle}
                  </p>
                ) : null}
              </div>

              <SaveButton track={track} />
            </div>

            {error ? (
              <p
                role="status"
                className="mt-3 border-l-2 border-destructive pl-2.5 text-[11px] leading-relaxed text-destructive"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-3">
              <ProgressSlider position={position} duration={total} onSeek={seekTo} />
              <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground tabular-nums">
                <span>{formatDuration(position)}</span>
                <span>{formatDuration(total)}</span>
              </div>
            </div>

            <div className="mt-2">
              <PlaybackControls />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-border p-1 [&>*:last-child]:border-r-0">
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
                  className="eyebrow flex flex-col items-center gap-1.5 border-r border-border/70 py-2.5 text-[8px] outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <IconUserCircle aria-hidden stroke={1.7} className="size-[19px]" />
                  Artist
                </Link>
              ) : (
                <span className="eyebrow flex flex-col items-center gap-1.5 border-r border-border/70 py-2.5 text-[8px] opacity-40">
                  <IconUserCircle aria-hidden stroke={1.7} className="size-[19px]" />
                  Artist
                </span>
              )}
            </div>

            {/* The smaller house actions: pass it on, switch it off later,
                or step out to the release it came from. */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <SecondaryAction
                icon={IconShare}
                label={shared ? "Link copied" : "Share"}
                active={shared}
                onClick={() => void share()}
              />

              <SecondaryAction
                icon={IconMoon}
                label={sleepLabel}
                active={sleepMinutes !== null}
                onClick={() => setSleepTimer(nextSleep ?? null)}
              />

              {track.releaseId ? (
                <Link
                  href={`/album/${track.releaseId}?provider=${track.provider}`}
                  className="eyebrow inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1.5 text-[8px] text-muted-foreground outline-none transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <IconDisc aria-hidden stroke={1.7} className="size-3.5" />
                  Open album
                </Link>
              ) : null}
            </div>
          </div>

          {/* The right-hand page: queue, words, then the artist. */}
          <div className="mt-8 flex flex-col lg:mt-0 lg:border-l lg:border-foreground/20 lg:pl-10">
            <section className="flex flex-col">
              <SectionHead
                title="Up next"
                action={<span className="eyebrow">{queue.length} in the queue</span>}
              />

              {nextUp.length > 0 ? (
                <ul>
                  {nextUp.map((item) => (
                    <li key={item.id} className="border-b border-border/70">
                      <button
                        type="button"
                        onClick={() => void toggle(item, queue)}
                        aria-label={`Play ${item.title} by ${item.artist}`}
                        className="flex w-full items-center gap-3 py-2 text-left outline-none transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        <span className="size-9 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
                          {item.artworkUrl ? (
                            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                            <img
                              src={item.artworkUrl}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="grid size-full place-items-center text-muted-foreground">
                              <IconMusic aria-hidden className="size-3.5" />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] leading-tight font-medium">
                            {displayTitle(item)}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                            {displayArtist(item)}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                          {formatDuration(playableSeconds(item))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="border-b border-border/70 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Nothing after this one. Play a row from Home or Search to line up more.
                </p>
              )}
            </section>

            <section className="mt-6 flex flex-col">
              <SectionHead
                title="Lyrics"
                action={
                  <button
                    type="button"
                    onClick={() => openPlayerPanel("lyrics")}
                    className="eyebrow border-b border-foreground/35 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    Full page
                  </button>
                }
              />

              <div className="border-b border-border/70 py-3">
                <LyricsPreview track={track} />
              </div>
            </section>

            <section className="mt-6 flex flex-col">
              <SectionHead
                title="Details"
                action={<span className="eyebrow">{providerLabel(track.provider)}</span>}
              />

              <dl className="divide-y divide-border/70">
                <DetailRow label="Type" value={format.label} />
                <DetailRow label="Artist" value={artistName} />
                <DetailRow label="Plays" value={formatDuration(playableSeconds(track))} />
                {fullSeconds(track) ? (
                  <DetailRow label="Full length" value={formatDuration(fullSeconds(track) ?? 0)} />
                ) : null}
                <DetailRow label="Catalogue" value={providerLabel(track.provider)} />
                <DetailRow
                  label="Stream"
                  value={
                    track.previewSeconds ? `${track.previewSeconds}-second preview` : "Full track"
                  }
                />
                {track.releaseTitle ? (
                  <DetailRow label="Release" value={track.releaseTitle} />
                ) : null}
                {track.genre ? <DetailRow label="Genre" value={track.genre} /> : null}
              </dl>
            </section>

            <section className="mt-6 flex flex-col">
              <SectionHead
                title="Recently played"
                action={
                  history.length > 0 ? (
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="eyebrow rounded-full px-2 py-1 text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      Clear
                    </button>
                  ) : undefined
                }
              />

              {history.length > 0 ? (
                <ul>
                  {history
                    .slice(-4)
                    .reverse()
                    .map((item) => (
                      <li
                        key={`${item.id}-${history.lastIndexOf(item)}`}
                        className="border-b border-border/70"
                      >
                        <button
                          type="button"
                          onClick={() => jumpToHistoryItem(history.lastIndexOf(item))}
                          className="flex w-full items-center gap-3 py-2 text-left outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring/50"
                        >
                          <IconHistory
                            aria-hidden
                            stroke={1.8}
                            className="size-4 shrink-0 text-muted-foreground"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium">
                              {displayTitle(item)}
                            </span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {displayArtist(item)}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="border-b border-border/70 py-3 text-[12px] text-muted-foreground">
                  Nothing before this one yet.
                </p>
              )}
            </section>

            {artist && artistHref ? (
              <section className="mt-6 flex flex-col gap-2">
                <ArtistAboutCard
                  artistId={artist.id}
                  artistName={artistName}
                  artworkUrl={artist.artworkUrl ?? track.artworkUrl}
                />

                <Button
                  type="button"
                  variant={following ? "outline" : "default"}
                  size="sm"
                  onClick={() => toggleFollow(artist)}
                  aria-pressed={following}
                  className="self-start rounded-full text-[11px]"
                >
                  {following ? "Following" : "Follow"}
                </Button>
              </section>
            ) : null}
          </div>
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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <dt className="text-[12px] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right text-[12.5px] font-medium">{value}</dd>
    </div>
  );
}

function ActionButton({ label, onClick, children }: ActionButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      className="eyebrow h-auto flex-col gap-1.5 rounded-lg py-2.5 text-[8px]"
    >
      {children}
      {label}
    </Button>
  );
}

type SecondaryActionProps = {
  icon: typeof IconShare;
  label: string;
  active?: boolean;
  onClick: () => void;
};

function SecondaryAction({ icon: Icon, label, active = false, onClick }: SecondaryActionProps) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      className={`eyebrow h-auto gap-1.5 rounded-full px-2.5 py-1.5 text-[8px] ${
        active ? "border-primary/60 bg-primary/10 text-primary" : "text-muted-foreground"
      }`}
    >
      <Icon aria-hidden stroke={1.7} className="size-3.5" />
      {label}
    </Button>
  );
}
