"use client";

import type { Track } from "@music/providers";
import { IconCheck, IconLoader2, IconPlus, IconSearch } from "@tabler/icons-react";
import { useEffect, useState } from "react";

type AddSongsProps = {
  existing: Track[];
  onAdd: (track: Track) => void;
};

/** Search the catalogue and add what you find, without leaving the playlist. */
export function AddSongs({ existing, onAdd }: AddSongsProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [added, setAdded] = useState<string[]>([]);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setStatus("idle");

      return;
    }

    const controller = new AbortController();

    setStatus("loading");

    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(trimmed)}&type=tracks`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          const payload = (await response.json().catch(() => null)) as { tracks?: Track[] } | null;

          if (!response.ok) {
            throw new Error("Search failed");
          }

          setResults((payload?.tracks ?? []).slice(0, 8));
          setStatus("ready");
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setStatus("error");
          }
        });
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const inList = new Set([...existing.map((track) => track.id), ...added]);

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border/60 bg-card/50 p-2.5">
      <label className="flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-2.5 py-1.5 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25">
        <IconSearch aria-hidden stroke={1.8} className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search tracks to add…"
          name="addSongsSearch"
          autoComplete="off"
          spellCheck={false}
          aria-label="Search tracks to add"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/70"
        />
        {status === "loading" ? (
          <IconLoader2
            aria-hidden
            stroke={2}
            className="size-3.5 shrink-0 animate-spin text-muted-foreground"
          />
        ) : null}
      </label>

      {status === "ready" && results.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {results.map((track) => {
            const present = inList.has(track.id);

            return (
              <li key={track.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (present) {
                      return;
                    }

                    onAdd(track);
                    setAdded((current) => [...current, track.id]);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <span className="size-8 shrink-0 overflow-hidden rounded-md bg-secondary">
                    {track.artworkUrl ? (
                      // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                      <img
                        src={track.artworkUrl}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : null}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium">{track.title}</span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      {track.artist}
                    </span>
                  </span>

                  {present ? (
                    <IconCheck aria-hidden stroke={2.2} className="size-4 shrink-0 text-primary" />
                  ) : (
                    <IconPlus
                      aria-hidden
                      stroke={2}
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {status === "ready" && results.length === 0 ? (
        <p className="px-1 text-[11px] text-muted-foreground">No tracks for that search.</p>
      ) : null}

      {status === "error" ? (
        <p className="px-1 text-[11px] text-destructive">Search is unavailable right now.</p>
      ) : null}
    </div>
  );
}
