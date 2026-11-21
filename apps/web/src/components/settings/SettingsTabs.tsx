"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { appSettings } from "@/lib/appSettings";

const entries = [
  { href: "/settings", label: "Overview" },
  ...appSettings.map((item) => ({ href: item.href ?? "/settings", label: item.title })),
];

/**
 * The settings index as a tab rail: a vertical contents column on a desktop,
 * a scrolling chip strip on a phone. Every section is one tap from every other.
 */
export function SettingsTabs() {
  const pathname = usePathname();

  return (
    <>
      <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
        {entries.map((entry) => {
          const active = pathname === entry.href;

          return (
            <Link
              key={entry.href}
              href={entry.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-[2px] border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/25 text-muted-foreground hover:border-foreground/55 hover:text-foreground"
              }`}
            >
              {entry.label}
            </Link>
          );
        })}
      </div>

      <aside aria-label="Settings sections" className="hidden lg:block lg:sticky lg:top-[5.5rem]">
        <p className="border-b border-foreground/55 pb-1.5 eyebrow">Contents</p>

        <ul className="flex flex-col">
          {entries.map((entry, index) => {
            const active = pathname === entry.href;

            return (
              <li key={entry.href} className="border-b border-foreground/20">
                <Link
                  href={entry.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-baseline gap-2 py-2 pr-1 pl-2 text-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                    active
                      ? "bg-foreground/[0.05] font-medium text-foreground"
                      : "text-muted-foreground hover:bg-foreground/[0.03] hover:text-foreground"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-y-0 left-0 w-[2px] bg-primary transition-opacity ${
                      active ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <span className="w-4 shrink-0 font-mono text-[9px] tabular-nums text-muted-foreground">
                    {String(index).padStart(2, "0")}
                  </span>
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
    </>
  );
}
