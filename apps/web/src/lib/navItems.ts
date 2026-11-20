import {
  IconCompass,
  IconHome,
  IconMessageCircle,
  IconPlaylist,
  IconUserCircle,
} from "@tabler/icons-react";

import type { TablerIcon } from "./icons";

export type NavItem = {
  href: string;
  label: string;
  icon: TablerIcon;
};

export const primaryNav: NavItem[] = [
  { href: "/", label: "Home", icon: IconHome },
  { href: "/discover", label: "Discover", icon: IconCompass },
  { href: "/library", label: "Library", icon: IconPlaylist },
  { href: "/chat", label: "Chat", icon: IconMessageCircle },
  { href: "/profile", label: "Profile", icon: IconUserCircle },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
