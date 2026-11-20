import { SettingsHeader } from "@/components/settings/SettingsHeader";
import { shortcutGroups } from "@/lib/shortcuts";

export const metadata = { title: "Shortcuts" };

export default function ShortcutsPage() {
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Shortcuts"
        description="Every key binding listed here is live right now. Playback shortcuts arrive with the player."
      />

      {shortcutGroups.map((group) => (
        <section key={group.label} className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {group.label}
          </h2>

          <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card/60">
            {group.rows.map((row) => (
              <li
                key={`${group.label}-${row.action}`}
                className="flex items-center justify-between gap-4 px-3 py-2.5"
              >
                <span className="text-sm">{row.action}</span>
                <span className="flex shrink-0 items-center gap-1">
                  {row.keys.map((key) => (
                    <kbd
                      key={key}
                      className="rounded-md border border-border/70 bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground"
                    >
                      {key}
                    </kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        Shortcuts are ignored while you are typing in a field, so they never steal a keystroke from
        the search box. On macOS, use ⌘ where Ctrl is shown.
      </p>
    </div>
  );
}
