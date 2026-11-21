"use client";

import { APP_NAME, formatDuration } from "@music/shared";
import {
  IconArchive,
  IconArrowsShuffle,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconDevices,
  IconDownload,
  IconLock,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipForward,
  IconRepeat,
  IconUserCircle,
  IconVolume,
  IconWand,
} from "@tabler/icons-react";
import { type FormEvent, useEffect, useState } from "react";

import { ProgressSlider } from "@/components/player/ProgressSlider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useFollows } from "@/hooks/useFollows";
import { useFriends } from "@/hooks/useFriends";
import { useListeningStats } from "@/hooks/useListeningStats";
import { useLibrary, usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { useProfile } from "@/hooks/useProfile";
import { downloadBackup, readLocalUsage } from "@/lib/backup";
import type { TablerIcon } from "@/lib/icons";
import { readListeningStreak } from "@/lib/listeningDays";
import {
  cycleRepeat,
  nextTrack,
  seekTo,
  setVolume,
  togglePlayback,
  toggleShuffle,
} from "@/lib/previewPlayer";
import {
  type ProfileAccent,
  profileAccentGradient,
  profileAccents,
  profileInitials,
  updateProfile,
} from "@/lib/profile";

type Section = "security" | "subscription" | "playback" | "devices" | "data";

const sections: {
  id: Section;
  title: string;
  hint: string;
  icon: TablerIcon;
}[] = [
  {
    id: "security",
    title: "Security",
    hint: "Sign-in method and session",
    icon: IconLock,
  },
  {
    id: "subscription",
    title: "Subscription",
    hint: "What plan this account runs on",
    icon: IconWand,
  },
  {
    id: "playback",
    title: "Playback",
    hint: "Transport, shuffle, repeat and volume",
    icon: IconPlayerPlay,
  },
  {
    id: "devices",
    title: "Devices",
    hint: "Where this account is open",
    icon: IconDevices,
  },
  {
    id: "data",
    title: "Your data",
    hint: "Backup and local storage",
    icon: IconArchive,
  },
];

function describeDevice(): string {
  if (typeof navigator === "undefined") {
    return "this device";
  }

  const ua = navigator.userAgent;
  const browser = ua.includes("Edg")
    ? "Edge"
    : ua.includes("OPR")
      ? "Opera"
      : ua.includes("Chrome")
        ? "Chrome"
        : ua.includes("Firefox")
          ? "Firefox"
          : ua.includes("Safari")
            ? "Safari"
            : "Browser";
  const platform = ua.includes("Android")
    ? "Android"
    : ua.includes("iPhone") || ua.includes("iPad")
      ? "iOS"
      : ua.includes("Mac")
        ? "macOS"
        : ua.includes("Win")
          ? "Windows"
          : ua.includes("Linux")
            ? "Linux"
            : "this device";

  return `${browser} · ${platform}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function ProfileView() {
  const profile = useProfile();
  const { liked, playlists } = useLibrary();
  const { count: followingCount } = useFollows();
  const social = useFriends();
  const stats = useListeningStats();
  const player = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(500);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [accent, setAccent] = useState<ProfileAccent>(profile.accent);
  const [open, setOpen] = useState<Section | null>(null);
  const [device, setDevice] = useState("this device");
  const [usage, setUsage] = useState({ bytes: 0, keys: 0 });
  const [streak, setStreak] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    setDevice(describeDevice());
    setUsage(readLocalUsage());
    setStreak(readListeningStreak());
  }, []);

  function startEditing() {
    setName(profile.displayName);
    setHandle(profile.handle);
    setAccent(profile.accent);
    setEditing(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateProfile({ displayName: name, handle, accent });
    setEditing(false);
  }

  const initial = profileInitials(profile.displayName);
  const tracksInPlaylists = playlists.reduce((sum, item) => sum + item.tracks.length, 0);

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Your account and the details saved with it. App settings — themes, playback, storage — are
          in Settings.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/60">
        <div className="flex items-center gap-3.5 p-3.5">
          <span
            className={`grid size-16 shrink-0 place-items-center rounded-full bg-gradient-to-br ${profileAccentGradient(
              profile.accent,
            )} text-lg font-semibold text-white shadow-[0_14px_30px_-16px_rgba(0,0,0,0.7)]`}
          >
            {initial}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] leading-tight font-semibold tracking-tight">
              {profile.displayName}
            </p>
            <p className="truncate text-xs text-muted-foreground">@{profile.handle}</p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              Guest account
            </span>
          </div>

          <button
            type="button"
            onClick={editing ? () => setEditing(false) : startEditing}
            className="shrink-0 rounded-lg border border-border/60 px-2.5 py-1.5 text-[11px] font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {editing ? "Cancel" : "Edit"}
          </button>
        </div>

        {editing ? (
          <form
            onSubmit={save}
            className="flex flex-col gap-3 border-t border-border/50 bg-background/30 p-3.5"
          >
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Display name
              </span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={40}
                className="rounded-lg border border-border/60 bg-card/60 px-2.5 py-1.5 text-sm outline-none focus:border-primary/40 focus:ring-1 focus:ring-primary/25"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Handle
              </span>
              <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-card/60 px-2.5 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25">
                <span className="text-sm text-muted-foreground">@</span>
                <input
                  value={handle}
                  onChange={(event) => setHandle(event.target.value.replace(/^@+/, ""))}
                  maxLength={24}
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none"
                />
              </div>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Avatar colour
              </span>
              <div className="flex items-center gap-2">
                {profileAccents.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAccent(preset.id)}
                    aria-label={preset.label}
                    aria-pressed={accent === preset.id}
                    className={`grid size-8 place-items-center rounded-full bg-gradient-to-br ${preset.gradient} outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring/60 ${
                      accent === preset.id
                        ? "scale-110 ring-2 ring-foreground/70 ring-offset-2 ring-offset-background"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  >
                    {accent === preset.id ? (
                      <IconCheck aria-hidden stroke={2.6} className="size-4 text-white" />
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                Save profile
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                Discard
              </button>
              <span className="ml-auto text-[10px] text-muted-foreground">
                Saved on this device
              </span>
            </div>
          </form>
        ) : null}
      </section>

      <section className="grid grid-cols-3 gap-2">
        {[
          { label: "Following", value: followingCount },
          { label: "Friends", value: social.friends.length },
          { label: "Streak", value: streak },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border/60 bg-card/50 px-3 py-2.5 text-center"
          >
            <p className="text-lg leading-tight font-semibold tabular-nums">{stat.value}</p>
            <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              {stat.label}
            </p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-3.5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-foreground">
            <IconChartBar aria-hidden stroke={1.8} className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold tracking-tight">Listening stats</h2>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {stats.plays} {stats.plays === 1 ? "play" : "plays"} · {stats.minutes} min ·{" "}
              {stats.todayPlays} today
            </p>
          </div>
          {stats.plays > 0 ? (
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="shrink-0 rounded-lg px-2 py-1 text-[10px] font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Reset
            </button>
          ) : null}
        </div>

        {stats.plays === 0 ? (
          <p className="rounded-xl border border-dashed border-border/60 px-3 py-5 text-center text-[11px] leading-relaxed text-muted-foreground">
            Play something and this fills in: listening time, the artists and tracks you return to,
            and your last seven days.
          </p>
        ) : (
          <>
            <div className="flex h-20 items-end gap-1.5">
              {stats.days.map((day) => {
                const peak = Math.max(1, ...stats.days.map((entry) => entry.plays));
                const height = Math.max(6, Math.round((day.plays / peak) * 100));

                return (
                  <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span
                      aria-hidden
                      className={`w-full rounded-t-md transition-[height] duration-500 ${
                        day.plays > 0 ? "bg-primary/75" : "bg-secondary"
                      }`}
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-[9px] font-medium text-muted-foreground">
                      {day.label}
                    </span>
                    <span className="sr-only">
                      {day.plays} {day.plays === 1 ? "play" : "plays"} on {day.date}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Top artists
                </p>
                <ul className="flex flex-col gap-1">
                  {stats.artists.map((artist, index) => (
                    <li
                      key={artist.name}
                      className="flex items-center gap-2 rounded-lg bg-background/40 px-2 py-1.5"
                    >
                      <span className="w-3 shrink-0 text-[10px] font-bold text-muted-foreground tabular-nums">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                        {artist.name}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        {artist.plays}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-1.5">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Top tracks
                </p>
                <ul className="flex flex-col gap-1">
                  {stats.tracks.map((entry, index) => (
                    <li
                      key={entry.id}
                      className="flex items-center gap-2 rounded-lg bg-background/40 px-2 py-1.5"
                    >
                      <span className="w-3 shrink-0 text-[10px] font-bold text-muted-foreground tabular-nums">
                        {index + 1}
                      </span>
                      <span className="size-5 shrink-0 overflow-hidden rounded bg-secondary">
                        {entry.artworkUrl ? (
                          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                          <img
                            src={entry.artworkUrl}
                            alt=""
                            loading="lazy"
                            className="size-full object-cover"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                        {entry.name}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        {entry.plays}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}

        <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-background/40 p-2">
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary">
            {player.track?.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img src={player.track.artworkUrl} alt="" className="size-full object-cover" />
            ) : (
              <IconMusic aria-hidden stroke={1.6} className="size-4 text-muted-foreground" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold">
              {player.track ? player.track.title : "Nothing playing"}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">
              {player.track ? player.track.artist : "Start a track and it shows here"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void togglePlayback()}
            disabled={!player.track}
            aria-label={player.playingId ? "Pause" : "Play"}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform active:scale-90 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {player.playingId ? (
              <IconPlayerPause aria-hidden stroke={2} className="size-4" />
            ) : (
              <IconPlayerPlay aria-hidden stroke={2} className="size-4" />
            )}
          </button>
        </div>

        {player.track ? (
          <div className="flex items-center gap-2">
            <span className="text-[9px] text-muted-foreground tabular-nums">
              {formatDuration(position)}
            </span>
            <ProgressSlider
              position={position}
              duration={duration > 0 ? duration : player.track.durationSeconds}
              onSeek={seekTo}
              variant="bar"
              className="min-w-0 flex-1"
            />
            <span className="text-[9px] text-muted-foreground tabular-nums">
              {formatDuration(duration > 0 ? duration : player.track.durationSeconds)}
            </span>
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Account settings
        </h2>

        <ul className="flex flex-col gap-2">
          {sections.map((item) => {
            const expanded = open === item.id;

            return (
              <li
                key={item.id}
                className="overflow-hidden rounded-xl border border-border/60 bg-card/60"
              >
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : item.id)}
                  aria-expanded={expanded}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left outline-none transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-foreground">
                    <item.icon aria-hidden stroke={1.6} className="size-[18px]" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{item.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {item.hint}
                    </span>
                  </span>

                  <IconChevronDown
                    aria-hidden
                    stroke={1.9}
                    className={`size-4 shrink-0 text-muted-foreground transition-transform duration-300 ${
                      expanded ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {expanded ? (
                  <div className="border-t border-border/50 bg-background/30 px-3 py-3 text-[12px] leading-relaxed text-muted-foreground motion-safe:animate-in motion-safe:fade-in">
                    {item.id === "security" ? (
                      <div className="space-y-2">
                        <p>
                          This account runs as a guest: no email, password or two-factor is stored
                          yet. Sign-in is wired for Clerk, but {APP_NAME} only starts it once the
                          Clerk secret key is set on the server.
                        </p>
                        <button
                          type="button"
                          disabled
                          className="rounded-lg border border-border/60 px-2.5 py-1 text-[11px] font-medium opacity-50"
                        >
                          Sign in (not configured)
                        </button>
                      </div>
                    ) : null}

                    {item.id === "subscription" ? (
                      <ul className="space-y-1.5">
                        <li className="flex items-center gap-1.5">
                          <IconCheck aria-hidden stroke={2.4} className="size-3.5 text-primary" />
                          Free plan, with every feature of {APP_NAME} unlocked.
                        </li>
                        <li className="flex items-center gap-1.5">
                          <IconCheck aria-hidden stroke={2.4} className="size-3.5 text-primary" />
                          No card on file, no trial countdown.
                        </li>
                        <li className="flex items-center gap-1.5">
                          <IconCheck aria-hidden stroke={2.4} className="size-3.5 text-primary" />
                          Audio comes straight from the open catalogue.
                        </li>
                      </ul>
                    ) : null}

                    {item.id === "playback" ? (
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/50 p-2">
                          <button
                            type="button"
                            onClick={() => void togglePlayback()}
                            disabled={!player.track}
                            aria-label={player.playingId ? "Pause" : "Play"}
                            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform active:scale-90 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
                          >
                            {player.playingId ? (
                              <IconPlayerPause aria-hidden stroke={2} className="size-3.5" />
                            ) : (
                              <IconPlayerPlay aria-hidden stroke={2} className="size-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={nextTrack}
                            disabled={!player.track}
                            aria-label="Next track"
                            className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
                          >
                            <IconPlayerSkipForward aria-hidden stroke={1.9} className="size-4" />
                          </button>

                          <span className="min-w-0 flex-1 truncate text-[12px] text-foreground">
                            {player.track
                              ? `${player.track.title} · ${player.track.artist}`
                              : "Nothing playing"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={toggleShuffle}
                            aria-pressed={player.shuffle}
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                              player.shuffle
                                ? "bg-primary/15 text-primary"
                                : "text-muted-foreground hover:bg-secondary"
                            }`}
                          >
                            <IconArrowsShuffle aria-hidden stroke={1.9} className="size-3.5" />
                            Shuffle
                          </button>

                          <button
                            type="button"
                            onClick={cycleRepeat}
                            aria-pressed={player.repeat !== "off"}
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                              player.repeat !== "off"
                                ? "bg-primary/15 text-primary"
                                : "text-muted-foreground hover:bg-secondary"
                            }`}
                          >
                            <IconRepeat aria-hidden stroke={1.9} className="size-3.5" />
                            {player.repeat === "one"
                              ? "Track"
                              : player.repeat === "all"
                                ? "Queue"
                                : "Repeat"}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <IconVolume
                            aria-hidden
                            stroke={1.9}
                            className="size-4 shrink-0 text-muted-foreground"
                          />
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={Math.round(player.volume * 100)}
                            onChange={(event) => setVolume(Number(event.target.value) / 100)}
                            aria-label="Volume"
                            className="seek-range seek-range-volume min-w-0 flex-1"
                          />
                          <span className="w-8 shrink-0 text-right text-[10px] text-muted-foreground tabular-nums">
                            {Math.round(player.volume * 100)}%
                          </span>
                        </div>

                        <p>
                          These controls drive the same player as the bar. Autoplay, audio quality
                          and normalisation live in Settings → Playback.
                        </p>
                      </div>
                    ) : null}

                    {item.id === "devices" ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/50 px-2.5 py-2">
                          <IconDevices
                            aria-hidden
                            stroke={1.8}
                            className="size-4 shrink-0 text-foreground"
                          />
                          <span className="flex-1 text-foreground">{device}</span>
                          <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            This device
                          </span>
                        </div>
                        <p>
                          Saved songs and playlists are stored in this browser. Friends, messages
                          and blends are shared through this app&apos;s server, so they follow you
                          between browsers.
                        </p>
                      </div>
                    ) : null}

                    {item.id === "data" ? (
                      <div className="space-y-2.5">
                        <p>
                          {liked.length} saved tracks, {playlists.length} playlists (
                          {tracksInPlaylists} tracks) and {usage.keys} settings keys use{" "}
                          {formatBytes(usage.bytes)} here.
                        </p>
                        <button
                          type="button"
                          onClick={downloadBackup}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-[11px] font-medium text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
                        >
                          <IconDownload aria-hidden stroke={1.9} className="size-3.5" />
                          Export a backup
                        </button>
                        <p className="text-[11px]">
                          The backup holds preferences, saved searches and the theme. Playlists stay
                          in this device&apos;s library.
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        <IconUserCircle aria-hidden stroke={1.7} className="-mt-0.5 mr-1 inline size-3.5" />
        Profile details are local until sign-in works, so a friend sees the name you set here.
        Security, devices and subscription then read from the account instead of this browser.
      </p>

      <ConfirmDialog
        open={resetOpen}
        title="Reset listening stats?"
        description={`This clears ${stats.plays} recorded ${stats.plays === 1 ? "play" : "plays"}, your top artists and the seven-day chart on this device. It cannot be undone.`}
        confirmLabel="Reset stats"
        cancelLabel="Keep stats"
        onConfirm={() => {
          stats.clear();
          setResetOpen(false);
        }}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
