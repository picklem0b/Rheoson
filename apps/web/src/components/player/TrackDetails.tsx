"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import { IconArrowUpRight, IconChevronDown, IconInfoCircle } from "@tabler/icons-react";

import { providerLabel } from "@/lib/providers";
import { trackKind } from "@/lib/trackKind";
import { fullSeconds, playableSeconds } from "@/lib/trackPlayback";
import { displayArtist } from "@/lib/trackTitle";

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="shrink-0 text-[11px] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right text-[12px] font-medium">{value}</dd>
    </div>
  );
}

/**
 * The facts behind a track, folded under one summary row. The menu, the queue
 * and the lyrics sheet all drop open the same disclosure, so the same detail
 * lives in the same place wherever the listener opens it.
 */
export function TrackDetails({ track, className = "" }: { track: Track; className?: string }) {
  const kind = trackKind(track);

  return (
    <details className={`group rounded-2xl border border-border/50 pane ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-3 py-2.5 text-[13px] font-medium outline-none transition-colors hover:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-ring/60 [&::-webkit-details-marker]:hidden">
        <IconInfoCircle
          aria-hidden
          stroke={1.8}
          className="size-[18px] shrink-0 text-muted-foreground"
        />
        <span className="flex-1">Details</span>
        <span className="text-[11px] text-muted-foreground">{kind.label}</span>
        <IconChevronDown
          aria-hidden
          stroke={1.8}
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>

      <dl className="divide-y divide-border/60 px-3 pb-1.5">
        <DetailRow label="Type" value={`${kind.label} — ${kind.reason}`} />
        <DetailRow label="Plays" value={formatDuration(playableSeconds(track))} />
        {fullSeconds(track) ? (
          <DetailRow label="Full length" value={formatDuration(fullSeconds(track) ?? 0)} />
        ) : null}
        <DetailRow label="Catalogue" value={providerLabel(track.provider)} />
        <DetailRow
          label="Stream"
          value={track.previewSeconds ? `${track.previewSeconds}-second preview` : "Full track"}
        />
        {track.releaseTitle ? <DetailRow label="Release" value={track.releaseTitle} /> : null}
        {track.genre ? <DetailRow label="Genre" value={track.genre} /> : null}
        <DetailRow label="Artist" value={displayArtist(track)} />
      </dl>

      {track.permalinkUrl ? (
        <a
          href={track.permalinkUrl}
          target="_blank"
          rel="noreferrer"
          className="mx-3 mb-2 inline-flex items-center gap-1 rounded-lg py-1 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Open on {providerLabel(track.provider)}
          <IconArrowUpRight aria-hidden stroke={1.8} className="size-3.5" />
        </a>
      ) : null}
    </details>
  );
}
