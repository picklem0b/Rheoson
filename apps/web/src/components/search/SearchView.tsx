"use client";

import type { Track } from "@music/providers";
import { APP_NAME } from "@music/shared";
import { IconClock, IconSearch, IconX } from "@tabler/icons-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { clearSearchHistory, readSearchHistory, rememberSearch } from "@/lib/searchHistory";

const categories = [
  { label: "Lo-fi", query: "lofi" },
  { label: "Hip-Hop", query: "hip hop" },
  { label: "Electronic", query: "electronic" },
  { label: "Ambient", query: "ambient" },
  { label: "Jazz", query: "jazz" },
  { label: "Rock", query: "rock" },
  { label: "R&B", query: "rnb" },
  { label: "Classical", query: "classical" },
];

type Status = "idle" | "loading" | "ready" | "error";

/** One catalogue request. The nonce lets a retry re-run the same term. */
type SearchRequest = { term: string; nonce: number };

export function SearchView() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const activeTerm = request?.term ?? null;

  useEffect(() => {
    setHistory(readSearchHistory());
  }, []);

  // Typing settles for half a second before it becomes a request.
  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2 || trimmed === activeTerm) {
      return;
    }

    const timer = window.setTimeout(() => {
      setRequest((current) => ({ term: trimmed, nonce: (current?.nonce ?? 0) + 1 }));
    }, 500);

    return () => window.clearTimeout(timer);
  }, [query, activeTerm]);

  useEffect(() => {
    if (!request) {
      return;
    }

    const controller = new AbortController();
    setStatus("loading");
    setError(null);

    fetch(`/api/search?q=${encodeURIComponent(request.term)}`, { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          tracks?: Track[];
          error?: string;
        } | null;

        if (!response.ok) {
          throw new Error(payload?.error ?? "The catalogue did not answer.");
        }

        setTracks(payload?.tracks ?? []);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : "The catalogue did not answer.");
        setStatus("error");
      });

    return () => controller.abort();
  }, [request]);

  function runSearch(raw: string, remember: boolean) {
    const trimmed = raw.trim();

    if (trimmed.length < 2) {
      return;
    }

    setQuery(trimmed);
    setRequest((current) => ({ term: trimmed, nonce: (current?.nonce ?? 0) + 1 }));

    if (remember) {
      setHistory(rememberSearch(trimmed));
    }

    inputRef.current?.blur();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(query, true);
  }

  function handleChange(value: string) {
    setQuery(value);

    if (value.trim().length === 0) {
      setRequest(null);
      setTracks([]);
      setError(null);
      setStatus("idle");
    }
  }

  function clearHistory() {
    clearSearchHistory();
    setHistory([]);
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Search</h1>
        <p className="text-sm text-muted-foreground">
          Everything on {APP_NAME} comes from the Audius catalogue. No account needed.
        </p>
      </header>

      <search className="block">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-3 py-2 transition-colors focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25"
        >
          <IconSearch
            aria-hidden
            stroke={1.8}
            className="size-[18px] shrink-0 text-muted-foreground"
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => handleChange(event.target.value)}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search tracks"
            placeholder="Songs, artists, moods"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                handleChange("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconX aria-hidden stroke={2} className="size-3.5" />
            </button>
          ) : null}
        </form>
      </search>

      {status === "idle" ? (
        <div className="flex flex-col gap-6">
          {history.length > 0 ? (
            <section className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  <IconClock aria-hidden stroke={1.9} className="size-3.5" />
                  Recent
                </h2>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="rounded text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  Clear
                </button>
              </div>

              <ul className="flex flex-wrap gap-2">
                {history.map((entry) => (
                  <li key={entry}>
                    <button
                      type="button"
                      onClick={() => runSearch(entry, true)}
                      className="rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-xs font-medium text-foreground/90 outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      {entry}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-2">
            <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Browse by mood
            </h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {categories.map((category) => (
                <li key={category.label}>
                  <button
                    type="button"
                    onClick={() => runSearch(category.query, true)}
                    className="w-full rounded-xl border border-border/60 bg-card/60 px-3 py-3 text-left text-sm font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    {category.label}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {status === "loading" ? (
        <>
          <p role="status" className="sr-only">
            Searching the catalogue…
          </p>
          <ul aria-hidden className="flex flex-col gap-2">
            {[0, 1, 2, 3].map((row) => (
              <li
                key={row}
                className="flex items-center gap-3 rounded-xl border border-border/40 bg-card/30 p-2"
              >
                <span className="size-12 shrink-0 animate-pulse rounded-lg bg-secondary" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/2 animate-pulse rounded-full bg-secondary" />
                  <span className="block h-2.5 w-1/3 animate-pulse rounded-full bg-secondary/70" />
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {status === "error" ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-3"
        >
          <p className="text-sm font-medium">Search hit a snag</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => runSearch(activeTerm ?? "", false)}
            className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Try again
          </button>
        </div>
      ) : null}

      {status === "ready" ? (
        tracks.length > 0 ? (
          <section className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2 className="truncate text-sm font-medium">Results for “{activeTerm}”</h2>
              <span className="shrink-0 text-xs text-muted-foreground">
                {tracks.length} {tracks.length === 1 ? "track" : "tracks"}
              </span>
            </div>

            <ul className="flex flex-col gap-2">
              {tracks.map((track) => (
                <TrackRow key={`${track.provider}-${track.id}`} track={track} />
              ))}
            </ul>

            <p className="px-1 text-xs text-muted-foreground/80">
              Playback arrives with the Home tab; these rows are already wired to it.
            </p>
          </section>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 px-4 py-10 text-center">
            <p className="text-sm font-medium">No tracks for “{activeTerm}”</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Try a shorter word, an artist name, or start from one of the moods.
            </p>
            <button
              type="button"
              onClick={() => handleChange("")}
              className="rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Show moods
            </button>
          </div>
        )
      ) : null}
    </div>
  );
}
