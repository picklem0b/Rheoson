"use client";

import { IconArrowUpRight, IconDownload, IconTrash, IconUpload } from "@tabler/icons-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";

import { OptionGroup } from "@/components/settings/OptionGroup";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { usePreferences } from "@/hooks/usePreferences";
import { backupFileName, downloadBackup, restoreBackup } from "@/lib/backup";
import { resetFriendIdentity } from "@/lib/friends/client";
import { recentSearchLimits } from "@/lib/preferences";
import { clearSearchHistory, readSearchHistory } from "@/lib/searchHistory";

const DOCS = "https://github.com/picklem0b/Rheoson/blob/main/docs";

const links = [
  { label: "Privacy policy", href: `${DOCS}/PRIVACY.md` },
  { label: "Terms of service", href: `${DOCS}/TERMS.md` },
  { label: "Open source licence", href: "https://github.com/picklem0b/Rheoson/blob/main/LICENSE" },
];

/**
 * Privacy and security controls belong to the account: they gate the friend
 * identity, the backup that will sync, and the legal terms behind sign-in. They
 * render inside the Profile tab rather than a device-settings page.
 */
export function PrivacySettings() {
  const { preferences, update } = usePreferences();
  const fileRef = useRef<HTMLInputElement>(null);
  const [historyCount, setHistoryCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [forgetOpen, setForgetOpen] = useState(false);

  useEffect(() => {
    setHistoryCount(readSearchHistory().length);
  }, []);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => setNotice(null), 2600);

    return () => window.clearTimeout(timer);
  }, [notice]);

  async function handleRestore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    try {
      const result = restoreBackup(JSON.parse(await file.text()));
      setNotice(
        `Backup restored: ${result.preferences} settings and ${result.searches} searches. Reloading…`,
      );
      // Preferences are read into each component on mount, so reload once the
      // import is written rather than leaving two sources of truth on screen.
      window.setTimeout(() => window.location.reload(), 900);
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "That file could not be read.");
    }
  }

  return (
    <div className="flex flex-col gap-5 text-foreground">
      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          History
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Save search history"
            note={`Keeps your last ${preferences.recentSearchLimit} searches for one-tap recall. Off stops saving new ones immediately.`}
            checked={preferences.saveSearchHistory}
            onChange={(value) => update("saveSearchHistory", value)}
          />
          <ToggleRow
            title="Save listening history"
            note="Powers recently played, your listening stats and the queue's history. Off stops writing new plays the moment you switch it."
            checked={preferences.saveHistory}
            onChange={(value) => update("saveHistory", value)}
          />
          <ToggleRow
            title="Personalised picks"
            note="Lets Home build its made-for-you row from what you have played. Off shows the catalogue's own chart instead."
            checked={preferences.personalisedPicks}
            onChange={(value) => update("personalisedPicks", value)}
          />

          <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Clear search history</span>
              <span className="block text-xs text-muted-foreground">
                {historyCount === 0
                  ? "Nothing saved on this device."
                  : `${historyCount} ${historyCount === 1 ? "search" : "searches"} stored here.`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setClearOpen(true)}
              disabled={historyCount === 0}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-40"
            >
              <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
              Clear
            </button>
          </li>
        </ul>
      </section>

      <OptionGroup
        title="Recent searches kept"
        options={recentSearchLimits.map((count) => ({
          value: String(count),
          label: `${count} searches`,
          note:
            count === 3
              ? "Short list, the tightest row of chips."
              : count === 5
                ? "The default balance."
                : "Longest list before the search screen starts to scroll.",
        }))}
        value={String(preferences.recentSearchLimit)}
        onChange={(value) =>
          update("recentSearchLimit", Number(value) as (typeof recentSearchLimits)[number])
        }
        layout="grid"
        note="Applies on the search screen the moment you search again."
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Identity
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Share my name with friends"
            note="Off sends “Listener” instead of your display name and handle. Your avatar colour still travels so friends can tell you apart."
            checked={preferences.shareProfileName}
            onChange={(value) => update("shareProfileName", value)}
          />

          <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Forget this device&apos;s identity</span>
              <span className="block text-xs text-muted-foreground">
                Mints a new anonymous friend id. Friendships, messages and blends tied to the old id
                stop syncing here.
              </span>
            </span>
            <button
              type="button"
              onClick={() => setForgetOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-destructive outline-none transition-colors hover:border-destructive/40 hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Forget
            </button>
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Sharing
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Quiet share links"
            note="Share sheets and copied links leave out the track title and artist, so only the URL leaves this device."
            checked={preferences.quietShareLinks}
            onChange={(value) => update("quietShareLinks", value)}
          />
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          This device
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Pause when I leave the app"
            note="Stops playback the moment the tab or app goes to the background, so nothing keeps playing while the screen is away."
            checked={preferences.pauseWhenHidden}
            onChange={(value) => update("pauseWhenHidden", value)}
          />
          <ToggleRow
            title="Clear search history on launch"
            note="Wipes saved searches every time the app opens. Searches made during a session are still there until the next launch."
            checked={preferences.clearSearchOnLaunch}
            onChange={(value) => update("clearSearchOnLaunch", value)}
          />
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Backup and restore
        </h2>

        <ul className="flex flex-col gap-2">
          <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Export backup</span>
              <span className="block text-xs text-muted-foreground">
                One JSON file with your theme, every setting and your searches — {backupFileName()}.
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                downloadBackup();
                setNotice("Backup downloaded.");
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconDownload aria-hidden stroke={1.8} className="size-3.5" />
              Export
            </button>
          </li>

          <li className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Restore from backup</span>
              <span className="block text-xs text-muted-foreground">
                Merges a file exported here back into this browser, then reloads.
              </span>
            </span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconUpload aria-hidden stroke={1.8} className="size-3.5" />
              Restore
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleRestore}
            />
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Legal
        </h2>

        <ul className="flex flex-col gap-2">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5 text-sm font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <span className="min-w-0 flex-1">{link.label}</span>
                <IconArrowUpRight
                  aria-hidden
                  stroke={1.8}
                  className="size-4 text-muted-foreground"
                />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <p className="rounded-xl border border-border/60 bg-card/40 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        Settings and searches stay in this browser. The friend identity and anything you choose to
        share travel only through this app&apos;s own server to the friends you accepted — there is
        no account yet to attach them to.
      </p>

      {notice ? (
        <p
          role="status"
          className="rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-secondary-foreground"
        >
          {notice}
        </p>
      ) : null}

      <ConfirmDialog
        open={forgetOpen}
        title="Forget this device?"
        description="A new anonymous friend id replaces the current one. Your existing friends no longer see this device, the messages here stop syncing, and anything shared under the old id stays with it. This cannot be undone."
        confirmLabel="Forget identity"
        cancelLabel="Keep identity"
        onConfirm={() => {
          resetFriendIdentity();
          setForgetOpen(false);
          setNotice("Identity forgotten. A new one is minted on the next sync.");
        }}
        onCancel={() => setForgetOpen(false)}
      />

      <ConfirmDialog
        open={clearOpen}
        title="Clear search history?"
        description={`${historyCount} saved ${
          historyCount === 1 ? "search" : "searches"
        } will be removed from this device. There is no undo.`}
        confirmLabel="Clear history"
        cancelLabel="Keep history"
        onConfirm={() => {
          clearSearchHistory();
          setHistoryCount(0);
          setClearOpen(false);
          setNotice("Search history cleared.");
        }}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}
