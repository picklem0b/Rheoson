import { APP_NAME, APP_TAGLINE, APP_VERSION } from "@music/shared";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Front page" };

const pages = [
  {
    index: "01",
    title: "Home",
    body: "A daily masthead, the record on the turntable and rows that are actually about listening.",
  },
  {
    index: "02",
    title: "Discover",
    body: "Reels of the open catalogue. Swipe through covers, hear a short preview, keep the ones you like.",
  },
  {
    index: "03",
    title: "Library",
    body: "Liked songs, your own playlists and the artists you follow — in one ruled index.",
  },
  {
    index: "04",
    title: "Chat",
    body: "Listening rooms with friends: what is playing, what is queued, and a shared songbook.",
  },
  {
    index: "05",
    title: "Now playing",
    body: "A sleeve, a transport, the queue, the words and the artist file — the whole record desk.",
  },
];

const facts = [
  {
    label: "Catalogue",
    value: "Audius",
    body: "Every stream comes from the open Audius network. Audio is redirected, never proxied, so nothing is re-hosted.",
  },
  {
    label: "Library",
    value: "On this device",
    body: "Saves, follows, searches and settings live in your browser. An account is optional and only moves them between devices.",
  },
  {
    label: "Price",
    value: "Free",
    body: "No card, no tier, no trial clock. There is nothing to cancel and nothing locked behind a plan.",
  },
];

const stocks = [
  { className: "theme-frost", name: "Paper", note: "Warm newsprint" },
  { className: "theme-midnight", name: "Ink", note: "Warm black" },
  { className: "theme-ember", name: "Ember", note: "Oxblood & gold" },
  { className: "theme-clay", name: "Archive", note: "Faded clay" },
];

export default function WelcomePage() {
  return (
    <div className="min-h-svh">
      <header className="border-b-2 border-foreground/70">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[26px] leading-none tracking-[-0.015em]">
              {APP_NAME}
            </span>
            <span className="eyebrow text-primary">open radio</span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="eyebrow hidden text-[8px] text-muted-foreground sm:inline">
              Free edition · No card
            </span>
            <Link
              href="/"
              className="eyebrow border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Open the player
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4">
        {/* The front page: dateline, headline, deck, then the ways in. */}
        <section className="grid gap-8 border-b border-foreground/30 py-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-14 lg:py-14">
          <div className="flex flex-col">
            <p className="eyebrow flex items-center gap-2">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              Today&apos;s edition · Free · Printed in your browser
            </p>

            <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.6rem,9vw,4.6rem)] leading-[0.9] tracking-[-0.03em] text-balance">
              Every song is a <em className="text-primary">rumour</em> worth following.
            </h1>

            <p className="mt-5 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
              A player set like a small printed radio paper: masthead, hairlines, folio numbers and
              four stocks of ink. Play, search, keep a library, follow artists — without an account,
              an advert or a paywall.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="eyebrow rounded-[2px] bg-primary px-4 py-2.5 text-[9px] text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                Start listening — no account
              </Link>
              <Link
                href="/join"
                className="eyebrow rounded-[2px] border border-foreground/35 px-4 py-2.5 text-[9px] outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                Create an account
              </Link>
              <Link
                href="/login"
                className="eyebrow px-2 py-2.5 text-[9px] text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                Sign in
              </Link>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
              An account is only for carrying your library to another device. Guest listening is the
              whole app, not a demo.
            </p>
          </div>

          {/* The issue's contents, in the shape the dock uses. */}
          <aside className="border border-foreground/30 bg-card p-3">
            <div className="flex items-baseline justify-between gap-3 border-b border-foreground/30 pb-2">
              <p className="eyebrow">In this issue</p>
              <span className="eyebrow font-mono text-muted-foreground">v{APP_VERSION}</span>
            </div>
            <ol className="flex flex-col">
              {pages.map((page) => (
                <li
                  key={page.index}
                  className="flex items-baseline gap-3 border-b border-foreground/20 py-2 last:border-b-0"
                >
                  <span className="w-4 shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                    {page.index}
                  </span>
                  <span className="font-display text-[16px] leading-none">{page.title}</span>
                  <span className="eyebrow ml-auto shrink-0 text-[8px] text-muted-foreground">
                    included
                  </span>
                </li>
              ))}
            </ol>
          </aside>
        </section>

        <section className="border-b border-foreground/30 py-8 lg:py-10">
          <div className="flex items-baseline justify-between gap-3 border-b border-foreground/55 pb-1.5">
            <h2 className="font-display text-[24px] leading-none">The five pages</h2>
            <span className="eyebrow">One dock</span>
          </div>

          <ol className="grid gap-0 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
            {pages.map((page) => (
              <li
                key={page.index}
                className="flex flex-col gap-1 border-b border-foreground/20 py-3"
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {page.index}
                  </span>
                  <h3 className="font-display text-[19px] leading-none">{page.title}</h3>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{page.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-b border-foreground/30 py-8 lg:py-10">
          <div className="flex items-baseline justify-between gap-3 border-b border-foreground/55 pb-1.5">
            <h2 className="font-display text-[24px] leading-none">What runs it</h2>
            <span className="eyebrow">Small print</span>
          </div>

          <dl className="grid gap-0 sm:grid-cols-3 sm:gap-x-8">
            {facts.map((fact) => (
              <div key={fact.label} className="border-b border-foreground/20 py-3">
                <dt className="eyebrow text-[8px]">{fact.label}</dt>
                <dd className="mt-1">
                  <p className="font-display text-[21px] leading-none">{fact.value}</p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    {fact.body}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-b border-foreground/30 py-8 lg:py-10">
          <div className="flex items-baseline justify-between gap-3 border-b border-foreground/55 pb-1.5">
            <h2 className="font-display text-[24px] leading-none">Four stocks of ink</h2>
            <span className="eyebrow">Appearance</span>
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stocks.map((stock) => (
              <li key={stock.name}>
                <div
                  className={`${stock.className} flex h-24 flex-col justify-end gap-1.5 border border-foreground/30 bg-background p-3`}
                >
                  <span className="h-1.5 w-10 bg-primary" />
                  <span className="h-1.5 w-14 bg-muted-foreground/60" />
                  <span className="h-1.5 w-8 bg-muted-foreground/30" />
                </div>
                <p className="mt-1.5 font-display text-[16px] leading-none">{stock.name}</p>
                <p className="eyebrow mt-1 text-[8px] text-muted-foreground">{stock.note}</p>
              </li>
            ))}
          </ul>

          <p className="mt-4 max-w-prose text-[11px] leading-relaxed text-muted-foreground">
            Each stock is a complete palette, not a light switch. Settings also carries the reading
            font — Instrument, Outfit, system, serif or mono — and one three-step text hierarchy.
          </p>
        </section>

        <section className="flex flex-wrap items-center gap-3 py-8">
          <p className="font-display text-[22px] leading-tight">Ready when you are.</p>
          <Link
            href="/"
            className="eyebrow ml-auto rounded-[2px] bg-primary px-4 py-2.5 text-[9px] text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Open the player
          </Link>
        </section>
      </main>

      <footer className="border-t border-foreground/25">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3">
          <span className="eyebrow text-[8px]">
            {APP_NAME} · {APP_TAGLINE}
          </span>
          <Link
            href="/join"
            className="eyebrow ml-auto text-[8px] underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Create an account
          </Link>
          <Link
            href="/login"
            className="eyebrow text-[8px] underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Sign in
          </Link>
          <Link
            href="/"
            className="eyebrow text-[8px] underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Player
          </Link>
        </div>
      </footer>
    </div>
  );
}
