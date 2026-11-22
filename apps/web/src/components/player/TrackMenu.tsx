"use client";

import type { Track } from "@music/providers";
import {
  IconBookmark,
  IconBookmarkFilled,
  IconChevronLeft,
  IconChevronRight,
  IconDots,
  IconEye,
  IconEyeOff,
  IconListCheck,
  IconPlayerPlay,
  IconPlaylistAdd,
  IconPlus,
  IconShare,
  IconUserCircle,
} from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { useHiddenTracks } from "@/hooks/useHiddenTracks";
import { useLibrary } from "@/hooks/usePreviewPlayer";
import { playFeedback } from "@/lib/feedbackChime";
import type { TablerIcon } from "@/lib/icons";
import { openPlayerPanel } from "@/lib/playerPanels";
import { enqueueTrack } from "@/lib/previewPlayer";
import { shareTrack } from "@/lib/shareTrack";
import { PlayerSheet } from "./PlayerSheet";
import { PlaylistPicker } from "./PlaylistPicker";

type TrackMenuProps = {
  track: Track;
  size?: "sm" | "md";
};

type View = "root" | "playlists";

const row =
  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60";

type ItemProps = {
  icon: TablerIcon;
  label: string;
  tone?: "primary" | "destructive";
  onClick: () => void;
};

function MenuItem({ icon: Icon, label, tone, onClick }: ItemProps) {
  const color =
    tone === "primary" ? "text-primary" : tone === "destructive" ? "text-destructive" : "";

  return (
    <li>
      <button type="button" onClick={onClick} className={row}>
        <Icon
          aria-hidden
          stroke={1.8}
          className={`size-[18px] shrink-0 ${tone ? color : "text-muted-foreground"}`}
        />
        <span className={`flex-1 truncate text-[13px] font-medium ${color}`}>{label}</span>
      </button>
    </li>
  );
}

/**
 * The row's only control. The old save + play pair asked the listener to guess
 * which one started the music; the whole row plays now, and everything a track
 * can do lives behind this button.
 */
export function TrackMenu({ track, size = "md" }: TrackMenuProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("root");
  const [notice, setNotice] = useState<string | null>(null);
  const { isSaved, toggleSaved } = useLibrary();
  const { isHidden, hide, unhide } = useHiddenTracks();
  const saved = isSaved(track.id);
  const hidden = isHidden(track.id);

  function show() {
    setView("root");
    setNotice(null);
    setOpen(true);
  }

  function close() {
    setOpen(false);
  }

  async function handleShare() {
    const result = await shareTrack(track);

    playFeedback();
    setNotice(result === "copied" ? "Link copied" : "Shared");
  }

  function handleQueue() {
    close();
    openPlayerPanel("queue");
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={`Options for ${track.title}`}
        aria-haspopup="dialog"
        className={`grid shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 ${
          size === "sm" ? "size-7" : "size-9"
        }`}
      >
        <IconDots aria-hidden stroke={2} className={size === "sm" ? "size-3.5" : "size-[18px]"} />
      </button>

      <PlayerSheet
        open={open}
        onClose={close}
        title={view === "root" ? track.title : "Add to playlist"}
        subtitle={view === "root" ? track.artist : track.title}
      >
        {notice ? (
          <p
            role="status"
            className="mx-1 mb-2 rounded-lg bg-primary/10 px-3 py-2 text-[11px] font-medium text-primary"
          >
            {notice}
          </p>
        ) : null}

        {view === "root" ? (
          <ul className="flex flex-col gap-0.5 pb-4">
            <MenuItem
              icon={saved ? IconBookmarkFilled : IconBookmark}
              label={saved ? "Remove from saved songs" : "Save to your library"}
              tone={saved ? "primary" : undefined}
              onClick={() => {
                if (!toggleSaved(track)) {
                  return;
                }

                playFeedback();
                setNotice(saved ? "Removed from saved songs" : "Saved to your library");
              }}
            />

            <MenuItem icon={IconShare} label="Share" onClick={() => void handleShare()} />

            <MenuItem
              icon={IconPlus}
              label="Add to queue"
              onClick={() => {
                enqueueTrack(track);
                playFeedback();
                setNotice("Added to the end of the queue");
              }}
            />

            <MenuItem icon={IconListCheck} label="View queue" onClick={handleQueue} />

            <MenuItem
              icon={IconPlaylistAdd}
              label="Add to playlist"
              onClick={() => setView("playlists")}
            />

            <MenuItem
              icon={hidden ? IconEye : IconEyeOff}
              label={hidden ? "Enable this track" : "Disable this track"}
              tone={hidden ? "primary" : "destructive"}
              onClick={() => {
                if (hidden) {
                  unhide(track.id);
                  setNotice("Enabled again — it can play now");
                  return;
                }

                hide(track.id);
                close();
              }}
            />

            {track.artistId ? (
              <li>
                <Link
                  href={`/artist/${track.artistId}?provider=${track.provider}`}
                  onClick={close}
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
            ) : (
              <li>
                <span className={`${row} cursor-default opacity-50`}>
                  <IconUserCircle
                    aria-hidden
                    stroke={1.8}
                    className="size-[18px] shrink-0 text-muted-foreground"
                  />
                  <span className="flex-1 truncate text-[13px] font-medium">
                    Artist unavailable
                  </span>
                </span>
              </li>
            )}

            <li className="mt-1 px-2.5">
              <button
                type="button"
                onClick={() => {
                  close();
                  openPlayerPanel("playlist");
                }}
                className="inline-flex items-center gap-1 rounded-lg py-1 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <IconPlayerPlay aria-hidden stroke={1.9} className="size-3.5" />
                Play this track now
              </button>
            </li>
          </ul>
        ) : (
          <div className="pb-2">
            <button
              type="button"
              onClick={() => setView("root")}
              className="mb-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconChevronLeft aria-hidden stroke={2} className="size-3.5" />
              Back
            </button>

            <PlaylistPicker track={track} />
          </div>
        )}
      </PlayerSheet>
    </>
  );
}
