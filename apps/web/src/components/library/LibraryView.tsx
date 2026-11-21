"use client";

import type { Track } from "@music/providers";
import {
  IconBookmarkFilled,
  IconCheck,
  IconChevronRight,
  IconDots,
  IconLayoutGrid,
  IconList,
  IconPencil,
  IconPlayerPlay,
  IconPlaylist,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUsers,
  IconUsersGroup,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { AddSongs } from "@/components/library/AddSongs";
import { TrackRow } from "@/components/search/TrackRow";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useBlends } from "@/hooks/useBlends";
import { useFriends } from "@/hooks/useFriends";
import { useHiddenTracks } from "@/hooks/useHiddenTracks";
import { useLibrary, useRecentTracks } from "@/hooks/usePreviewPlayer";
import { useProfile } from "@/hooks/useProfile";
import {
  createPlaylist,
  deletePlaylist,
  formatPlaylistDuration,
  type Playlist,
  playlistGenres,
  renamePlaylist,
} from "@/lib/library";
import { playQueue } from "@/lib/previewPlayer";

type Filter = "all" | "blends" | "playlists" | "liked" | "recent" | "artists";
type Sort = "recent" | "alpha" | "tracks";
type View = "grid" | "list";
type Kind = "playlist" | "blend";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "blends", label: "Blends" },
  { id: "playlists", label: "Playlists" },
  { id: "liked", label: "Saved songs" },
  { id: "recent", label: "Recent" },
  { id: "artists", label: "Artists" },
];

const sorts: { id: Sort; label: string }[] = [
  { id: "recent", label: "Recently added" },
  { id: "alpha", label: "A–Z" },
  { id: "tracks", label: "Most tracks" },
];

function uniqueArtists(tracks: Track[]) {
  const seen = new Set<string>();

  return tracks
    .filter((track) => track.artistId !== null)
    .filter((track) => {
      if (!track.artistId || seen.has(track.artistId)) {
        return false;
      }

      seen.add(track.artistId);

      return true;
    })
    .slice(0, 12);
}

function totalMinutes(tracks: Track[]): string {
  const minutes = Math.round(tracks.reduce((sum, track) => sum + track.durationSeconds, 0) / 60);

  return minutes > 0 ? `${minutes} min` : "0 min";
}

function formatCreatedDate(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(timestamp);
}

function firstArtwork(tracks: Track[]): string | null {
  return tracks.find((track) => track.artworkUrl)?.artworkUrl ?? null;
}

/** Up to three labels, then a +N chip: the card stays one line tall. */
function GenreChips({ genres }: { genres: string[] }) {
  if (genres.length === 0) {
    return <span className="block text-[11px] text-muted-foreground/80">No genre labels yet</span>;
  }

  const shown = genres.slice(0, 3);
  const extra = genres.length - shown.length;

  return (
    <span className="flex flex-wrap items-center gap-1">
      {shown.map((genre) => (
        <span
          key={genre}
          className="max-w-[6.5rem] truncate rounded-md bg-secondary px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-muted-foreground uppercase"
        >
          {genre}
        </span>
      ))}
      {extra > 0 ? (
        <span
          title={genres.slice(3).join(", ")}
          className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-primary"
        >
          +{extra}
        </span>
      ) : null}
    </span>
  );
}

type CoverProps = {
  tracks: Track[];
  children?: React.ReactNode;
};

function CollectionCover({ tracks, children }: CoverProps) {
  const artwork = firstArtwork(tracks);

  return (
    <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-[1.75rem] border border-border/50 bg-secondary shadow-[0_12px_28px_-24px_rgba(0,0,0,0.9)]">
      {artwork ? (
        // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
        <img
          src={artwork}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
      ) : (
        <IconPlaylist aria-hidden stroke={1.5} className="size-7 text-muted-foreground" />
      )}
      {children}
    </span>
  );
}

type PlaylistCardProps = {
  playlist: Playlist;
  view: View;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onRename: () => void;
  onDelete: () => void;
};

function PlaylistCard({
  playlist,
  view,
  menuOpen,
  onToggleMenu,
  onRename,
  onDelete,
}: PlaylistCardProps) {
  const genres = playlistGenres(playlist.tracks);
  const duration = formatPlaylistDuration(
    playlist.tracks.reduce((sum, track) => sum + track.durationSeconds, 0),
  );
  const meta = `${playlist.tracks.length} ${
    playlist.tracks.length === 1 ? "track" : "tracks"
  } · created ${formatCreatedDate(playlist.createdAt)}`;

  const menu = menuOpen ? (
    <div className="absolute top-7 right-0 z-20 w-36 overflow-hidden rounded-xl border border-border/60 bg-popover p-1 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)]">
      <button
        type="button"
        onClick={onRename}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconPencil aria-hidden stroke={1.9} className="size-3.5 text-muted-foreground" />
        Rename
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconTrash aria-hidden stroke={1.9} className="size-3.5" />
        Delete
      </button>
    </div>
  ) : null;

  if (view === "list") {
    return (
      <div className="relative flex items-center gap-3 rounded-xl border border-border/50 bg-card/40 p-2 transition-colors hover:bg-card/70">
        <Link
          href={`/library/${playlist.id}`}
          className="flex min-w-0 flex-1 items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span className="size-11 shrink-0 overflow-hidden rounded-lg border border-border/50 bg-secondary">
            {firstArtwork(playlist.tracks) ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img
                src={firstArtwork(playlist.tracks) ?? ""}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            ) : (
              <span className="grid size-full place-items-center text-muted-foreground">
                <IconPlaylist aria-hidden stroke={1.5} className="size-4" />
              </span>
            )}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{playlist.name}</span>
            <span className="block text-[11px] text-muted-foreground">{meta}</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={onToggleMenu}
          aria-label={`Options for ${playlist.name}`}
          aria-expanded={menuOpen}
          className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconDots aria-hidden stroke={2} className="size-4" />
        </button>

        {menuOpen ? (
          <button
            type="button"
            aria-label="Close playlist menu"
            onClick={onToggleMenu}
            className="fixed inset-0 z-10 cursor-default"
          />
        ) : null}

        {menu}
      </div>
    );
  }

  return (
    <div className="relative">
      <Link
        href={`/library/${playlist.id}`}
        className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <CollectionCover tracks={playlist.tracks} />

        <span className="min-w-0 pr-6">
          <span className="block truncate text-[13px] font-medium">{playlist.name}</span>
          <span className="mt-1 block">
            <GenreChips genres={genres} />
          </span>
          <span className="mt-1 block text-[11px] text-muted-foreground tabular-nums">
            {duration} · {meta}
          </span>
        </span>
      </Link>

      <button
        type="button"
        onClick={onToggleMenu}
        aria-label={`Options for ${playlist.name}`}
        aria-expanded={menuOpen}
        className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-background/70 text-foreground opacity-80 backdrop-blur outline-none transition-all hover:bg-background hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconDots aria-hidden stroke={2} className="size-4" />
      </button>

      {menuOpen ? (
        <button
          type="button"
          aria-label="Close playlist menu"
          onClick={onToggleMenu}
          className="fixed inset-0 z-10 cursor-default"
        />
      ) : null}

      {menu}
    </div>
  );
}

type BlendCardProps = {
  blend: {
    id: string;
    name: string;
    tracks: Track[];
    members: { id: string; name: string }[];
  };
  view: View;
};

function BlendCard({ blend, view }: BlendCardProps) {
  const genres = playlistGenres(blend.tracks);
  const duration = formatPlaylistDuration(
    blend.tracks.reduce((sum, track) => sum + track.durationSeconds, 0),
  );
  const names = blend.members.map((member) => member.name);
  const credits =
    names.length === 0
      ? "Just you"
      : names.length <= 2
        ? names.join(" & ")
        : `${names.slice(0, 2).join(", ")} +${names.length - 2}`;

  if (view === "list") {
    return (
      <Link
        href={`/library/${blend.id}`}
        className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/40 p-2 outline-none transition-colors hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span className="size-11 shrink-0 overflow-hidden rounded-lg border border-border/50 bg-secondary">
          {firstArtwork(blend.tracks) ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img
              src={firstArtwork(blend.tracks) ?? ""}
              alt=""
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground">
              <IconUsersGroup aria-hidden stroke={1.5} className="size-4" />
            </span>
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{blend.name}</span>
          <span className="block truncate text-[11px] text-muted-foreground">
            Blend · {credits}
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/library/${blend.id}`}
      className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <CollectionCover tracks={blend.tracks}>
        <span className="absolute top-1.5 left-1.5 rounded-full bg-background/75 px-2 py-0.5 text-[9px] font-bold tracking-wide text-foreground uppercase backdrop-blur">
          Blend
        </span>
      </CollectionCover>

      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium">{blend.name}</span>
        <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
          <IconUsers aria-hidden stroke={1.8} className="size-3 shrink-0" />
          <span className="truncate">{credits}</span>
        </span>
        <span className="mt-1 block">
          <GenreChips genres={genres} />
        </span>
        <span className="mt-1 block text-[11px] text-muted-foreground tabular-nums">
          {duration} · {blend.tracks.length} {blend.tracks.length === 1 ? "track" : "tracks"}
        </span>
      </span>
    </Link>
  );
}

export function LibraryView() {
  const router = useRouter();
  const profile = useProfile();
  const { liked, playlists } = useLibrary();
  const { blends, create: createSharedBlend, status: blendStatus } = useBlends();
  const { friends, me } = useFriends();
  const { hidden } = useHiddenTracks();
  const recents = useRecentTracks();
  const [mounted, setMounted] = useState(false);
  const [creating, setCreating] = useState<Kind | null>(null);
  const [name, setName] = useState("");
  const [draftTracks, setDraftTracks] = useState<Track[]>([]);
  const [draftFriends, setDraftFriends] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<View>("grid");
  const [query, setQuery] = useState("");
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [deleting, setDeleting] = useState<Playlist | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  /* A menu that only closes from inside itself traps the reader on the card. */
  useEffect(() => {
    if (!menuFor) {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuFor(null);
      }
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [menuFor]);

  const needle = query.trim().toLowerCase();
  const matches = (text: string) => needle.length === 0 || text.toLowerCase().includes(needle);

  let visiblePlaylists = playlists.filter(
    (playlist) => matches(playlist.name) || playlist.tracks.some((track) => matches(track.title)),
  );

  if (sort === "alpha") {
    visiblePlaylists = [...visiblePlaylists].sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === "tracks") {
    visiblePlaylists = [...visiblePlaylists].sort((a, b) => b.tracks.length - a.tracks.length);
  } else {
    visiblePlaylists = [...visiblePlaylists].sort((a, b) => b.createdAt - a.createdAt);
  }

  const visibleBlends = blends.filter(
    (blend) => matches(blend.name) || blend.tracks.some((track) => matches(track.title)),
  );

  /* Hidden tracks stay listed as disabled rows; only playback skips them. */
  let visibleLiked = liked.filter((track) => matches(track.title) || matches(track.artist));

  if (sort === "alpha") {
    visibleLiked = [...visibleLiked].sort((a, b) => a.title.localeCompare(b.title));
  }

  const visibleRecents = recents.filter((track) => matches(track.title) || matches(track.artist));
  const artists = uniqueArtists([...liked, ...recents]).filter((track) => matches(track.artist));

  const totalTracks = liked.length + playlists.reduce((sum, item) => sum + item.tracks.length, 0);
  const empty =
    liked.length === 0 && playlists.length === 0 && blends.length === 0 && recents.length === 0;
  const showBlends = filter === "all" || filter === "blends";
  const showPlaylists = filter === "all" || filter === "playlists";
  const showLiked = filter === "all" || filter === "liked";
  const showRecents = filter === "all" || filter === "recent";
  const showArtists = filter === "all" || filter === "artists";

  function startCreating(kind: Kind) {
    setCreating(kind);
    setName("");
    setDraftTracks([]);
    setDraftFriends([]);
    setFormError(null);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (creating === "blend") {
        const blend = await createSharedBlend({
          name: name.trim() || `${profile.displayName}'s blend`,
          members: draftFriends,
          tracks: draftTracks,
        });

        setCreating(null);
        router.push(`/library/${blend.id}`);
        return;
      }

      const playlist = createPlaylist(name, draftTracks);

      setCreating(null);
      router.push(`/library/${playlist.id}`);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "That could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function startRename(playlist: Playlist) {
    setMenuFor(null);
    setRenaming(playlist.id);
    setDraft(playlist.name);
  }

  function finishRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!renaming) {
      return;
    }

    renamePlaylist(renaming, draft);
    setRenaming(null);
    setDraft("");
  }

  function toggleMenu(playlistId: string) {
    setMenuFor((current) => (current === playlistId ? null : playlistId));
  }

  /* Deleting a playlist cannot be undone, so it waits for the dialog. */
  function requestDelete(playlist: Playlist) {
    setMenuFor(null);
    setDeleting(playlist);
  }

  if (!mounted) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-9 w-40 animate-pulse rounded-lg bg-secondary/60" />
        <div className="h-16 animate-pulse rounded-2xl bg-secondary/40" />
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((card) => (
            <div key={card} className="aspect-[4/5] animate-pulse rounded-xl bg-secondary/30" />
          ))}
        </div>
      </div>
    );
  }

  const draftGenres = playlistGenres(draftTracks);
  const pickableFriends = friends.filter((friend) => friend.id !== me?.id);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {playlists.length + blends.length}{" "}
            {playlists.length + blends.length === 1 ? "collection" : "collections"} · {totalTracks}{" "}
            {totalTracks === 1 ? "track" : "tracks"}
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">Library</h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              creating === "playlist" ? setCreating(null) : startCreating("playlist")
            }
            aria-expanded={creating === "playlist"}
            className="inline-flex items-center gap-1 rounded-lg border border-border/60 bg-card/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconPlus
              aria-hidden
              stroke={2}
              className={`size-3.5 transition-transform duration-200 ${
                creating === "playlist" ? "rotate-45" : ""
              }`}
            />
            Playlist
          </button>

          <button
            type="button"
            onClick={() => (creating === "blend" ? setCreating(null) : startCreating("blend"))}
            aria-expanded={creating === "blend"}
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconUsersGroup aria-hidden stroke={2} className="size-3.5" />
            Blend
          </button>
        </div>
      </header>

      {creating ? (
        <form
          onSubmit={handleCreate}
          className="-mt-3 flex flex-col gap-3 rounded-2xl border border-primary/30 bg-card/60 p-3"
        >
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-2.5 py-1.5 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25">
              {creating === "blend" ? (
                <IconUsersGroup
                  aria-hidden
                  stroke={1.7}
                  className="size-4 shrink-0 text-muted-foreground"
                />
              ) : (
                <IconPlaylist
                  aria-hidden
                  stroke={1.7}
                  className="size-4 shrink-0 text-muted-foreground"
                />
              )}
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={creating === "blend" ? "Name this blend" : "Name this playlist"}
                aria-label={creating === "blend" ? "New blend name" : "New playlist name"}
                maxLength={48}
                className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground/70"
              />
            </div>

            <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              {creating === "blend" ? "Blend" : "Playlist"}
            </span>
          </div>

          {creating === "blend" ? (
            <div className="flex flex-col gap-1.5">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Add friends
              </p>

              {pickableFriends.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">
                  {pickableFriends.map((friend) => {
                    const picked = draftFriends.includes(friend.id);

                    return (
                      <li key={friend.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftFriends((current) =>
                              current.includes(friend.id)
                                ? current.filter((id) => id !== friend.id)
                                : [...current, friend.id],
                            )
                          }
                          aria-pressed={picked}
                          className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                            picked
                              ? "border-primary/40 bg-primary/15 text-primary"
                              : "border-border/60 bg-background/40 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span
                            className={`size-4 shrink-0 rounded-full ${
                              friend.online ? "bg-emerald-500" : "bg-muted-foreground/40"
                            }`}
                            aria-hidden
                          />
                          {friend.name}
                          {picked ? (
                            <IconCheck aria-hidden stroke={2.4} className="size-3" />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  No friends yet.{" "}
                  <Link
                    href="/chat"
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >
                    Send a friends link
                  </Link>{" "}
                  and they can add songs here too.
                </p>
              )}
            </div>
          ) : null}

          <AddSongs
            existing={draftTracks}
            onAdd={(track) => setDraftTracks((current) => [...current, track])}
          />

          {draftTracks.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {draftTracks.map((track) => (
                <li
                  key={track.id}
                  className="flex items-center gap-2 rounded-lg bg-background/40 px-2 py-1.5"
                >
                  <span className="size-7 shrink-0 overflow-hidden rounded-md bg-secondary">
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
                  <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                    {track.title}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftTracks((current) => current.filter((item) => item.id !== track.id))
                    }
                    aria-label={`Remove ${track.title}`}
                    className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <IconX aria-hidden stroke={2.2} className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <GenreChips genres={draftGenres} />
            <button
              type="submit"
              disabled={saving || (name.trim().length === 0 && draftTracks.length === 0)}
              className="ml-auto rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground outline-none transition-opacity disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              {saving ? "Saving…" : creating === "blend" ? "Create blend" : "Save playlist"}
            </button>
            <button
              type="button"
              onClick={() => setCreating(null)}
              className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Cancel
            </button>
          </div>

          {formError ? (
            <p role="alert" className="text-[11px] text-destructive">
              {formError}
            </p>
          ) : null}
        </form>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border/60 bg-card/50 px-2.5 py-1.5 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25">
          <IconSearch aria-hidden stroke={1.8} className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your library"
            aria-label="Search your library"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
          />
          {query.length > 0 ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconX aria-hidden stroke={2.2} className="size-3.5" />
            </button>
          ) : null}
        </label>

        <select
          value={sort}
          onChange={(event) => setSort(event.target.value as Sort)}
          aria-label="Sort library"
          className="h-[34px] rounded-lg border border-border/60 bg-card/50 px-2 text-[11px] font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {sorts.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-card/50 p-0.5">
          <button
            type="button"
            onClick={() => setView("grid")}
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            className={`grid size-7 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
              view === "grid"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconLayoutGrid aria-hidden stroke={1.8} className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            aria-label="List view"
            aria-pressed={view === "list"}
            className={`grid size-7 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
              view === "list"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconList aria-hidden stroke={1.8} className="size-4" />
          </button>
        </div>
      </div>

      <div className="-mx-1 -mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {filters.map((option) => {
          const active = filter === option.id;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              aria-pressed={active}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {renaming ? (
        <form
          onSubmit={finishRename}
          className="-mt-3 flex items-center gap-2 rounded-xl border border-primary/40 bg-card/60 px-2.5 py-1.5 ring-1 ring-primary/20"
        >
          <IconPlaylist
            aria-hidden
            stroke={1.7}
            className="size-4 shrink-0 text-muted-foreground"
          />
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Playlist name"
            maxLength={48}
            className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={draft.trim().length === 0}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground outline-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconCheck aria-hidden stroke={2.2} className="size-3.5" />
            Save
          </button>
          <button
            type="button"
            onClick={() => setRenaming(null)}
            aria-label="Cancel rename"
            className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconX aria-hidden stroke={2.2} className="size-3.5" />
          </button>
        </form>
      ) : null}

      {empty ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/60 px-5 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
            <IconBookmarkFilled aria-hidden stroke={1.4} className="size-5" />
          </span>
          <p className="text-sm font-medium">Your library is waiting</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            Save a track from any row menu and it lands here. Playlists stay on this device; blends
            are shared with the friends you pick.
          </p>
          <Link
            href="/"
            className="mt-1 inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Find music
            <IconChevronRight aria-hidden stroke={1.8} className="size-3.5" />
          </Link>
        </div>
      ) : null}

      {showLiked ? (
        <section className="overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-primary/15 via-card/70 to-card/40 p-3.5">
          <div className="flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/60 text-primary-foreground shadow-[0_12px_28px_-14px_var(--primary)]">
              <IconBookmarkFilled aria-hidden stroke={1.5} className="size-6" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold tracking-tight">Saved songs</p>
              <p className="text-[11px] text-muted-foreground">
                {liked.length} {liked.length === 1 ? "track" : "tracks"} · {totalMinutes(liked)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => playQueue(liked.filter((track) => !hidden.includes(track.id)))}
              disabled={liked.length === 0}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconPlayerPlay aria-hidden stroke={2} className="size-3.5" />
              Play
            </button>
          </div>
        </section>
      ) : null}

      {showBlends ? (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="flex items-center gap-1.5 text-sm font-medium">
              <IconUsersGroup aria-hidden stroke={1.8} className="size-4 text-muted-foreground" />
              Blends
            </h2>
            <span className="text-[11px] text-muted-foreground">
              {blendStatus === "loading" ? "Syncing…" : `${visibleBlends.length}/${blends.length}`}
            </span>
          </div>

          {visibleBlends.length > 0 ? (
            view === "grid" ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {visibleBlends.map((blend) => (
                  <li key={blend.id}>
                    <BlendCard blend={blend} view="grid" />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="flex flex-col gap-2">
                {visibleBlends.map((blend) => (
                  <li key={blend.id}>
                    <BlendCard blend={blend} view="list" />
                  </li>
                ))}
              </ul>
            )
          ) : (
            <p className="rounded-xl border border-dashed border-border/60 px-3 py-5 text-center text-xs text-muted-foreground">
              {needle.length > 0
                ? `No blend matches “${query.trim()}”.`
                : "No blends yet. Pick friends and songs with the Blend button and everyone you chose can add more."}
            </p>
          )}
        </section>
      ) : null}

      {showPlaylists ? (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-sm font-medium">Your playlists</h2>
            <span className="text-[11px] text-muted-foreground">
              {visiblePlaylists.length}/{playlists.length}
            </span>
          </div>

          {visiblePlaylists.length > 0 ? (
            view === "grid" ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {visiblePlaylists.map((playlist) => (
                  <li key={playlist.id}>
                    <PlaylistCard
                      playlist={playlist}
                      view="grid"
                      menuOpen={menuFor === playlist.id}
                      onToggleMenu={() => toggleMenu(playlist.id)}
                      onRename={() => startRename(playlist)}
                      onDelete={() => requestDelete(playlist)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="flex flex-col gap-2">
                {visiblePlaylists.map((playlist) => (
                  <li key={playlist.id}>
                    <PlaylistCard
                      playlist={playlist}
                      view="list"
                      menuOpen={menuFor === playlist.id}
                      onToggleMenu={() => toggleMenu(playlist.id)}
                      onRename={() => startRename(playlist)}
                      onDelete={() => requestDelete(playlist)}
                    />
                  </li>
                ))}
              </ul>
            )
          ) : (
            <p className="rounded-xl border border-dashed border-border/60 px-3 py-5 text-center text-xs text-muted-foreground">
              {needle.length > 0
                ? `No playlist matches “${query.trim()}”.`
                : "No playlists yet. Make one with the Playlist button and search for its first songs."}
            </p>
          )}
        </section>
      ) : null}

      {showLiked && visibleLiked.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-sm font-medium">Saved tracks</h2>
            <span className="text-[11px] text-muted-foreground">{totalMinutes(visibleLiked)}</span>
          </div>

          <ul className="flex flex-col gap-2">
            {visibleLiked.map((track) => (
              <TrackRow key={`liked-${track.id}`} track={track} queue={visibleLiked} />
            ))}
          </ul>
        </section>
      ) : null}

      {showRecents && visibleRecents.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-sm font-medium">Recently played</h2>
            <span className="text-[11px] text-muted-foreground">{visibleRecents.length}</span>
          </div>

          <ul className="flex flex-col gap-2">
            {visibleRecents.map((track) => (
              <TrackRow key={`recent-${track.id}`} track={track} queue={visibleRecents} />
            ))}
          </ul>
        </section>
      ) : null}

      {showArtists && artists.length > 0 ? (
        <section className="flex flex-col gap-2.5">
          <h2 className="px-1 text-sm font-medium">Artists you play</h2>

          <ul className="flex gap-2 overflow-x-auto pb-1">
            {artists.map((track) => (
              <li key={track.artistId} className="shrink-0">
                <Link
                  href={`/artist/${track.artistId}`}
                  className="group flex w-[5.5rem] flex-col items-center gap-1.5 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <span className="size-[4.25rem] overflow-hidden rounded-full border border-border/50 bg-secondary transition-transform duration-300 group-hover:scale-[1.04]">
                    {track.artworkUrl ? (
                      // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                      <img
                        src={track.artworkUrl}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="grid size-full place-items-center text-[11px] font-semibold text-muted-foreground">
                        {track.artist.slice(0, 2)}
                      </span>
                    )}
                  </span>
                  <span className="line-clamp-2 text-[11px] leading-tight font-medium">
                    {track.artist}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!empty && needle.length > 0 && !showArtists ? (
        <p className="px-1 text-center text-[11px] text-muted-foreground">
          Search covers this device&apos;s library and the blends you share.
        </p>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete “${deleting?.name ?? "this playlist"}”?`}
        description="This playlist and its track list are removed from this device. It cannot be undone, and the songs themselves stay in the catalogue."
        confirmLabel="Delete playlist"
        onConfirm={() => {
          if (deleting) {
            deletePlaylist(deleting.id);
          }

          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
