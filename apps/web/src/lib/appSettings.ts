import {
  IconAdjustments,
  IconBell,
  IconBrush,
  IconCompass,
  IconDatabase,
  IconInfoCircle,
  IconKeyboard,
  IconPlug,
  IconShield,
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

/**
 * App settings only: every row here works on this device without an account.
 * Account settings (profile, security, subscription, devices) live in /profile.
 */
export const appSettings: SettingsItem[] = [
  {
    id: "appearance",
    title: "Appearance",
    hint: "Theme, accent colour, glass, motion, navigation style and position, font and text size.",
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
    id: "discovery",
    title: "Discovery",
    hint: "How the Discover reels behave: preview length, auto-advance and the blurred backdrop.",
    icon: IconCompass,
    href: "/settings/discovery",
  },
  {
    id: "notifications",
    title: "Notifications",
    hint: "The on-device chime and its volume, plus what you want to hear about.",
    icon: IconBell,
    href: "/settings/notifications",
  },
  {
    id: "privacy",
    title: "Privacy",
    hint: "Search history, backup and restore, and the legal documents.",
    icon: IconShield,
    href: "/settings/privacy",
  },
  {
    id: "shortcuts",
    title: "Shortcuts",
    hint: "Every keyboard shortcut the app actually listens for.",
    icon: IconKeyboard,
    href: "/settings/shortcuts",
  },
  {
    id: "connections",
    title: "Connections",
    hint: "Which catalogue and artwork sources are active, and which stay switched off.",
    icon: IconPlug,
    href: "/settings/connections",
  },
  {
    id: "storage",
    title: "Storage",
    hint: "What this browser stores, with a clear or reset button for each store.",
    icon: IconDatabase,
    href: "/settings/storage",
  },
  {
    id: "advanced",
    title: "Advanced",
    hint: "Read-only diagnostics: active catalogue, stream routing and where audio is cached.",
    icon: IconAdjustments,
    href: "/settings/advanced",
  },
  {
    id: "about",
    title: "About",
    hint: "Version, credits and the open catalogue Rheoson plays from.",
    icon: IconInfoCircle,
    href: "/settings/about",
  },
];
