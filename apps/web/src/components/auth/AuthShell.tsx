import { APP_NAME, APP_TAGLINE } from "@music/shared";
import Link from "next/link";

const benefits = [
  {
    index: "01",
    title: "Your saves everywhere",
    body: "Liked songs, playlists, follows and settings follow the account instead of the browser.",
  },
  {
    index: "02",
    title: "One code, no password",
    body: "A six-digit email code, or Google, GitHub and Apple if you prefer a single tap.",
  },
  {
    index: "03",
    title: "Still free",
    body: "An account changes where your library lives, never what you can play.",
  },
];

type AuthShellProps = {
  mode: "in" | "up";
  children: React.ReactNode;
};

/** The printed front matter shared by /login and /join. */
export function AuthShell({ mode, children }: AuthShellProps) {
  const signingIn = mode === "in";

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b-2 border-foreground/70">
        <div className="mx-auto flex w-full max-w-5xl items-baseline justify-between gap-3 px-4 py-3">
          <Link
            href="/welcome"
            className="font-display text-[26px] leading-none tracking-[-0.015em] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {APP_NAME}
          </Link>
          <Link
            href="/"
            className="eyebrow border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Open the player
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-14 lg:py-14">
        <section className="flex flex-col">
          <p className="eyebrow flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            {signingIn ? "Members' entrance" : "New subscription to the paper"}
          </p>

          <h1 className="mt-3 max-w-xl font-display text-[clamp(2.2rem,7vw,3.4rem)] leading-[0.95] tracking-[-0.02em] text-balance">
            {signingIn
              ? "Welcome back to the listening room."
              : "Put your library on every device."}
          </h1>

          <p className="mt-4 max-w-lg text-[13px] leading-relaxed text-muted-foreground">
            {signingIn
              ? "Sign in to pick up the queue where you left it. Or stay a guest — the catalogue is open either way."
              : `An account carries your library between devices. ${APP_TAGLINE}`}
          </p>

          <ol className="mt-7 flex flex-col border-t border-foreground/25">
            {benefits.map((benefit) => (
              <li
                key={benefit.index}
                className="flex items-start gap-3 border-b border-foreground/25 py-3"
              >
                <span className="w-5 shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                  {benefit.index}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[17px] leading-none">{benefit.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {benefit.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            {signingIn ? "New here?" : "Already have an account?"}{" "}
            <Link
              href={signingIn ? "/join" : "/login"}
              className="border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {signingIn ? "Create an account" : "Sign in instead"}
            </Link>
          </p>
        </section>

        <section className="flex flex-col gap-3 border border-foreground/30 bg-card p-4 lg:sticky lg:top-6">
          <div className="flex items-baseline justify-between gap-3 border-b border-foreground/30 pb-2">
            <p className="eyebrow">{signingIn ? "Sign in" : "Create account"}</p>
            <span className="eyebrow font-mono text-muted-foreground">
              RHS-{signingIn ? "01" : "02"}
            </span>
          </div>

          {children}

          <p className="border-t border-foreground/20 pt-2 text-[10px] leading-relaxed text-muted-foreground">
            Guest listening stays exactly as it is. Nothing is deleted when you sign in.
          </p>
        </section>
      </main>

      <footer className="border-t border-foreground/25">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
          <p className="eyebrow text-[8px]">Printed in your browser</p>
          <Link
            href="/"
            className="eyebrow ml-auto text-[8px] underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Home
          </Link>
          <Link
            href="/search"
            className="eyebrow text-[8px] underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Search
          </Link>
          <Link
            href="/welcome"
            className="eyebrow text-[8px] underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Front page
          </Link>
        </div>
      </footer>
    </div>
  );
}
