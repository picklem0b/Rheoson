"use client";

import { formatDuration } from "@music/shared";
import {
  IconAdjustmentsHorizontal,
  IconArrowsShuffle,
  IconChevronRight,
  IconGauge,
  IconLoader2,
  IconMicrophone2,
  IconMoon,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconPlaylist,
  IconPlaylistAdd,
  IconPlus,
  IconRepeat,
  IconRepeatOnce,
  IconShare,
  IconUserCircle,
  IconVolume,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import type { TablerIcon } from "@/lib/icons";
import {
  closePlayerPanel,
  getPanelSnapshot,
  openPlayerPanel,
  subscribeToPanels,
} from "@/lib/playerPanels";
import {
  cycleRepeat,
  enqueueTrack,
  nextTrack,
  playbackRates,
  previousTrack,
  seekTo,
  setPlaybackRate,
  setSleepTimer,
  setVolume,
  sleepLengths,
  togglePlayback,
  toggleShuffle,
} from "@/lib/previewPlayer";
import { shareTrack } from "@/lib/shareTrack";
import { playableSeconds } from "@/lib/trackPlayback";
import { displayArtist, displayTitle } from "@/lib/trackTitle";
import { Disclosure } from "./Disclosure";
import { LyricsPanel } from "./LyricsPanel";
import { PlayerSheet } from "./PlayerSheet";
import { PlaylistPicker } from "./PlaylistPicker";
import { ProgressSlider } from "./ProgressSlider";
import { QueuePanel } from "./QueuePanel";
import { TrackDetails } from "./TrackDetails";

const row =
  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60";

const transport =
  "grid size-10 shrink-0 place-items-center rounded-full text-foreground outline-none transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-200 hover:bg-secondary active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60";

type ItemProps = {
  icon: TablerIcon;
  label: string;
  value?: string;
  active?: boolean;
  onClick: () => void;
};

function MenuItem({ icon: Icon, label, value, active = false, onClick }: ItemProps) {
  return (
    <li>
      <button type="button" onClick={onClick} className={row}>
        <Icon
          aria-hidden
          stroke={1.8}
          className={`size-[18px] shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`}
        />
        <span className={`flex-1 truncate text-[13px] font-medium ${active ? "text-primary" : ""}`}>
          {label}
        </span>
        {value ? (
          <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
            {value}
          </span>
        ) : null}
      </button>
    </li>
  );
}

export function PlayerPanels() {
  const panel = useSyncExternalStore(subscribeToPanels, getPanelSnapshot, () => null);
  const {
    track,
    queue,
    shuffle,
    repeat,
    volume,
    rate,
    sleepMinutes,
    sleepAt,
    playingId,
    loadingId,
  } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(500);
  const [copied, setCopied] = useState(false);
  const [, setTick] = useState(0);

  /* A sleep timer is a countdown, so the label has to tick while it is open. */
  useEffect(() => {
    if (sleepAt === null) {
      return;
    }

    const timer = window.setInterval(() => setTick((value) => value + 1), 15_000);

    return () => window.clearInterval(timer);
  }, [sleepAt]);

  const playing = Boolean(track) && playingId === track?.id;
  const loading = Boolean(track) && loadingId === track?.id;
  const total = duration > 0 ? duration : track ? playableSeconds(track) : 0;
  const repeatLabel = repeat === "one" ? "Track" : repeat === "all" ? "Queue" : "Off";
  const rateIndex = playbackRates.indexOf(rate as (typeof playbackRates)[number]);
  const nextRate = playbackRates[(rateIndex + 1) % playbackRates.length] ?? 1;
  const sleepIndex =
    sleepMinutes === null
      ? -1
      : sleepLengths.indexOf(sleepMinutes as (typeof sleepLengths)[number]);
  const nextSleep = sleepIndex + 1 >= sleepLengths.length ? null : sleepLengths[sleepIndex + 1];
  const sleepRemaining =
    sleepAt === null ? 0 : Math.max(0, Math.ceil((sleepAt - Date.now()) / 60_000));
  const sleepLabel = sleepMinutes === null ? "Off" : `${sleepRemaining} min`;

  /* What the folded Controls row says: only the switches that are not at their
     default, so an untouched menu reads "Default". */
  const controlParts = [
    shuffle ? "Shuffle" : null,
    repeat !== "off" ? `Repeat ${repeatLabel.toLowerCase()}` : null,
    rate !== 1 ? `${rate}×` : null,
    sleepMinutes !== null ? `Sleep ${sleepLabel}` : null,
  ].filter((part): part is string => Boolean(part));
  const controlsSummary = controlParts.length > 0 ? controlParts.join(" · ") : "Default";

  async function share() {
    if (!track) {
      return;
    }

    /* shareTrack reads the quiet-links switch, so both share buttons agree. */
    const result = await shareTrack(track);

    if (result === "copied") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <>
      <PlayerSheet
        open={panel === "menu" && Boolean(track)}
        onClose={closePlayerPanel}
        title={track ? displayTitle(track) : "Track options"}
        subtitle={track ? displayArtist(track) : undefined}
      >
        {track ? (
          <div className="flex flex-col gap-2 pb-4">
            {/* The sheet is the player's full control surface, not just a menu. */}
            <div className="rounded-2xl border border-border/50 pane p-2.5">
              <div className="flex items-center gap-2">
                <span className="size-9 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  {track.artworkUrl ? (
                    // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                    <img src={track.artworkUrl} alt="" className="size-full object-cover" />
                  ) : null}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold">{displayTitle(track)}</p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {displayArtist(track)}
                    {rate !== 1 ? ` · ${rate}×` : ""}
                    {sleepMinutes !== null ? ` · sleep ${sleepLabel}` : ""}
                  </p>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <span className="w-7 shrink-0 text-right text-[9px] text-muted-foreground tabular-nums">
                  {formatDuration(position)}
                </span>
                <ProgressSlider
                  position={position}
                  duration={total}
                  onSeek={seekTo}
                  variant="bar"
                  className="min-w-0 flex-1"
                />
                <span className="w-7 shrink-0 text-[9px] text-muted-foreground tabular-nums">
                  {formatDuration(total)}
                </span>
              </div>

              <div className="mt-1 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-pressed={shuffle}
                  aria-label="Shuffle"
                  className={`grid size-9 shrink-0 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                    shuffle ? "text-primary" : "text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  <IconArrowsShuffle aria-hidden stroke={1.9} className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={previousTrack}
                  aria-label="Previous track"
                  className={transport}
                >
                  <IconPlayerSkipBack aria-hidden stroke={1.9} className="size-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePlayback()}
                  aria-label={playing ? "Pause" : "Play"}
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_24px_-12px_var(--primary)] outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  {loading ? (
                    <IconLoader2 aria-hidden stroke={2} className="size-5 animate-spin" />
                  ) : playing ? (
                    <IconPlayerPause aria-hidden stroke={2} className="size-5" />
                  ) : (
                    <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5 size-5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void nextTrack()}
                  aria-label="Next track"
                  className={transport}
                >
                  <IconPlayerSkipForward aria-hidden stroke={1.9} className="size-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-pressed={repeat !== "off"}
                  aria-label={`Repeat ${repeatLabel.toLowerCase()}`}
                  className={`grid size-9 shrink-0 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                    repeat !== "off" ? "text-primary" : "text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {repeat === "one" ? (
                    <IconRepeatOnce aria-hidden stroke={1.9} className="size-4" />
                  ) : (
                    <IconRepeat aria-hidden stroke={1.9} className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {/* The sheet carries the facts behind the sound, not just the transport. */}
            <TrackDetails track={track} />

            <Disclosure
              icon={IconAdjustmentsHorizontal}
              label="Controls"
              value={controlsSummary}
              active={controlParts.length > 0}
            >
              <ul className="flex flex-col gap-0.5 px-1.5 pb-1.5">
                <MenuItem
                  icon={IconArrowsShuffle}
                  label="Shuffle"
                  value={shuffle ? "On" : "Off"}
                  active={shuffle}
                  onClick={toggleShuffle}
                />

                <MenuItem
                  icon={repeat === "one" ? IconRepeatOnce : IconRepeat}
                  label="Repeat"
                  value={repeatLabel}
                  active={repeat !== "off"}
                  onClick={cycleRepeat}
                />

                <MenuItem
                  icon={IconGauge}
                  label="Playback speed"
                  value={`${rate}×`}
                  active={rate !== 1}
                  onClick={() => setPlaybackRate(nextRate)}
                />

                <MenuItem
                  icon={IconMoon}
                  label="Sleep timer"
                  value={sleepLabel}
                  active={sleepMinutes !== null}
                  onClick={() => setSleepTimer(nextSleep ?? null)}
                />

                <li className="mt-1 flex items-center gap-3 rounded-xl px-2.5 py-2.5">
                  <IconVolume
                    aria-hidden
                    stroke={1.8}
                    className="size-[18px] shrink-0 text-muted-foreground"
                  />
                  <span className="w-10 shrink-0 text-[13px] font-medium">Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(volume * 100)}
                    onChange={(event) => setVolume(Number(event.target.value) / 100)}
                    aria-label="Volume"
                    className="seek-range seek-range-volume min-w-0 flex-1"
                  />
                  <span className="w-8 shrink-0 text-right text-[11px] text-muted-foreground tabular-nums">
                    {Math.round(volume * 100)}%
                  </span>
                </li>
              </ul>
            </Disclosure>

            <MenuItem
              icon={IconPlaylist}
              label="Queue"
              value={`${queue.length}`}
              onClick={() => openPlayerPanel("queue")}
            />

            <MenuItem
              icon={IconMicrophone2}
              label="Lyrics"
              onClick={() => openPlayerPanel("lyrics")}
            />

            <MenuItem
              icon={IconPlaylistAdd}
              label="Add to playlist"
              onClick={() => openPlayerPanel("playlist")}
            />

            <MenuItem icon={IconPlus} label="Add to queue" onClick={() => enqueueTrack(track)} />

            {track.artistId ? (
              <li>
                <Link
                  href={`/artist/${track.artistId}?provider=${track.provider}`}
                  onClick={closePlayerPanel}
                  className={row}
                >
                  <IconUserCircle
                    aria-hidden
                    stroke={1.8}
                    className="size-[18px] shrink-0 text-muted-foreground"
                  />
                  <span className="flex-1 truncate text-[13px] font-medium">Go to artist</span>
                  <IconChevronRight
                    aria-hidden
                    stroke={1.8}
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </Link>
              </li>
            ) : null}

            <MenuItem
              icon={IconShare}
              label={copied ? "Link copied" : "Share track"}
              active={copied}
              onClick={() => void share()}
            />

            <ul className="flex flex-col gap-0.5"></ul>
          </div>
        ) : null}
      </PlayerSheet>

      <PlayerSheet
        open={panel === "queue" && Boolean(track)}
        onClose={closePlayerPanel}
        title="Queue"
        subtitle={`${queue.length} ${queue.length === 1 ? "track" : "tracks"} from where you pressed play`}
      >
        <QueuePanel />
      </PlayerSheet>

      <PlayerSheet
        open={panel === "lyrics" && Boolean(track)}
        onClose={closePlayerPanel}
        title="Lyrics"
        subtitle={track ? `${displayTitle(track)} · ${displayArtist(track)}` : undefined}
      >
        {track ? <LyricsPanel track={track} /> : null}
      </PlayerSheet>

      <PlayerSheet
        open={panel === "playlist" && Boolean(track)}
        onClose={closePlayerPanel}
        title="Add to playlist"
        subtitle={track ? displayTitle(track) : undefined}
      >
        {track ? <PlaylistPicker track={track} /> : null}
      </PlayerSheet>
    </>
  );
}
