import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import { IconPlayerPlay } from "@tabler/icons-react";

export function TrackRow({ track }: { track: Track }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/40 p-2">
      <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
        {track.artworkUrl ? (
          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts, so next/image has no stable pattern to allowlist
          <img src={track.artworkUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : null}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{track.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{track.artist}</span>
      </span>

      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatDuration(track.durationSeconds)}
      </span>

      <button
        type="button"
        disabled
        title="Playback arrives with the Home tab"
        aria-label="Playback arrives with the Home tab"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground/50"
      >
        <IconPlayerPlay aria-hidden stroke={1.8} className="size-4" />
      </button>
    </li>
  );
}
