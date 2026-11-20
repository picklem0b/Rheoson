import {
  IconAdjustments,
  IconBell,
  IconBrush,
  IconCompass,
  IconInfoCircle,
  IconPlug,
  IconShield,
  IconUser,
  IconVolume,
} from "@tabler/icons-react";

import type { TablerIcon } from "./icons";

export type SettingsSection = {
  id: string;
  title: string;
  hint: string;
  icon: TablerIcon;
  href?: string;
};

export const settingsSections: SettingsSection[] = [
  {
    id: "appearance",
    title: "Appearance",
    hint: "Four themes, no light/dark switch. Every theme restyles the whole app, including the nav glow.",
    icon: IconBrush,
    href: "/settings/appearance",
  },
  {
    id: "playback",
    title: "Playback",
    hint: "Audio quality, crossfade length and what happens when a queue ends.",
    icon: IconVolume,
  },
  {
    id: "discovery",
    title: "Discovery",
    hint: "How Discover picks reels, how long the preview runs and how heavy the mood backdrop is.",
    icon: IconCompass,
  },
  {
    id: "notifications",
    title: "Notifications",
    hint: "Only the pings you opt into: follows, playlist updates and new releases.",
    icon: IconBell,
  },
  {
    id: "account",
    title: "Account",
    hint: "Profile details, sign-in methods and account deletion.",
    icon: IconUser,
  },
  {
    id: "privacy",
    title: "Privacy",
    hint: "Listening history, personalised suggestions and data export.",
    icon: IconShield,
  },
  {
    id: "connections",
    title: "Connections",
    hint: "Link other music accounts so your library can mirror them.",
    icon: IconPlug,
  },
  {
    id: "advanced",
    title: "Advanced",
    hint: "Streaming provider, cache controls and developer options.",
    icon: IconAdjustments,
  },
  {
    id: "about",
    title: "About",
    hint: "Version, credits and the open catalogues Cadence plays from.",
    icon: IconInfoCircle,
    href: "/settings/about",
  },
];
