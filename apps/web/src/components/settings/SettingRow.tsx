"use client";

import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";

import { InfoHint } from "@/components/settings/InfoHint";
import type { TablerIcon } from "@/lib/icons";

type SettingRowProps = {
  icon: TablerIcon;
  title: string;
  /** What the section actually controls, in one line. */
  summary?: string;
  /** Only for rows whose purpose is not obvious from the title. */
  hint?: string;
  value?: string;
  href?: string;
};

export function SettingRow({ icon: Icon, title, summary, hint, value, href }: SettingRowProps) {
  return (
    <li className="group relative flex items-center gap-3 border-b border-border/70 px-1 py-3 transition-colors hover:bg-foreground/[0.04]">
      {href ? (
        <Link
          href={href}
          className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="sr-only">{title}</span>
        </Link>
      ) : null}

      <span className="grid size-8 shrink-0 place-items-center rounded-[2px] border border-foreground/20 text-foreground">
        <Icon aria-hidden stroke={1.6} className="size-4" />
      </span>

      <span className="min-w-0 flex-1">
        <span
          className={`block truncate font-display text-[17px] leading-none tracking-[-0.01em] ${
            href ? "" : "text-muted-foreground"
          }`}
        >
          {title}
        </span>
        {summary ? (
          <span className="mt-1 block truncate text-[11px] leading-none text-muted-foreground">
            {summary}
          </span>
        ) : null}
      </span>

      <span className="flex shrink-0 items-center gap-1.5">
        {value ? (
          <span className="eyebrow hidden max-w-[15rem] truncate sm:inline">{value}</span>
        ) : null}
        {href ? null : (
          <span className="eyebrow border border-foreground/20 px-1.5 py-0.5">Soon</span>
        )}
        {hint ? <InfoHint title={title} hint={hint} /> : null}
        {href ? (
          <IconChevronRight
            aria-hidden
            stroke={1.8}
            className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
          />
        ) : null}
      </span>
    </li>
  );
}
