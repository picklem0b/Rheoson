import {
  IconActivity,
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
  /** Only present when the title alone does not say what the row does. */
  hint?: string;
  icon: TablerIcon;
  href?: string;
};

/**
 * App settings only: every row here works on this device without an account.
 * Account settings (profile, security, subscription, devices) live in /profile.
 *
 * Hints are deliberately rare. "Appearance" or "Playback" already tell a user
 * what they are about, so a `?` there is noise; it is reserved for the rows
 * whose behaviour is not guessable from the name.
 */
export const appSettings: SettingsItem[] = [
  {
    id: "appearance",
    title: "Appearance",
    icon: IconBrush,
    href: "/settings/appearance",
  },
  {
    id: "playback",
    title: "Playback",
    icon: IconVolume,
    href: "/settings/playback",
  },
  {
    id: "discovery",
    title: "Discovery",
    icon: IconCompass,
    href: "/settings/discovery",
  },
  {
    id: "notifications",
    title: "Notifications",
    icon: IconBell,
    href: "/settings/notifications",
  },
  {
    id: "activity",
    title: "Activity",
    hint: "Who sees what you play, and what this device remembers.",
    icon: IconActivity,
    href: "/settings/activity",
  },
  {
    id: "privacy",
    title: "Privacy & security",
    icon: IconShield,
    href: "/settings/privacy",
  },
  {
    id: "storage",
    title: "Storage",
    icon: IconDatabase,
    href: "/settings/storage",
  },
  {
    id: "shortcuts",
    title: "Shortcuts",
    icon: IconKeyboard,
    href: "/settings/shortcuts",
  },
  {
    id: "connections",
    title: "Connections",
    hint: "One catalogue runs at a time: switching it is a code change so a stray tap cannot burn a monthly free-tier budget.",
    icon: IconPlug,
    href: "/settings/connections",
  },
  {
    id: "advanced",
    title: "Advanced",
    hint: "Diagnostics only. Anything that would affect the free-tier limits is set in code, not on a settings screen.",
    icon: IconAdjustments,
    href: "/settings/advanced",
  },
  {
    id: "about",
    title: "About",
    icon: IconInfoCircle,
    href: "/settings/about",
  },
];
