"use client";

import { APP_NAME } from "@music/shared";
import { IconDevices, IconLock, IconUserCircle, IconWand } from "@tabler/icons-react";

import { SettingRow } from "@/components/settings/SettingRow";

const accountSettings = [
  {
    id: "details",
    title: "Profile details",
    hint: "Photo, display name and handle — the details other listeners see on playlists you share.",
    icon: IconUserCircle,
  },
  {
    id: "security",
    title: "Security",
    hint: "Email, password and two-factor. Clerk owns these the moment its secret key is set.",
    icon: IconLock,
  },
  {
    id: "subscription",
    title: "Subscription",
    hint: "Always the free plan: no trial timer, no card on file and nothing premium to upsell.",
    icon: IconWand,
  },
  {
    id: "devices",
    title: "Devices",
    hint: "Every device holding a session, with a one-tap revoke when something looks unfamiliar.",
    icon: IconDevices,
  },
];

export function ProfileView() {
  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Your account lives here. App settings — themes, playback, storage — are in Settings.
        </p>
      </header>

      <section className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-3">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground">
          <IconUserCircle aria-hidden stroke={1.4} className="size-7" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">Not signed in</p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Clerk still needs its secret key, so {APP_NAME} runs as a guest with no account data.
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
          Guest
        </span>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Account settings
        </h2>

        <ul className="flex flex-col gap-2">
          {accountSettings.map((item) => (
            <SettingRow key={item.id} icon={item.icon} title={item.title} hint={item.hint} />
          ))}
        </ul>
      </section>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        These rows unlock as soon as sign-in works — they are account data, not device settings, so
        they cannot be stored locally.
      </p>
    </div>
  );
}
