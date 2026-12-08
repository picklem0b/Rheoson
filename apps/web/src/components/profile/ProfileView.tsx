"use client";

import {
  IconActivity,
  IconArchive,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconCloudCheck,
  IconDeviceLaptop,
  IconDevices,
  IconDownload,
  IconLock,
  IconUserCircle,
} from "@tabler/icons-react";
import { type FormEvent, useEffect, useState } from "react";

import { AccountSection } from "@/components/auth/AccountSection";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAuthState } from "@/hooks/useAuthState";
import { useFollows } from "@/hooks/useFollows";
import { useFriends } from "@/hooks/useFriends";
import { useListeningStats } from "@/hooks/useListeningStats";
import { usePreferences } from "@/hooks/usePreferences";
import { useLibrary } from "@/hooks/usePreviewPlayer";
import { useProfile } from "@/hooks/useProfile";
import { downloadBackup, readLocalUsage } from "@/lib/backup";
import type { TablerIcon } from "@/lib/icons";
import { readListeningStreak } from "@/lib/listeningDays";
import { activityAudiences } from "@/lib/preferences";
import {
  type ProfileAccent,
  profileAccentGradient,
  profileAccents,
  profileInitials,
  updateProfile,
} from "@/lib/profile";
import { ActivitySettings } from "./ActivitySettings";
import { PrivacySettings } from "./PrivacySettings";

type Section = "security" | "activity" | "devices" | "data";

const sections: {
  id: Section;
  title: string;
  hint: string;
  icon: TablerIcon;
}[] = [
  {
    id: "security",
    title: "Privacy & security",
    hint: "Sign-in, session and what is shared",
    icon: IconLock,
  },
  {
    id: "activity",
    title: "Activity",
    hint: "Who sees what you play, and what this device remembers",
    icon: IconActivity,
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
  const { signedIn } = useAuthState();
  const { liked, playlists } = useLibrary();
  const { count: followingCount } = useFollows();
  const social = useFriends();
  const stats = useListeningStats();
  const { preferences } = usePreferences();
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
  const audience = activityAudiences.find((entry) => entry.id === preferences.activityVisibility);

  /* One line per section, so the folded list still says what is on. */
  const summaries: Record<Section, string> = {
    security: signedIn ? "Signed in" : "Guest",
    activity: preferences.pauseActivity ? "Paused" : (audience?.label ?? "Friends"),
    devices: "1 device",
    data: formatBytes(usage.bytes),
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-2 border-b-2 border-foreground/70 pb-4">
        <p className="eyebrow">The listener</p>
        <h1 className="font-display text-[34px] leading-none tracking-[-0.02em]">Profile</h1>
        <p className="max-w-prose text-[12px] leading-relaxed text-muted-foreground">
          Your account and the details saved with it. App settings — themes, playback, storage — are
          in Settings.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border/60 pane">
        <div className="flex items-center gap-3.5 p-3.5">
          <span
            className={`grid size-16 shrink-0 place-items-center rounded-[2px] bg-gradient-to-br ${profileAccentGradient(
              profile.accent,
            )} font-display text-2xl text-white ring-1 ring-foreground/25`}
          >
            {initial}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[22px] leading-tight tracking-[-0.01em]">
              {profile.displayName}
            </p>
            <p className="eyebrow mt-1 truncate">@{profile.handle}</p>
            <span className="eyebrow mt-1.5 inline-flex items-center gap-1 border border-foreground/25 px-1.5 py-0.5">
              {signedIn ? "Signed in" : "Guest account"}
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

        <div className="border-t border-border/60 px-3.5 py-3">
          <AccountSection />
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
                name="displayName"
                autoComplete="off"
                maxLength={40}
                className="rounded-[2px] border border-border/60 pane px-2.5 py-1.5 text-base outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Handle
              </span>
              <div className="flex items-center gap-1 rounded-lg border border-border/60 pane px-2.5 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25">
                <span className="text-sm text-muted-foreground">@</span>
                <input
                  value={handle}
                  onChange={(event) => setHandle(event.target.value.replace(/^@+/, ""))}
                  name="handle"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={24}
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none"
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
          ...(preferences.showStreak ? [{ label: "Streak", value: streak }] : []),
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border/60 pane px-3 py-2.5 text-center"
          >
            <p className="text-lg leading-tight font-semibold tabular-nums">{stat.value}</p>
            <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              {stat.label}
            </p>
          </div>
        ))}
      </section>

      {preferences.showListeningStats ? (
        <section className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 pane p-3.5">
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
              Play something and this fills in: listening time, the artists and tracks you return
              to, and your last seven days.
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

              {preferences.showTopArtists ? (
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
              ) : null}
            </>
          )}
        </section>
      ) : null}

      <section className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[21px] leading-none">Account settings</h2>
          <span className="eyebrow">
            {sections.length} sections · {signedIn ? "account" : "guest"}
          </span>
        </div>

        <ul className="flex flex-col gap-2">
          {sections.map((item) => {
            const expanded = open === item.id;

            return (
              <li
                key={item.id}
                className="overflow-hidden rounded-2xl border border-border/60 pane"
              >
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : item.id)}
                  aria-expanded={expanded}
                  className="flex w-full items-center gap-3 px-3.5 py-3 text-left outline-none transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-foreground">
                    <item.icon aria-hidden stroke={1.7} className="size-4" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold tracking-tight">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {item.hint}
                    </span>
                  </span>

                  <span className="inline-flex shrink-0 items-center rounded-md bg-secondary px-2 py-1 text-[10px] font-medium text-muted-foreground">
                    {summaries[item.id]}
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
                  <div className="border-t border-border/60 bg-background/30 px-3.5 py-3.5 text-[12px] leading-relaxed text-muted-foreground motion-safe:animate-in motion-safe:fade-in">
                    {item.id === "security" ? <PrivacySettings /> : null}

                    {item.id === "activity" ? <ActivitySettings /> : null}

                    {item.id === "devices" ? (
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-secondary/40 px-3 py-2.5">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-background text-foreground">
                            <IconDeviceLaptop aria-hidden stroke={1.7} className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-foreground">
                              {device}
                            </span>
                            <span className="block text-[11px]">This browser, right now</span>
                          </span>
                          <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            Active
                          </span>
                        </div>

                        <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-secondary/40 px-3 py-2.5">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-background text-foreground">
                            <IconCloudCheck aria-hidden stroke={1.7} className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-medium text-foreground">
                              Account sync
                            </span>
                            <span className="block text-[11px]">
                              Saved songs, playlists, follows and settings
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              signedIn
                                ? "bg-primary/15 text-primary"
                                : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            {signedIn ? "On" : "Guest"}
                          </span>
                        </div>

                        <p className="px-1 text-[11px] leading-relaxed">
                          Recently played, listening stats and the queue stay on this device.{" "}
                          {signedIn
                            ? "Signing in somewhere else brings the rest with you."
                            : "Sign in above to carry saved songs, playlists and follows between devices."}
                        </p>
                      </div>
                    ) : null}

                    {item.id === "data" ? (
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { label: "Saved", value: liked.length },
                            { label: "Playlists", value: playlists.length },
                            { label: "In lists", value: tracksInPlaylists },
                          ].map((stat) => (
                            <div
                              key={stat.label}
                              className="rounded-xl border border-border/60 bg-secondary/40 px-2 py-2 text-center"
                            >
                              <p className="text-[15px] leading-tight font-semibold text-foreground tabular-nums">
                                {stat.value}
                              </p>
                              <p className="mt-0.5 text-[9px] font-medium tracking-wide text-muted-foreground uppercase">
                                {stat.label}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[11px] font-medium text-foreground">
                              Local storage
                            </span>
                            <span className="text-[10px] text-muted-foreground tabular-nums">
                              {formatBytes(usage.bytes)} · {usage.keys}{" "}
                              {usage.keys === 1 ? "key" : "keys"}
                            </span>
                          </div>
                          <span
                            aria-hidden
                            className="h-1.5 overflow-hidden rounded-full bg-secondary"
                          >
                            <span
                              className="block h-full rounded-full bg-primary/70 transition-[width] duration-500"
                              style={{
                                width: `${Math.max(2, Math.min(100, (usage.bytes / (5 * 1024 * 1024)) * 100))}%`,
                              }}
                            />
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            Of the roughly 5 MB a browser gives this app.
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={downloadBackup}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-[11px] font-medium text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
                          >
                            <IconDownload aria-hidden stroke={1.9} className="size-3.5" />
                            Export a backup
                          </button>
                          <span className="text-[11px] leading-relaxed">
                            Preferences, saved searches and the theme. Playlists stay in this
                            device&apos;s library.
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="border-t border-foreground/25 pt-3 text-[11px] leading-relaxed text-muted-foreground">
        <IconUserCircle aria-hidden stroke={1.7} className="-mt-0.5 mr-1 inline size-3.5" />
        Profile details are local until sign-in works, so a friend sees the name you set here.
        Privacy &amp; security and devices then read from the account instead of this browser.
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
