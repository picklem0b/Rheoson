"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect } from "react";

import { primaryNav } from "@/lib/navItems";
import { themes } from "@/lib/themes";

/** The bindings listed on /settings/shortcuts. */
export function useGlobalShortcuts() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (event.altKey && !modifier && !event.shiftKey) {
        const index = Number.parseInt(key, 10);
        const target = primaryNav[index - 1];

        if (Number.isInteger(index) && target) {
          event.preventDefault();
          router.push(target.href);
        }

        return;
      }

      if (!modifier) {
        return;
      }

      if (key === "k") {
        event.preventDefault();
        router.push("/search");
        return;
      }

      if (key === ",") {
        event.preventDefault();
        router.push("/settings");
        return;
      }

      if (key === "l" && event.shiftKey) {
        event.preventDefault();
        const current = themes.findIndex((item) => item.name === theme);
        const next = themes[(current + 1) % themes.length] ?? themes[0];

        if (next) {
          setTheme(next.name);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router, setTheme, theme]);
}
