"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { appSettings } from "@/lib/appSettings";

const entries = [
  { href: "/settings", label: "Overview" },
  ...appSettings.map((item) => ({ href: item.href ?? "/settings", label: item.title })),
];

/**
 * The settings contents rail. It is a desktop affordance only: on a phone the
 * header's back button is the way out of a section, and a scrolling strip of
 * chips across the top of every settings screen just stole the first row.
 */
export function SettingsTabs() {
  const pathname = usePathname();

  return (
    <aside aria-label="Settings sections" className="hidden lg:block lg:sticky lg:top-[5.5rem]">
      <p className="eyebrow border-b border-foreground/50 pb-1.5">Contents</p>

      <ul className="flex flex-col">
        {entries.map((entry) => {
          const active = pathname === entry.href;

          return (
            <li key={entry.href} className="border-b border-foreground/15">
              <Link
                href={entry.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-2 rounded-[6px] py-2 pr-1 pl-2.5 text-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  active
                    ? "bg-foreground/[0.06] font-medium text-foreground"
                    : "text-muted-foreground hover:bg-foreground/[0.03] hover:text-foreground"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-primary transition-opacity ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
        Account settings live in Profile, not here.
      </p>
    </aside>
  );
}
