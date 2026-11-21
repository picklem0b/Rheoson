import { APP_DESCRIPTION, APP_NAME, APP_VERSION } from "@music/shared";
import { IconArrowUpRight } from "@tabler/icons-react";
import Link from "next/link";

export const metadata = { title: "About" };

const colophon = [
  { label: "Version", value: `v${APP_VERSION}` },
  { label: "Catalogue", value: "Audius · open API" },
  { label: "Framework", value: "Next.js 16 · React 19" },
  { label: "Type", value: "Instrument Serif · Instrument Sans · Outfit" },
  { label: "Hosting", value: "Vercel · free tier" },
  { label: "Accounts", value: "Optional — guest by default" },
  { label: "Price", value: "Free · no ads · no paywall" },
];

const canDo = [
  "Stream the whole Audius catalogue from Home, Search and Discover.",
  "Build a queue, reorder it, and keep it across reloads.",
  "Read lyrics, save songs, and make playlists on this device.",
  "Set a sleep timer, change playback speed, and share a link.",
];

const notYet = [
  "Accounts and sync are staged behind keys; guest listening is the default.",
  "Offline downloads are not part of this build.",
  "The catalogue is switched in code, not from a settings screen.",
];

export default function AboutPage() {
  return (
    <div className="settings-page flex flex-col gap-8">
      <header className="border-b-2 border-foreground/70 pb-4">
        <p className="eyebrow">Colophon</p>
        <h1 className="mt-2 font-display text-[34px] leading-none tracking-[-0.02em]">
          About {APP_NAME}
        </h1>
        <p className="mt-3 max-w-prose text-[12px] leading-relaxed text-muted-foreground">
          {APP_DESCRIPTION}
        </p>
      </header>

      <section
        aria-label="The essentials"
        className="grid grid-cols-3 border-y border-foreground/30"
      >
        <div className="border-r border-foreground/25 py-2.5 pr-3">
          <p className="eyebrow text-[8px]">Cost</p>
          <p className="mt-1 font-display text-[17px] leading-none">Free</p>
        </div>
        <div className="border-r border-foreground/25 px-3 py-2.5">
          <p className="eyebrow text-[8px]">Adverts</p>
          <p className="mt-1 font-display text-[17px] leading-none">None</p>
        </div>
        <div className="py-2.5 pl-3">
          <p className="eyebrow text-[8px]">Account</p>
          <p className="mt-1 font-display text-[17px] leading-none">Optional</p>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between border-b border-foreground/55 pb-1.5">
          <h2 className="font-display text-[19px] leading-none">The setting</h2>
          <span className="eyebrow font-mono">01</span>
        </div>
        <p className="max-w-prose py-1 text-[12px] leading-relaxed text-muted-foreground">
          Rheoson is printed, not streamed: a masthead, folio numbers, ink hairlines and a vermilion
          accent over four paper stocks. The catalogue underneath is real Audius audio, played
          straight from the source — the page is only the sleeve.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between border-b border-foreground/55 pb-1.5">
          <h2 className="font-display text-[19px] leading-none">Colophon</h2>
          <span className="eyebrow font-mono">02</span>
        </div>

        <dl className="flex flex-col">
          {colophon.map((fact) => (
            <div
              key={fact.label}
              className="flex items-baseline justify-between gap-4 border-b border-foreground/20 py-2"
            >
              <dt className="eyebrow shrink-0 text-[8px] text-muted-foreground">{fact.label}</dt>
              <dd className="min-w-0 truncate text-right text-[12px] font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between border-b border-foreground/55 pb-1.5">
          <h2 className="font-display text-[19px] leading-none">What this build does</h2>
          <span className="eyebrow font-mono">03</span>
        </div>

        <ul className="flex flex-col">
          {canDo.map((line, index) => (
            <li key={line} className="flex items-start gap-3 border-b border-foreground/20 py-2">
              <span className="w-4 shrink-0 font-mono text-[9px] text-primary tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-[12px] leading-relaxed">{line}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between border-b border-foreground/55 pb-1.5">
          <h2 className="font-display text-[19px] leading-none">Not here yet</h2>
          <span className="eyebrow font-mono">04</span>
        </div>

        <ul className="flex flex-col">
          {notYet.map((line) => (
            <li
              key={line}
              className="border-b border-foreground/20 py-2 text-[12px] leading-relaxed text-muted-foreground"
            >
              {line}
            </li>
          ))}
        </ul>
      </section>

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-foreground/25 pt-3">
        <p className="eyebrow text-[8px] text-muted-foreground">
          Built for a hackathon · music belongs to its makers
        </p>

        <a
          href="https://audius.co"
          target="_blank"
          rel="noreferrer"
          className="eyebrow ml-auto flex items-center gap-1 text-[8px] text-foreground underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          The catalogue
          <IconArrowUpRight aria-hidden stroke={1.8} className="size-3" />
        </a>

        <Link
          href="/welcome"
          className="eyebrow text-[8px] text-foreground underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          Front page
        </Link>
      </footer>
    </div>
  );
}
