import Link from "next/link";

import type { LegalDoc } from "@/lib/legal";

const related: { slug: LegalDoc["slug"]; label: string }[] = [
  { slug: "privacy", label: "Privacy policy" },
  { slug: "terms", label: "Terms of service" },
  { slug: "licence", label: "Open source licence" },
];

/** One legal document, with a contents rail on wide screens and plain sections on a phone. */
export function LegalDocument({ doc }: { doc: LegalDoc }) {
  const others = related.filter((entry) => entry.slug !== doc.slug);

  return (
    <article className="flex flex-col gap-5">
      <header className="rounded-2xl border border-border/60 pane p-4 sm:p-5">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
          {doc.eyebrow}
        </p>
        <h1 className="mt-2 font-display text-[32px] leading-none tracking-[-0.02em] sm:text-[36px]">
          {doc.title}
        </h1>
        <p className="mt-2.5 max-w-prose text-[12.5px] leading-relaxed text-muted-foreground">
          {doc.summary}
        </p>
        <p className="mt-3 text-[11px] text-muted-foreground/80">Updated {doc.updated}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-3 rounded-xl border border-border/60 pane p-3">
            <div>
              <p className="px-1 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                On this page
              </p>
              <ul className="mt-2 flex flex-col">
                {doc.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-lg px-2 py-1.5 text-[12px] leading-snug text-muted-foreground outline-none transition-colors hover:bg-secondary/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-border/60 pt-2">
              <p className="px-1 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Also
              </p>
              <ul className="mt-2 flex flex-col">
                {others.map((entry) => (
                  <li key={entry.slug}>
                    <Link
                      href={`/${entry.slug}`}
                      className="block rounded-lg px-2 py-1.5 text-[12px] font-medium outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      {entry.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          {doc.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 rounded-2xl border border-border/60 pane p-4 sm:p-5"
            >
              <h2 className="text-[16px] leading-snug font-semibold tracking-tight">
                {section.title}
              </h2>

              <div className="mt-2 flex flex-col gap-2.5">
                {section.blocks.map((block, index) => {
                  const key = `${section.id}-${index}`;

                  if (block.kind === "text") {
                    return (
                      <p key={key} className="text-[12.5px] leading-relaxed text-muted-foreground">
                        {block.text}
                      </p>
                    );
                  }

                  if (block.kind === "list") {
                    return (
                      <ul key={key} className="flex flex-col gap-1.5">
                        {block.items.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-muted-foreground"
                          >
                            <span
                              aria-hidden
                              className="mt-1.5 size-1 shrink-0 rounded-full bg-primary"
                            />
                            <span className="min-w-0">{item}</span>
                          </li>
                        ))}
                      </ul>
                    );
                  }

                  return (
                    <dl key={key} className="divide-y divide-border/60">
                      {block.rows.map((row) => (
                        <div
                          key={row.label}
                          className="grid gap-0.5 py-2 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-3"
                        >
                          <dt className="font-mono text-[11px] text-muted-foreground">
                            {row.label}
                          </dt>
                          <dd className="text-[12.5px] leading-relaxed">{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                  );
                })}
              </div>
            </section>
          ))}

          <nav aria-label="Other legal documents" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {others.map((entry) => (
              <Link
                key={entry.slug}
                href={`/${entry.slug}`}
                className="rounded-xl border border-border/60 pane px-3 py-2.5 text-[12.5px] font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {entry.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </article>
  );
}
