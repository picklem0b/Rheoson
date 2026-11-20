import { isActivePath, primaryNav } from "./navItems";

const settingsSections: Record<string, string> = {
  appearance: "Appearance",
  playback: "Playback",
  discovery: "Discovery",
  notifications: "Notifications",
  privacy: "Privacy",
  storage: "Storage",
  shortcuts: "Shortcuts",
  connections: "Connections",
  advanced: "Advanced",
  about: "About",
};

/**
 * The compact header shows the current screen by name once the full bar slides
 * away, so every route needs one readable title.
 */
export function pageTitle(pathname: string): string {
  const tab = primaryNav.find((item) => isActivePath(pathname, item.href));

  if (tab) {
    return tab.label;
  }

  if (pathname.startsWith("/settings")) {
    const section = pathname.split("/")[2];

    return (section && settingsSections[section]) || "Settings";
  }

  if (pathname.startsWith("/search")) {
    return "Search";
  }

  if (pathname.startsWith("/chat")) {
    return "Chat";
  }

  return "Rheoson";
}
