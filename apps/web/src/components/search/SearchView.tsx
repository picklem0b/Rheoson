"use client";

import type { Album, Artist, ProviderId, PublicPlaylist, Track } from "@music/providers";
import {
  IconAlignLeft,
  IconArrowUpRight,
  IconDisc,
  IconHistory,
  IconLoader2,
  IconMicrophone2,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlaylist,
  IconSearch,
  IconWaveSine,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { type CSSProperties, type FormEvent, useEffect, useMemo, useRef, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { usePreferences } from "@/hooks/usePreferences";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { allowsKind, allowsProvider } from "@/lib/preferences";
import { providerLabel } from "@/lib/providers";
import {
  clearSearchHistory,
  forgetSearch,
  readSearchHistory,
  rememberSearch,
} from "@/lib/searchHistory";
import { trackKind } from "@/lib/trackKind";
import { displayArtist, displayTitle } from "@/lib/trackTitle";

type Filter = "all" | "tracks" | "artists" | "albums" | "playlists";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "tracks", label: "Songs" },
  { id: "artists", label: "Artists" },
  { id: "albums", label: "Albums" },
  { id: "playlists", label: "Playlists" },
];

/* Browse tiles: one hue each, so the grid reads as a shelf and not a table. */
const categories = [
  { label: "Lo-fi", query: "lofi", hue: 55 },
  { label: "Hip-Hop", query: "hip hop", hue: 18 },
  { label: "Electronic", query: "electronic", hue: 285 },
  { label: "Ambient", query: "ambient", hue: 195 },
  { label: "Jazz", query: "jazz", hue: 35 },
  { label: "Rock", query: "rock", hue: 5 },
  { label: "R&B", query: "rnb", hue: 335 },
  { label: "Classical", query: "classical", hue: 95 },
];

type Status = "idle" | "loading" | "ready" | "error";

type Results = {
  tracks: Track[];
  artists: Artist[];
  albums: Album[];
  playlists: PublicPlaylist[];
};

const emptyResults: Results = { tracks: [], artists: [], albums: [], playlists: [] };

/** At most this many suggestions are listed; repeat typing narrows the rest. */
const SUGGESTION_LIMIT = 20;

type Suggestion = {
  kind: "recent" | "lyrics" | "track" | "artist";
  label: string;
  detail: string;
  term: string;
};

type LyricMatch = { title: string; artist: string; snippet: string };

const suggestionIcons = {
  recent: IconHistory,
  lyrics: IconAlignLeft,
  track: IconMusic,
  artist: IconMicrophone2,
} as const;

type SearchRequest = { term: string; nonce: number };

type Hero =
  | { kind: "track"; track: Track }
  | { kind: "artist"; artist: Artist }
  | { kind: "album"; album: Album };

function matchScore(text: string | null | undefined, wanted: string): number {
  const value = (text ?? "").toLowerCase().trim();

  if (!value) {
    return 0;
  }

  if (value === wanted) {
    return 3;
  }

  /* A whole contained phrase is the next best thing to an exact match. */
  if (wanted.includes(value) || value.includes(wanted)) {
    return 2;
  }

  return 0;
}

/** One entry that best answers the term, the way a storefront leads with its pick. */
function topResult(results: Results, term: string): Hero | null {
  const wanted = term.trim().toLowerCase();
  const track = results.tracks[0];
  const artist = results.artists[0];
  const album = results.albums[0];

  /* "coldplay yellow" names both halves of a song, so the song wins over the
     first artist whose name happens to contain one of the words. */
  const scored: { score: number; hero: Hero }[] = [];

  if (track) {
    scored.push({
      score: matchScore(track.title, wanted) + matchScore(track.artist, wanted),
      hero: { kind: "track", track },
    });
  }

  if (artist) {
    scored.push({ score: matchScore(artist.name, wanted) * 1.5, hero: { kind: "artist", artist } });
  }

  if (album) {
    scored.push({
      score: matchScore(album.title, wanted) + matchScore(album.artist, wanted) * 0.5,
      hero: { kind: "album", album },
    });
  }

  if (scored.length === 0) {
    return null;
  }

  /* The track leads on a tie: it is the thing a search box is for. */
  scored.sort((a, b) => b.score - a.score);

  return scored[0]?.hero ?? null;
}

function Artwork({
  src,
  round = false,
  children,
}: {
  src: string | null;
  round?: boolean;
  children: React.ReactNode;
}) {
  /* Catalogue CDNs rotate hosts; a dead one falls back to the icon instead of
     leaving a broken image. */
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={`relative grid size-16 shrink-0 place-items-center overflow-hidden border border-border bg-secondary ${
        round ? "rounded-full" : "rounded-lg"
      }`}
    >
      {src && !failed ? (
        // biome-ignore lint/performance/noImgElement: catalogue artwork rotates between CDN hosts
        <img
          src={src}
          alt=""
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        children
      )}
    </span>
  );
}

function TopResult({ hero, queue }: { hero: Hero; queue: Track[] }) {
  const { playingId, loadingId, toggle } = usePreviewPlayer();

  if (hero.kind === "track") {
    const { track } = hero;
    const playing = playingId === track.id;
    const loading = loadingId === track.id;

    return (
      <Card className="flex-row items-center gap-3.5 rounded-xl border border-foreground/15 bg-card p-3 shadow-none ring-0">
        <Artwork src={track.artworkUrl}>
          <IconWaveSine aria-hidden className="size-5 text-muted-foreground" />
        </Artwork>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[21px] leading-tight font-semibold tracking-[-0.01em]">
            {displayTitle(track)}
          </p>
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
            <Badge variant="secondary" className="h-5 shrink-0 rounded-full px-2 text-[10px]">
              {trackKind(track).label}
            </Badge>
            <span className="truncate">{displayArtist(track)}</span>
          </p>
        </div>

        {track.previewSeconds ? (
          <Badge
            variant="outline"
            className="hidden shrink-0 rounded-full text-[10px] sm:inline-flex"
          >
            {track.previewSeconds}s
          </Badge>
        ) : null}

        <Button
          type="button"
          size="icon"
          onClick={() => void toggle(track, queue)}
          aria-label={`${playing ? "Pause" : "Play"} ${displayTitle(track)}`}
          className="size-11 shrink-0 rounded-full"
        >
          {loading ? (
            <IconLoader2 aria-hidden stroke={2} className="size-5 animate-spin" />
          ) : playing ? (
            <IconPlayerPause aria-hidden stroke={2} className="size-5" />
          ) : (
            <IconPlayerPlay aria-hidden stroke={2} className="size-5" />
          )}
        </Button>
      </Card>
    );
  }

  const artist = hero.kind === "artist" ? hero.artist : null;
  const album = hero.kind === "album" ? hero.album : null;
  const href = artist
    ? `/artist/${artist.id}?provider=${artist.provider}`
    : `/album/${album?.id}?provider=${album?.provider}`;

  return (
    <Link
      href={href}
      className="group flex items-center gap-3.5 rounded-xl border border-foreground/15 pane p-3 outline-none transition-colors hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <Artwork src={artist?.artworkUrl ?? album?.artworkUrl ?? null} round={Boolean(artist)}>
        {artist ? (
          <IconMicrophone2 aria-hidden className="size-5 text-muted-foreground" />
        ) : (
          <IconDisc aria-hidden className="size-5 text-muted-foreground" />
        )}
      </Artwork>

      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-[21px] leading-tight tracking-[-0.01em]">
          {artist?.name ?? album?.title}
        </p>
        <p className="mt-1 truncate text-[12px] text-muted-foreground">
          {artist ? "Artist" : `Album · ${album?.artist}`}
        </p>
      </div>

      <span className="grid size-11 shrink-0 place-items-center rounded-full border border-foreground/20 text-foreground transition-colors group-hover:bg-secondary">
        <IconArrowUpRight aria-hidden stroke={2} className="size-5" />
      </span>
    </Link>
  );
}

function FilterChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
        active
          ? "border-primary/50 bg-primary/10 text-foreground"
          : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

export function SearchView() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { preferences } = usePreferences();
  const { track: playingTrack, playingId } = usePreviewPlayer();
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const [rawResults, setRawResults] = useState<Results>(emptyResults);
  const [filter, setFilter] = useState<Filter>("all");
  /* Per-search narrowing: one catalogue, or only the clips, without changing
     the saved Advanced settings. */
  const [source, setSource] = useState<ProviderId | "all">("all");
  const [previewOnly, setPreviewOnly] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [lyricMatches, setLyricMatches] = useState<LyricMatch[]>([]);

  const activeTerm = request?.term ?? null;
  const loading = status === "loading";

  /* Advanced settings own which catalogues and which song shapes are read; the
     chips on the results screen narrow that set for this search only. */
  const results = useMemo<Results>(() => {
    const byProvider = <T extends { provider: Track["provider"] }>(rows: T[]) =>
      rows.filter(
        (row) =>
          allowsProvider(preferences, row.provider) &&
          (source === "all" || row.provider === source),
      );

    return {
      tracks: byProvider(rawResults.tracks).filter(
        (track) =>
          allowsKind(preferences, trackKind(track).id) &&
          (previewOnly ? Boolean(track.previewSeconds) : !track.previewSeconds),
      ),
      /* Artists, albums and playlists have no preview length, so a preview-only
         search leaves them out rather than offering a clip that does not exist. */
      artists: previewOnly ? [] : byProvider(rawResults.artists),
      albums: previewOnly ? [] : byProvider(rawResults.albums),
      playlists: previewOnly ? [] : byProvider(rawResults.playlists),
    };
  }, [preferences, previewOnly, rawResults, source]);

  /* Only the catalogues chosen in Advanced settings are asked. */
  const providerParam = preferences.searchProviders.join(",");

  useEffect(() => {
    setHistory(readSearchHistory());

    /* A pointer gets the field straight away; a phone keeps its keyboard down
       until the field is tapped. */
    if (window.matchMedia("(min-width: 768px)").matches) {
      inputRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2 || trimmed === activeTerm) {
      return;
    }

    const timer = window.setTimeout(() => {
      setRequest((current) => ({ term: trimmed, nonce: (current?.nonce ?? 0) + 1 }));
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query, activeTerm]);

  useEffect(() => {
    if (!request) {
      return;
    }

    const controller = new AbortController();
    setStatus("loading");
    setError(null);

    const query = new URLSearchParams({ q: request.term });

    if (providerParam) {
      query.set("providers", providerParam);
    }

    fetch(`/api/search?${query.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as
          | (Partial<Results> & { error?: string })
          | null;

        if (!response.ok) {
          throw new Error(payload?.error ?? "Search is unavailable right now.");
        }

        setRawResults({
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

        setError(cause instanceof Error ? cause.message : "Search is unavailable right now.");
        setStatus("error");
      });

    return () => controller.abort();
  }, [providerParam, request]);

  /* A phrase longer than a title is worth asking the lyrics service about; the
     answer only survives when the line is actually in the song. */
  useEffect(() => {
    const term = query.trim();

    if (term.length < 8 || term.split(/\s+/).length < 3) {
      setLyricMatches([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search/lyrics?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then(async (response) => {
          const payload = (await response.json().catch(() => null)) as {
            matches?: LyricMatch[];
          } | null;

          setLyricMatches(payload?.matches ?? []);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setLyricMatches([]);
          }
        });
    }, 600);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  /* While typing: recent searches that still match, verified lyric lines, then
     the catalogue's own answers. Twenty is the ceiling, the rest is narrowed by
     typing more. */
  const suggestions = useMemo<Suggestion[]>(() => {
    const term = query.trim().toLowerCase();

    if (term.length < 2) {
      return [];
    }

    const items: Suggestion[] = [];
    const seen = new Set<string>();

    const add = (entry: Suggestion) => {
      const key = entry.label.toLowerCase();

      if (seen.has(key)) {
        return;
      }

      seen.add(key);
      items.push(entry);
    };

    for (const entry of history) {
      if (entry.toLowerCase().includes(term) && entry.toLowerCase() !== term) {
        add({ kind: "recent", label: entry, detail: "Recent search", term: entry });
      }
    }

    for (const match of lyricMatches) {
      add({
        kind: "lyrics",
        label: match.title,
        detail: `Lyrics: ${match.snippet}`,
        term: `${match.title} ${match.artist}`,
      });
    }

    for (const track of results.tracks.slice(0, 8)) {
      add({
        kind: "track",
        label: displayTitle(track),
        detail: `${displayArtist(track)} · ${providerLabel(track.provider)}`,
        term: `${displayTitle(track)} ${displayArtist(track)}`,
      });
    }

    for (const artist of results.artists.slice(0, 4)) {
      add({
        kind: "artist",
        label: artist.name,
        detail: `Artist · ${providerLabel(artist.provider)}`,
        term: artist.name,
      });
    }

    return items.slice(0, SUGGESTION_LIMIT);
  }, [history, lyricMatches, query, results.artists, results.tracks]);

  function runSearch(raw: string, remember: boolean) {
    const trimmed = raw.trim();

    if (trimmed.length < 2) {
      return;
    }

    setQuery(trimmed);
    setFilter("all");
    setSource("all");
    setPreviewOnly(false);
    setRequest((current) => ({ term: trimmed, nonce: (current?.nonce ?? 0) + 1 }));

    if (remember) {
      setHistory(rememberSearch(trimmed));
    }

    inputRef.current?.blur();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuggesting(false);
    runSearch(query, true);
  }

  function runSuggestion(entry: Suggestion) {
    setSuggesting(false);
    runSearch(entry.term, true);
  }

  function handleChange(value: string) {
    setQuery(value);

    if (value.trim().length === 0) {
      setRequest(null);
      setRawResults(emptyResults);
      setError(null);
      setStatus("idle");
    }
  }

  /* Cancel is the whole exit: text, results, filter and focus all reset. */
  function cancel() {
    setQuery("");
    setRequest(null);
    setRawResults(emptyResults);
    setFilter("all");
    setSource("all");
    setPreviewOnly(false);
    setError(null);
    setStatus("idle");
    setSuggesting(false);
    setLyricMatches([]);
    inputRef.current?.blur();
  }

  const counts: Record<Filter, number> = {
    all:
      results.tracks.length +
      results.artists.length +
      results.albums.length +
      results.playlists.length,
    tracks: results.tracks.length,
    artists: results.artists.length,
    albums: results.albums.length,
    playlists: results.playlists.length,
  };
  const searching = status === "loading" || status === "ready";
  const nothingFound = status === "ready" && counts.all === 0;
  const hero = status === "ready" ? topResult(results, activeTerm ?? "") : null;
  /* Catalogue chips list what actually answered, not every configured source. */
  const sources = [
    ...new Set([
      ...rawResults.tracks.map((entry) => entry.provider),
      ...rawResults.artists.map((entry) => entry.provider),
      ...rawResults.albums.map((entry) => entry.provider),
      ...rawResults.playlists.map((entry) => entry.provider),
    ]),
  ];
  /* A search shows the tracks that play in full. The 30-second clips are a
     shelf of their own, behind the previews chip — Discover is their screen. */
  const previews = rawResults.tracks.filter(
    (track) =>
      Boolean(track.previewSeconds) &&
      allowsProvider(preferences, track.provider) &&
      allowsKind(preferences, trackKind(track).id),
  ).length;
  const filtering = source !== "all" || previewOnly;
  const showResults = searching;

  function resetFilters() {
    setSource("all");
    setPreviewOnly(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={handleSubmit}
        className="sticky top-[4.25rem] z-20 -mx-3 border-b border-foreground/10 bg-background/90 px-3 py-2 backdrop-blur-md lg:top-[4.5rem] lg:-mx-8 lg:px-8"
      >
        <search className="relative block">
          <IconSearch
            aria-hidden
            stroke={1.9}
            className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => handleChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                cancel();
              }
            }}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            name="search"
            spellCheck={false}
            onFocus={() => setSuggesting(true)}
            onBlur={() => window.setTimeout(() => setSuggesting(false), 120)}
            aria-label="Search songs, artists, albums and playlists"
            aria-expanded={suggesting && suggestions.length > 0}
            aria-controls="search-suggestions"
            placeholder="What do you want to play?"
            className="h-12 rounded-full border-foreground/15 bg-secondary/60 pr-12 pl-11 text-[15px] shadow-none transition-[border-color,background-color,box-shadow] placeholder:text-muted-foreground/65 focus-visible:border-primary/50 focus-visible:bg-secondary focus-visible:ring-4 focus-visible:ring-primary/10 [&::-webkit-search-cancel-button]:hidden"
          />

          {loading ? (
            <span className="absolute top-1/2 right-4 -translate-y-1/2">
              <IconLoader2
                aria-hidden
                stroke={2}
                className="size-[17px] animate-spin text-muted-foreground"
              />
            </span>
          ) : query.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={cancel}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full text-muted-foreground"
            >
              <IconX aria-hidden stroke={2} className="size-4" />
            </Button>
          ) : null}
        </search>

        {suggesting && suggestions.length > 0 ? (
          <div
            id="search-suggestions"
            role="listbox"
            aria-label="Search suggestions"
            className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-lg"
          >
            {suggestions.map((entry) => {
              const Icon = suggestionIcons[entry.kind];

              return (
                <button
                  key={`${entry.kind}-${entry.label}-${entry.term}`}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => runSuggestion(entry)}
                  className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left outline-none transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <Icon
                    aria-hidden
                    stroke={1.8}
                    className={`size-4 shrink-0 ${
                      entry.kind === "lyrics" ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{entry.label}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {entry.detail}
                    </span>
                  </span>
                  <IconArrowUpRight
                    aria-hidden
                    stroke={1.8}
                    className="size-3.5 shrink-0 text-muted-foreground"
                  />
                </button>
              );
            })}

            {suggestions.length >= SUGGESTION_LIMIT ? (
              <p className="px-2.5 py-1.5 text-[11px] text-muted-foreground">
                First {SUGGESTION_LIMIT} matches — type a little more to narrow them.
              </p>
            ) : null}
          </div>
        ) : null}
      </form>

      {status === "idle" ? (
        <div className="flex flex-col gap-6">
          {history.length > 0 ? (
            <section className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[13px] font-semibold">Recent searches</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    clearSearchHistory();
                    setHistory([]);
                  }}
                  className="rounded-full text-[11px] text-muted-foreground"
                >
                  Clear
                </Button>
              </div>

              <ul className="flex flex-wrap gap-1.5">
                {history.map((entry) => (
                  <li
                    key={entry}
                    className="inline-flex items-stretch overflow-hidden rounded-full border border-foreground/20"
                  >
                    <button
                      type="button"
                      onClick={() => runSearch(entry, true)}
                      className="px-3 py-1.5 text-[12px] font-medium outline-none transition-colors hover:bg-secondary focus-visible:bg-secondary"
                    >
                      {entry}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistory(forgetSearch(entry))}
                      aria-label={`Remove ${entry} from recent searches`}
                      className="border-l border-foreground/15 px-2 text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:bg-secondary"
                    >
                      <IconX aria-hidden stroke={2} className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-3">
            <h2 className="text-[13px] font-semibold">Browse</h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((category) => (
                <li key={category.label}>
                  <button
                    type="button"
                    onClick={() => runSearch(category.query, true)}
                    style={{ "--tile-hue": category.hue } as CSSProperties}
                    className="moodTile group relative flex h-[5.5rem] w-full flex-col justify-end overflow-hidden rounded-xl border border-foreground/15 px-3 py-2.5 text-left outline-none transition-[background-color,transform] duration-300 hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <IconArrowUpRight
                      aria-hidden
                      stroke={1.9}
                      className="absolute top-2.5 right-2.5 size-4 text-foreground/55 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-foreground"
                    />
                    <span className="font-display text-[20px] leading-none tracking-[-0.01em]">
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
        <Tabs
          value={filter}
          onValueChange={(value) => setFilter(value as Filter)}
          className="gap-0"
        >
          <TabsList
            variant="line"
            className="w-full justify-start overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {filters.map((option) => (
              <TabsTrigger
                key={option.id}
                value={option.id}
                className="flex-none gap-1.5 rounded-full px-3 text-[12px]"
              >
                {option.label}
                {status === "ready" ? (
                  <span className="rounded-full bg-foreground/[0.06] px-1 text-[10px] tabular-nums">
                    {counts[option.id]}
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}

      {status === "ready" && (previews > 0 || sources.length > 1) ? (
        <div className="-mt-1 flex flex-wrap items-center gap-1.5 px-1">
          {previews > 0 ? (
            <FilterChip
              active={previewOnly}
              onClick={() => setPreviewOnly((value) => !value)}
              label={`30s previews ${previews}`}
            />
          ) : null}

          {sources.length > 1 ? (
            <>
              <FilterChip
                active={source === "all"}
                onClick={() => setSource("all")}
                label="Every catalogue"
              />
              {sources.map((provider) => (
                <FilterChip
                  key={provider}
                  active={source === provider}
                  onClick={() => setSource(provider)}
                  label={providerLabel(provider)}
                />
              ))}
            </>
          ) : null}

          {filtering ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={resetFilters}
              className="rounded-full text-[11px] text-muted-foreground"
            >
              Reset
            </Button>
          ) : null}
        </div>
      ) : null}

      {playingTrack && playingId === playingTrack.id ? (
        <Link
          href="/nowplaying"
          className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-2.5 py-2 outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-secondary">
            {playingTrack.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: catalogue artwork rotates between CDN hosts
              <img src={playingTrack.artworkUrl} alt="" className="size-full object-cover" />
            ) : (
              <span className="grid size-full place-items-center text-muted-foreground">
                <IconMusic aria-hidden className="size-4" />
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-medium tracking-wide text-muted-foreground">
              Playing
            </span>
            <span className="block truncate text-[13px] font-semibold">
              {displayTitle(playingTrack)}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              {displayArtist(playingTrack)}
            </span>
          </span>
          <IconPlayerPause aria-hidden stroke={2} className="size-4 shrink-0 text-primary" />
        </Link>
      ) : null}

      {status === "ready" && counts.all > 0 ? (
        <p className="px-1 text-[11px] text-muted-foreground">
          {counts.all} {counts.all === 1 ? "result" : "results"}
          {sources.length > 0
            ? ` · ${sources.map((source) => providerLabel(source)).join(" · ")}`
            : ""}
          {!previewOnly && previews > 0
            ? ` · ${previews} 30s ${previews === 1 ? "preview" : "previews"} hidden`
            : ""}
        </p>
      ) : null}

      {status === "error" ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-destructive/35 bg-destructive/[0.07] px-3 py-2.5"
        >
          <p className="min-w-0 flex-1 text-[12.5px]">
            {error ?? "Search is unavailable right now."}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => runSearch(activeTerm ?? "", false)}
            className="shrink-0 rounded-full text-[11.5px]"
          >
            Try again
          </Button>
        </div>
      ) : null}

      {loading && counts.all === 0 ? (
        <ul aria-hidden className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((row) => (
            <li key={row} className="flex items-center gap-3 py-2">
              <Skeleton className="size-11 shrink-0 rounded-md" />
              <span className="flex-1 space-y-2">
                <Skeleton className="h-3 w-1/2 rounded-full" />
                <Skeleton className="h-2.5 w-1/3 rounded-full" />
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {status === "ready" && nothingFound ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-foreground/20 px-4 py-8">
          <div>
            <p className="text-sm font-medium">
              {filtering
                ? "Nothing under these filters"
                : previews > 0
                  ? "Only 30-second previews matched"
                  : `No results for “${activeTerm}”`}
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {filtering
                ? "The catalogue answered, but nothing here matches the filters above."
                : previews > 0
                  ? "Search plays full tracks. The clips are behind the previews chip, and Discover is their screen."
                  : "Check the spelling, or start from a genre."}
            </p>
          </div>

          {filtering ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="rounded-full text-[11.5px]"
            >
              Clear filters
            </Button>
          ) : previews > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewOnly(true)}
              className="rounded-full text-[11.5px]"
            >
              Show {previews} 30s {previews === 1 ? "preview" : "previews"}
            </Button>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {categories.slice(0, 4).map((category) => (
                <li key={category.label}>
                  <button
                    type="button"
                    onClick={() => runSearch(category.query, true)}
                    className="rounded-full border border-foreground/20 px-3 py-1.5 text-[11.5px] font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {category.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {showResults ? (
        <div
          aria-busy={loading}
          className={`flex flex-col gap-6 transition-opacity duration-200 ${
            loading ? "pointer-events-none opacity-55" : ""
          }`}
        >
          {filter === "all" && hero ? (
            <section className="flex flex-col gap-2.5">
              <h2 className="px-1 text-[13px] font-semibold">Top result</h2>
              <TopResult hero={hero} queue={results.tracks} />
            </section>
          ) : null}

          {(filter === "all" || filter === "tracks") && results.tracks.length > 0 ? (
            <section className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-[13px] font-semibold">Songs</h2>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {results.tracks.length}
                </span>
              </div>

              <ul className="flex flex-col gap-1">
                {(filter === "all" ? results.tracks.slice(0, 5) : results.tracks).map((track) => (
                  <TrackRow
                    key={`${track.provider}-${track.id}`}
                    track={track}
                    queue={results.tracks}
                  />
                ))}
              </ul>

              {filter === "all" && results.tracks.length > 5 ? (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setFilter("tracks")}
                  className="self-start text-[11.5px]"
                >
                  See all {results.tracks.length} songs
                </Button>
              ) : null}
            </section>
          ) : null}

          {(filter === "all" || filter === "artists") && results.artists.length > 0 ? (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-[13px] font-semibold">Artists</h2>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {results.artists.length}
                </span>
              </div>

              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                {results.artists.map((artist) => (
                  <li key={artist.id} className="min-w-0">
                    <Link
                      href={`/artist/${artist.id}?provider=${artist.provider}`}
                      className="group flex flex-col items-center gap-2 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-full border border-border bg-secondary transition-transform duration-300 group-hover:scale-[1.03]">
                        <IconMicrophone2 aria-hidden className="size-5 text-muted-foreground" />
                        {artist.artworkUrl ? (
                          // biome-ignore lint/performance/noImgElement: catalogue artwork rotates between CDN hosts
                          <img
                            src={artist.artworkUrl}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                            className="absolute inset-0 size-full object-cover"
                          />
                        ) : null}
                      </span>
                      <span className="line-clamp-2 text-[11.5px] leading-tight font-medium">
                        {artist.name}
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
                <h2 className="text-[13px] font-semibold">Albums</h2>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {results.albums.length}
                </span>
              </div>

              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {results.albums.map((album) => (
                  <li key={album.id} className="min-w-0">
                    <Link
                      href={`/album/${album.id}?provider=${album.provider}`}
                      className="group flex flex-col gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-lg border border-border bg-secondary">
                        <IconDisc aria-hidden className="size-5 text-muted-foreground" />
                        {album.artworkUrl ? (
                          // biome-ignore lint/performance/noImgElement: catalogue artwork rotates between CDN hosts
                          <img
                            src={album.artworkUrl}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-medium">
                          {album.title}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {album.artist}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {(filter === "all" || filter === "playlists") && results.playlists.length > 0 ? (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-[13px] font-semibold">Playlists</h2>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {results.playlists.length}
                </span>
              </div>

              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {results.playlists.map((playlist) => (
                  <li key={playlist.id} className="min-w-0">
                    <Link
                      href={`/playlist/${playlist.id}?provider=${playlist.provider}`}
                      className="group flex flex-col gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-lg border border-border bg-secondary">
                        <IconPlaylist aria-hidden className="size-5 text-muted-foreground" />
                        {playlist.artworkUrl ? (
                          // biome-ignore lint/performance/noImgElement: catalogue artwork rotates between CDN hosts
                          <img
                            src={playlist.artworkUrl}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-medium">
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

          {filter !== "all" && counts[filter] === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-foreground/20 px-4 py-8 text-center">
              <p className="text-[12.5px] text-muted-foreground">
                No {filter} for “{activeTerm}”.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFilter("all")}
                className="rounded-full text-[11.5px]"
              >
                Show everything
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
