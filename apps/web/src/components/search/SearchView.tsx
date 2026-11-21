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
import { useHiddenTracks } from "@/hooks/useHiddenTracks";
import { clearSearchHistory, readSearchHistory, rememberSearch } from "@/lib/searchHistory";

type Filter = "all" | "tracks" | "artists" | "albums" | "playlists";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "tracks", label: "Tracks" },
  { id: "artists", label: "Artists" },
  { id: "albums", label: "Albums" },
  { id: "playlists", label: "Playlists" },
];

const categories = [
  { label: "Lo-fi", query: "lofi", tint: "from-indigo-500/35 to-sky-400/10" },
  { label: "Hip-Hop", query: "hip hop", tint: "from-orange-500/35 to-amber-300/10" },
  { label: "Electronic", query: "electronic", tint: "from-cyan-500/35 to-emerald-400/10" },
  { label: "Ambient", query: "ambient", tint: "from-slate-400/30 to-slate-200/10" },
  { label: "Jazz", query: "jazz", tint: "from-amber-500/35 to-rose-300/10" },
  { label: "Rock", query: "rock", tint: "from-rose-500/35 to-red-400/10" },
  { label: "R&B", query: "rnb", tint: "from-fuchsia-500/35 to-violet-400/10" },
  { label: "Classical", query: "classical", tint: "from-emerald-500/30 to-teal-300/10" },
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
  const { hidden } = useHiddenTracks();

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

  const visibleTracks = results.tracks.filter((track) => !hidden.includes(track.id));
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
          className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 pr-1.5 pl-3 transition-colors focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25"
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
            aria-label="Search tracks, artists, albums and playlists"
            placeholder="Songs, artists, albums, playlists"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden"
          />
          {searching || query.length > 0 ? (
            <button
              type="button"
              onClick={cancel}
              className="shrink-0 rounded-lg px-2 py-1 text-[12px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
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
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Recent
                </h2>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="rounded px-1 text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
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
            <h2 className="px-1 text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Browse by mood
            </h2>
            <ul className="grid grid-cols-2 gap-2">
              {categories.map((category) => (
                <li key={category.label}>
                  <button
                    type="button"
                    onClick={() => runSearch(category.query, true)}
                    className={`group relative flex h-[4.75rem] w-full items-end justify-between overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br ${category.tint} px-3 pb-2.5 text-left outline-none transition-all duration-300 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring/60`}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -top-4 -right-3 size-16 rounded-full bg-foreground/[0.06] blur-md transition-transform duration-500 group-hover:scale-125"
                    />
                    <span className="relative text-[15px] leading-tight font-semibold tracking-tight">
                      {category.label}
                    </span>
                    <span className="relative grid size-7 place-items-center rounded-full bg-background/45 text-foreground/80 backdrop-blur transition-transform duration-300 group-hover:-translate-y-0.5">
                      <IconArrowUpRight aria-hidden stroke={2} className="size-3.5" />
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
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  active
                    ? "bg-primary text-primary-foreground shadow-[0_8px_18px_-12px_var(--primary)]"
                    : "border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                {option.label}
                {status === "ready" ? (
                  <span
                    className={`rounded-full px-1 text-[10px] tabular-nums ${
                      active ? "bg-primary-foreground/20" : "bg-secondary"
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
                  <h2 className="truncate text-sm font-medium">Tracks</h2>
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
                  <h2 className="flex items-center gap-1.5 text-sm font-medium">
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
                        <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-[1.4rem] border border-border/50 bg-secondary shadow-[0_12px_28px_-24px_rgba(0,0,0,0.9)]">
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
                  <h2 className="flex items-center gap-1.5 text-sm font-medium">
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
                        <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-2xl border border-border/50 bg-secondary">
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
                  <h2 className="flex items-center gap-1.5 text-sm font-medium">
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
                        <span className="grid size-full aspect-square max-w-[6.5rem] place-items-center overflow-hidden rounded-full border border-border/50 bg-secondary transition-transform duration-300 group-hover:scale-[1.04]">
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
