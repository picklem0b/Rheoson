import {
  IconBrush,
  IconCreditCard,
  IconDatabase,
  IconDevices,
  IconInfoCircle,
  IconLock,
  IconUserCircle,
  IconVolume,
} from "@tabler/icons-react";

import type { TablerIcon } from "./icons";

export type SettingsItem = {
  id: string;
  title: string;
  hint: string;
  icon: TablerIcon;
  href?: string;
};

export type SettingsGroup = {
  id: "account" | "app";
  title: string;
  note: string;
  items: SettingsItem[];
};

/**
 * Account settings belong to the signed-in user and follow them everywhere.
 * App settings only ever touch this device's local storage.
 */
export const settingsGroups: SettingsGroup[] = [
  {
    id: "account",
    title: "Account",
    note: "Tied to your sign-in and synced across devices. Unlocks when the Clerk secret key is set.",
    items: [
      {
        id: "profile",
        title: "Profile",
        hint: "Photo, display name and handle — the details other listeners see on playlists you share.",
        icon: IconUserCircle,
      },
      {
        id: "security",
        title: "Security",
        hint: "Email, password, two-factor and connected sign-in methods. Clerk owns these once it is wired.",
        icon: IconLock,
      },
      {
        id: "subscription",
        title: "Subscription",
        hint: "Always the free plan: no trial timer, no card on file and nothing premium to upsell.",
        icon: IconCreditCard,
      },
      {
        id: "devices",
        title: "Devices",
        hint: "Every device holding a session, with a one-tap revoke when something looks unfamiliar.",
        icon: IconDevices,
      },
    ],
  },
  {
    id: "app",
    title: "App",
    note: "Only this browser. Nothing here needs an account.",
    items: [
      {
        id: "appearance",
        title: "Appearance",
        hint: "Four themes and the header's moon/sun button, applied instantly and remembered here.",
        icon: IconBrush,
        href: "/settings/appearance",
      },
      {
        id: "playback",
        title: "Playback",
        hint: "Audio quality, autoplay and volume normalisation for this device.",
        icon: IconVolume,
        href: "/settings/playback",
      },
      {
        id: "storage",
        title: "Storage",
        hint: "Search history and saved preferences, with a clear button for each.",
        icon: IconDatabase,
        href: "/settings/storage",
      },
      {
        id: "about",
        title: "About",
        hint: "Version, credits and the open catalogue Rheoson plays from.",
        icon: IconInfoCircle,
        href: "/settings/about",
      },
    ],
  },
];
