"use client";

import { IconActivity, IconCheck, IconMoon } from "@tabler/icons-react";

import { OptionGroup } from "@/components/settings/OptionGroup";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";
import { activityAudiences, activityWindows } from "@/lib/preferences";

/**
 * Activity is about what the app records and what leaves this device. It lives
 * in the Profile tab because the audience it feeds is the account's friends,
 * not a per-device look-and-feel choice. The audience and the pause switch sit
 * on top because they decide whether the rows below reach anyone; the per-row
 * switches still keep their own value.
 */
export function ActivitySettings() {
  const { preferences, update } = usePreferences();

  return (
    <div className="flex flex-col gap-5 text-foreground">
      <OptionGroup
        title="Who can see my activity"
        options={activityAudiences.map((audience) => ({
          value: audience.id,
          label: audience.label,
          note: audience.note,
        }))}
        value={preferences.activityVisibility}
        onChange={(value) =>
          update("activityVisibility", value as (typeof activityAudiences)[number]["id"])
        }
        note="Friends are the people you accepted an invite from; there is no public profile to find."
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Pause
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Pause all activity"
            note="Stops recording plays and hides the rows below from friends until you turn it back on. Playback itself keeps working."
            checked={preferences.pauseActivity}
            onChange={(value) => update("pauseActivity", value)}
          />
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          What friends see
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="What I'm listening to"
            note="Shows the current track next to your name in Chat and on your friends' screens."
            checked={preferences.shareNowPlaying}
            onChange={(value) => update("shareNowPlaying", value)}
          />
          <ToggleRow
            title="When I'm online"
            note="Keeps the green presence dot and “last seen” current for friends."
            checked={preferences.sharePresence}
            onChange={(value) => update("sharePresence", value)}
          />
          <ToggleRow
            title="When I'm typing"
            note="Lets the person you are writing to see the typing indicator before you send."
            checked={preferences.shareTyping}
            onChange={(value) => update("shareTyping", value)}
          />
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          On my profile
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Listening stats"
            note="The plays, minutes and seven-day chart card on your Profile tab."
            checked={preferences.showListeningStats}
            onChange={(value) => update("showListeningStats", value)}
          />
          <ToggleRow
            title="Listening streak"
            note="The streak tile beside Following and Friends. Turning it off keeps counting quietly."
            checked={preferences.showStreak}
            onChange={(value) => update("showStreak", value)}
          />
          <ToggleRow
            title="Top artists and tracks"
            note="The two ranked lists inside the stats card."
            checked={preferences.showTopArtists}
            onChange={(value) => update("showTopArtists", value)}
          />
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          This device
        </h2>

        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Keep recently played"
            note="Fills Recently played in Library and the Home shelf. Off still counts the play in your stats."
            checked={preferences.keepRecentlyPlayed}
            onChange={(value) => update("keepRecentlyPlayed", value)}
          />
        </ul>

        <OptionGroup
          title="Listening stats kept"
          options={activityWindows.map((days) => ({
            value: String(days),
            label: days === 365 ? "1 year" : `${days} days`,
            note:
              days === 7
                ? "Only this week counts."
                : days === 30
                  ? "A month of listening."
                  : days === 90
                    ? "The default: a full season of listening."
                    : "Everything up to a year, the longest window.",
          }))}
          value={String(preferences.activityDays)}
          onChange={(value) =>
            update("activityDays", Number(value) as (typeof activityWindows)[number])
          }
          layout="grid"
          note="Older plays drop out of the totals, the charts and the top lists the next time they are read."
        />
      </section>

      <p className="flex items-start gap-2 rounded-xl border border-border/60 bg-card/40 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        <IconMoon aria-hidden stroke={1.7} className="-mt-0.5 size-3.5 shrink-0" />
        The per-row switches keep their value while the audience is “Just me” or activity is paused:
        when you open up again, everything you left on comes back.
      </p>

      <p className="flex items-start gap-2 rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        <IconCheck aria-hidden stroke={1.7} className="-mt-0.5 size-3.5 shrink-0" />
        <span>
          <IconActivity aria-hidden stroke={1.7} className="-mt-0.5 mr-1 inline size-3.5" />
          Activity never leaves this app&apos;s own server: there is no analytics service, ad
          network or third-party tracker receiving it.
        </span>
      </p>
    </div>
  );
}
