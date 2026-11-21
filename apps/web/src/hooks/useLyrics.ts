"use client";

import type { Track } from "@music/providers";
import { useEffect, useMemo, useState } from "react";

import { fetchLyrics, type Lyrics, parseSyncedLines, readCachedLyrics } from "@/lib/lyrics";

export type LyricsStatus = "loading" | "ready" | "empty" | "error";

export function useLyrics(track: Track | null) {
  const [lyrics, setLyrics] = useState<Lyrics | null>(null);
  const [status, setStatus] = useState<LyricsStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const artist = track?.artist ?? "";
  const title = track?.title ?? "";

  useEffect(() => {
    if (!artist || !title) {
      setLyrics(null);
      setStatus("empty");
      return;
    }

    const cached = readCachedLyrics(artist, title);

    if (cached !== undefined && attempt === 0) {
      setLyrics(cached);
      setStatus(cached ? "ready" : "empty");
      return;
    }

    const controller = new AbortController();

    setStatus("loading");

    fetchLyrics(artist, title, {
      signal: controller.signal,
      retry: attempt > 0,
    })
      .then((value) => {
        setLyrics(value);
        setStatus(value ? "ready" : "empty");
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return;
        }

        setStatus("error");
      });

    return () => controller.abort();
  }, [artist, title, attempt]);

  const lines = useMemo(() => (lyrics?.synced ? parseSyncedLines(lyrics.synced) : []), [lyrics]);

  return {
    lyrics,
    lines,
    status,
    retry: () => setAttempt((value) => value + 1),
  };
}
