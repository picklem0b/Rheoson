import { isActivePath, primaryNav } from "./navItems";

const settingsSections: Record<string, string> = {
  appearance: "Appearance",
  playback: "Playback",
  discovery: "Discovery",
  sounds: "Sounds",
  activity: "Activity",
  privacy: "Privacy & security",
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
  /* Screens that hang off a tab get their own name instead of the tab's. */
  if (pathname.startsWith("/nowplaying")) {
    return "Now playing";
  }

  if (pathname.startsWith("/artist")) {
    return "Artist";
  }

  if (pathname === "/library/saved") {
    return "Saved songs";
  }

  if (pathname.startsWith("/library/")) {
    return "Playlist";
  }

  if (pathname.startsWith("/album")) {
    return "Album";
  }

  if (pathname.startsWith("/playlist")) {
    return "Playlist";
  }

  if (pathname === "/privacy") {
    return "Privacy";
  }

  if (pathname === "/terms") {
    return "Terms";
  }

  if (pathname === "/licence") {
    return "Licence";
  }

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
