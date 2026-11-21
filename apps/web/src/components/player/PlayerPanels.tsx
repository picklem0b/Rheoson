"use client";

import {
  IconArrowsShuffle,
  IconChevronRight,
  IconMicrophone2,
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
import { useState, useSyncExternalStore } from "react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import type { TablerIcon } from "@/lib/icons";
import {
  closePlayerPanel,
  getPanelSnapshot,
  openPlayerPanel,
  subscribeToPanels,
} from "@/lib/playerPanels";
import { cycleRepeat, enqueueTrack, setVolume, toggleShuffle } from "@/lib/previewPlayer";

import { LyricsPanel } from "./LyricsPanel";
import { PlayerSheet } from "./PlayerSheet";
import { PlaylistPicker } from "./PlaylistPicker";
import { QueuePanel } from "./QueuePanel";

const row =
  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60";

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
          <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            {value}
          </span>
        ) : null}
      </button>
    </li>
  );
}

export function PlayerPanels() {
  const panel = useSyncExternalStore(subscribeToPanels, getPanelSnapshot, () => null);
  const { track, queue, shuffle, repeat, volume } = usePreviewPlayer();
  const [copied, setCopied] = useState(false);

  const repeatLabel = repeat === "one" ? "Track" : repeat === "all" ? "Queue" : "Off";

  async function share() {
    if (!track) {
      return;
    }

    const url = track.permalinkUrl ?? `${window.location.origin}/nowplaying`;
    const payload = { title: track.title, text: `${track.title} by ${track.artist}`, url };

    try {
      if (typeof navigator.share === "function") {
        await navigator.share(payload);
        return;
      }

      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // A dismissed share sheet is not an error worth reporting.
    }
  }

  return (
    <>
      <PlayerSheet
        open={panel === "menu" && Boolean(track)}
        onClose={closePlayerPanel}
        title={track ? track.title : "Track options"}
        subtitle={track ? track.artist : undefined}
      >
        {track ? (
          <ul className="flex flex-col gap-0.5 pb-4">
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
                <Link href={`/artist/${track.artistId}`} onClick={closePlayerPanel} className={row}>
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
        subtitle={track ? `${track.title} · ${track.artist}` : undefined}
      >
        {track ? <LyricsPanel track={track} /> : null}
      </PlayerSheet>

      <PlayerSheet
        open={panel === "playlist" && Boolean(track)}
        onClose={closePlayerPanel}
        title="Add to playlist"
        subtitle={track?.title}
      >
        {track ? <PlaylistPicker track={track} /> : null}
      </PlayerSheet>
    </>
  );
}
