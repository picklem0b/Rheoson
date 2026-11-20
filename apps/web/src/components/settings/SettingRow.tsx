"use client";

import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";

import { InfoHint } from "@/components/settings/InfoHint";
import type { TablerIcon } from "@/lib/icons";

type SettingRowProps = {
  icon: TablerIcon;
  title: string;
  /** Only for rows whose purpose is not obvious from the title. */
  hint?: string;
  value?: string;
  href?: string;
};

export function SettingRow({ icon: Icon, title, hint, value, href }: SettingRowProps) {
  return (
    <li className="group relative flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5 transition-colors hover:border-border hover:bg-card">
      {href ? (
        <Link
          href={href}
          className="absolute inset-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span className="sr-only">{title}</span>
        </Link>
      ) : null}

      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-foreground">
        <Icon aria-hidden stroke={1.6} className="size-[18px]" />
      </span>

      <span className={`truncate text-sm font-medium ${href ? "" : "text-muted-foreground"}`}>
        {title}
      </span>

      <span className="ml-auto flex items-center gap-1.5">
        {value ? (
          <span className="hidden truncate rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground sm:inline">
            {value}
          </span>
        ) : null}
        {href ? null : (
          <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
            Soon
          </span>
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
