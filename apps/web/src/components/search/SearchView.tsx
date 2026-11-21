"use client";

import type { Album, Artist, PublicPlaylist, Track } from "@music/providers";
import {
  IconArrowUpRight,
  IconDisc,
  IconMicrophone2,
  IconPlaylist,
  IconSearch,
  IconSparkles,
  IconWaveSine,
} from "@tabler/icons-react";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { clearSearchHistory, readSearchHistory, rememberSearch } from "@/lib/searchHistory";

type Filter = "all" | "tracks" | "artists" | "albums" | "playlists";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "tracks", label: "Tracks" },
  { id: "artists", label: "Artists" },
  { id: "albums", label: "Albums" },
  { id: "playlists", label: "Playlists" },
];

/* The index of the issue: eight entries, each with a folio number. */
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

type Results = {
  tracks: Track[];
  artists: Artist[];
  albums: Album[];
  playlists: PublicPlaylist[];
};

const emptyResults: Results = { tracks: [], artists: [], albums: [], playlists: [] };

/** One catalogue request. The nonce lets a retry re-run the same term. */
type SearchRequest = { term: string; nonce: number };

export function SearchView() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const [results, setResults] = useState<Results>(emptyResults);
  const [filter, setFilter] = useState<Filter>("all");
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
        const payload = (await response.json().catch(() => null)) as
          | (Partial<Results> & { error?: string })
          | null;

        if (!response.ok) {
          throw new Error(payload?.error ?? "The catalogue did not answer.");
        }

        setResults({
          tracks: payload?.tracks ?? [],
          artists: payload?.artists ?? [],
          albums: payload?.albums ?? [],
          playlists: payload?.playlists ?? [],
        });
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
    setFilter("all");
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
      setResults(emptyResults);
      setError(null);
      setStatus("idle");
    }
  }

  /* Cancel is the whole exit: text, results, filter and focus all reset. */
  function cancel() {
    setQuery("");
    setRequest(null);
    setResults(emptyResults);
    setFilter("all");
    setError(null);
    setStatus("idle");
    inputRef.current?.blur();
  }

  function clearHistory() {
    clearSearchHistory();
    setHistory([]);
  }

  /* Hidden tracks are still listed, as disabled rows, so they can be re-enabled. */
  const visibleTracks = results.tracks;
  const counts: Record<Filter, number> = {
    all:
      visibleTracks.length +
      results.artists.length +
      results.albums.length +
      results.playlists.length,
    tracks: visibleTracks.length,
    artists: results.artists.length,
    albums: results.albums.length,
    playlists: results.playlists.length,
  };
  const searching = status === "loading" || status === "ready";
  const nothingFound = status === "ready" && counts.all === 0;

  return (
    <div className="flex flex-col gap-5">
      <search className="block">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-b border-foreground/40 pb-1 transition-colors focus-within:border-primary"
        >
          <IconSearch
            aria-hidden
            stroke={1.8}
            className="size-[17px] shrink-0 text-muted-foreground"
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => handleChange(event.target.value)}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            name="search"
            spellCheck={false}
            aria-label="Search tracks, artists, albums and playlists"
            placeholder="Songs, artists, albums…"
            className="min-w-0 flex-1 bg-transparent py-1.5 font-display text-[20px] outline-none placeholder:text-muted-foreground/55 [&::-webkit-search-cancel-button]:hidden"
          />
          {searching || query.length > 0 ? (
            <button
              type="button"
              onClick={cancel}
              className="eyebrow shrink-0 px-1 py-1 text-[9px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Cancel
            </button>
          ) : null}
        </form>
      </search>

      {status === "idle" ? (
        <div className="flex flex-col gap-5">
          {history.length > 0 ? (
            <section className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 border-b border-foreground/55 pb-1.5">
                <h2 className="font-display text-[19px] leading-none">Recent</h2>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="eyebrow px-1 text-[9px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  Clear
                </button>
              </div>

              <ul className="flex flex-wrap gap-1.5">
                {history.map((entry) => (
                  <li key={entry}>
                    <button
                      type="button"
                      onClick={() => runSearch(entry, true)}
                      className="rounded-[2px] border border-foreground/25 px-2.5 py-1 text-[11px] font-medium text-foreground/90 outline-none transition-colors hover:border-foreground/60 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {entry}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2 border-b border-foreground/55 pb-1.5">
              <h2 className="font-display text-[19px] leading-none">Browse by mood</h2>
              <span className="eyebrow">Index</span>
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((category, index) => (
                <li key={category.label}>
                  <button
                    type="button"
                    onClick={() => runSearch(category.query, true)}
                    className="group flex h-[4.75rem] w-full flex-col justify-between rounded-[2px] border border-foreground/25 bg-card px-3 py-2 text-left outline-none transition-colors hover:border-foreground/60 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <span className="flex w-full items-center justify-between">
                      <span className="font-mono text-[9px] tabular-nums text-primary">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <IconArrowUpRight
                        aria-hidden
                        stroke={1.8}
                        className="size-3.5 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-primary"
                      />
                    </span>
                    <span className="font-display text-[19px] leading-none tracking-[-0.01em]">
                      {category.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {searching ? (
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map((option) => {
            const active = filter === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                aria-pressed={active}
                className={`flex shrink-0 items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  active
                    ? "bg-foreground text-background"
                    : "border border-foreground/25 text-muted-foreground hover:border-foreground/50 hover:text-foreground"
                }`}
              >
                {option.label}
                {status === "ready" ? (
                  <span
                    className={`rounded-full px-1 text-[10px] tabular-nums ${
                      active ? "bg-background/25" : "border border-foreground/20"
                    }`}
                  >
                    {counts[option.id]}
                  </span>
                ) : null}
              </button>
            );
          })}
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
                <span className="size-12 shrink-0 animate-pulse rounded-xl bg-secondary" />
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
        nothingFound ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 px-4 py-10 text-center">
            <p className="text-sm font-medium">No matches for “{activeTerm}”</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Try a shorter word, another spelling, or browse a mood.
            </p>
            <button
              type="button"
              onClick={cancel}
              className="rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Show moods
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {(filter === "all" || filter === "tracks") && visibleTracks.length > 0 ? (
              <section className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <h2 className="truncate font-display text-[19px] leading-none">Tracks</h2>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {visibleTracks.length}
                  </span>
                </div>

                <ul className="flex flex-col gap-2">
                  {(filter === "all" ? visibleTracks.slice(0, 4) : visibleTracks).map((track) => (
                    <TrackRow
                      key={`${track.provider}-${track.id}`}
                      track={track}
                      queue={visibleTracks}
                    />
                  ))}
                </ul>

                {filter === "all" && visibleTracks.length > 4 ? (
                  <button
                    type="button"
                    onClick={() => setFilter("tracks")}
                    className="self-start rounded-lg px-2 py-1 text-[11px] font-medium text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    See all {visibleTracks.length} tracks
                  </button>
                ) : null}
              </section>
            ) : null}

            {(filter === "all" || filter === "playlists") && results.playlists.length > 0 ? (
              <section className="flex flex-col gap-2.5">
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <h2 className="flex items-center gap-1.5 font-display text-[19px] leading-none">
                    <IconPlaylist
                      aria-hidden
                      stroke={1.8}
                      className="size-4 text-muted-foreground"
                    />
                    Public playlists
                  </h2>
                  <span className="text-[11px] text-muted-foreground">
                    {results.playlists.length}
                  </span>
                </div>

                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {results.playlists.map((playlist) => (
                    <li key={playlist.id} className="min-w-0">
                      <Link
                        href={`/playlist/${playlist.id}`}
                        className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-[2px] border border-foreground/25 bg-secondary shadow-[3px_3px_0_0_var(--border)]">
                          {playlist.artworkUrl ? (
                            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                            <img
                              src={playlist.artworkUrl}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <IconPlaylist
                              aria-hidden
                              stroke={1.5}
                              className="size-6 text-muted-foreground"
                            />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">
                            {playlist.title}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {playlist.trackCount} {playlist.trackCount === 1 ? "track" : "tracks"} ·{" "}
                            {playlist.artist}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {(filter === "all" || filter === "albums") && results.albums.length > 0 ? (
              <section className="flex flex-col gap-2.5">
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <h2 className="flex items-center gap-1.5 font-display text-[19px] leading-none">
                    <IconDisc aria-hidden stroke={1.8} className="size-4 text-muted-foreground" />
                    Albums
                  </h2>
                  <span className="text-[11px] text-muted-foreground">{results.albums.length}</span>
                </div>

                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {results.albums.map((album) => (
                    <li key={album.id} className="min-w-0">
                      <Link
                        href={`/album/${album.id}`}
                        className="group flex flex-col gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-[2px] border border-foreground/25 bg-secondary">
                          {album.artworkUrl ? (
                            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                            <img
                              src={album.artworkUrl}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <IconDisc
                              aria-hidden
                              stroke={1.5}
                              className="size-6 text-muted-foreground"
                            />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">
                            {album.title}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            Album · {album.artist}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {(filter === "all" || filter === "artists") && results.artists.length > 0 ? (
              <section className="flex flex-col gap-2.5">
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <h2 className="flex items-center gap-1.5 font-display text-[19px] leading-none">
                    <IconMicrophone2
                      aria-hidden
                      stroke={1.8}
                      className="size-4 text-muted-foreground"
                    />
                    Artists
                  </h2>
                  <span className="text-[11px] text-muted-foreground">
                    {results.artists.length}
                  </span>
                </div>

                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {results.artists.map((artist) => (
                    <li key={artist.id} className="min-w-0">
                      <Link
                        href={`/artist/${artist.id}`}
                        className="group flex flex-col items-center gap-1.5 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <span className="grid aspect-square size-full max-w-[6.5rem] place-items-center overflow-hidden rounded-full border border-foreground/25 bg-secondary transition-transform duration-300 group-hover:scale-[1.04]">
                          {artist.artworkUrl ? (
                            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                            <img
                              src={artist.artworkUrl}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          ) : (
                            <IconWaveSine aria-hidden className="size-6 text-muted-foreground" />
                          )}
                        </span>
                        <span className="line-clamp-2 text-[11px] leading-tight font-medium">
                          {artist.name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {filter !== "all" && counts[filter] === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/60 px-4 py-8 text-center">
                <IconSparkles aria-hidden stroke={1.6} className="size-5 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  No {filter} for “{activeTerm}”.
                </p>
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className="rounded-lg border border-border/60 px-3 py-1.5 text-[11px] font-medium outline-none transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  Show everything
                </button>
              </div>
            ) : null}
          </div>
        )
      ) : null}
    </div>
  );
}
