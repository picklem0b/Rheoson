"use client";

import { IconCheck } from "@tabler/icons-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { OptionGroup } from "@/components/settings/OptionGroup";
import { SliderRow } from "@/components/settings/SliderRow";
import { ToggleRow } from "@/components/settings/ToggleRow";
import { usePreferences } from "@/hooks/usePreferences";
import {
  accentPresets,
  contentWidths,
  contrastModes,
  cornerStyles,
  densities,
  fontChoices,
  fontStacks,
  glassModes,
  navLabelModes,
  navPositions,
  navStyles,
  textSizes,
  uiStyles,
} from "@/lib/preferences";
import {
  defaultTheme,
  modePartners,
  themeClassNames,
  themeLabel,
  themeMode,
  themes,
} from "@/lib/themes";

export default function AppearancePage() {
  const { theme, setTheme } = useTheme();
  const { preferences, update } = usePreferences();
  const [mounted, setMounted] = useState(false);

  /* The stored theme only exists on the client; using it during hydration
     flipped the selected card and broke hydration. */
  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = mounted ? (theme ?? defaultTheme) : defaultTheme;

  return (
    <div className="settings-page flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Theme
        </h2>

        <ul className="grid gap-3 sm:grid-cols-2">
          {themes.map((item) => {
            const selected = activeTheme === item.name;
            const mode = themeMode(item.name);
            const partner = themeLabel(modePartners[item.name]);

            return (
              <li key={item.name}>
                <button
                  type="button"
                  onClick={() => setTheme(item.name)}
                  aria-pressed={selected}
                  className={`flex w-full flex-col gap-3 rounded-2xl border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                    selected
                      ? "border-primary/60 pane ring-1 ring-primary/30"
                      : "border-border/60 bg-card/60 hover:border-border hover:bg-card"
                  }`}
                >
                  <span
                    className={`${themeClassNames[item.name]} flex h-20 flex-col justify-end gap-1.5 rounded-xl border border-border/60 bg-background p-3`}
                  >
                    <span className="h-1.5 w-10 rounded-full bg-primary" />
                    <span className="h-1.5 w-16 rounded-full bg-muted-foreground/60" />
                    <span className="h-1.5 w-12 rounded-full bg-muted-foreground/30" />
                  </span>

                  <span className="flex items-center gap-2">
                    <span className="text-sm font-medium">{item.label}</span>
                    <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                      {mode}
                    </span>
                    {selected ? (
                      <IconCheck aria-hidden stroke={2.4} className="ml-auto size-4 text-primary" />
                    ) : null}
                  </span>

                  <span className="text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </span>
                  <span className="text-[11px] text-muted-foreground/70">
                    Mode button pairs with {partner}.
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <OptionGroup
        title="Accent colour"
        value={preferences.accent}
        onChange={(value) => update("accent", value)}
        options={accentPresets.map((preset) => ({
          value: preset.id,
          label: preset.label,
          note:
            preset.hue === null
              ? "Each theme keeps the accent it was designed with."
              : `Recolours this theme's accent to hue ${preset.hue}°.`,
          swatch: (
            <span
              aria-hidden
              className="size-6 shrink-0 rounded-full border border-border/60"
              style={{
                background:
                  preset.hue === null
                    ? "linear-gradient(135deg, var(--primary), var(--ring))"
                    : `oklch(0.68 0.16 ${preset.hue})`,
              }}
            />
          ),
        }))}
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Interface
        </h2>
        <OptionGroup
          title="Look"
          options={uiStyles.map(({ id, label, note }) => ({ value: id, label, note }))}
          value={preferences.uiStyle}
          onChange={(value) => update("uiStyle", value)}
          note="Printed is the app's own newspaper look. Shadcn swaps in a neutral palette, soft radii, flat cards and plain sentence-case labels. Nothing is lost — switch back whenever you like."
        />
        {preferences.uiStyle === "shadcn" ? (
          <button
            type="button"
            onClick={() => update("uiStyle", "printed")}
            className="self-start rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Revert to the printed look
          </button>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Glass
        </h2>
        <OptionGroup
          title="Glass finish"
          options={glassModes.map(({ id, label, note }) => ({
            value: id,
            label,
            note,
            swatch: (
              <span
                aria-hidden
                className="size-6 shrink-0 rounded-[7px] border border-foreground/20"
                style={
                  id === "solid"
                    ? { background: "var(--card)" }
                    : id === "frosted"
                      ? {
                          background: "color-mix(in oklab, var(--card) 72%, transparent)",
                        }
                      : {
                          background:
                            "linear-gradient(150deg, #ffffffa8 0%, #ffffff1f 45%, #ffffff3d 100%), color-mix(in oklab, var(--primary) 22%, var(--card) 78%)",
                          boxShadow: "inset 0 1px 0 #ffffffcc",
                        }
                }
              />
            ),
          }))}
          value={preferences.glassMode}
          onChange={(value) => update("glassMode", value)}
          note="The finish applies to every surface in the app — the header and dock, cards, menus, dialogs and both players. Liquid is the tinted lens, Frosted is a lighter blur, Solid turns translucency off."
        />
        <ul className="flex flex-col gap-2">
          <SliderRow
            title="Glass opacity"
            note="How opaque the header, the dock and the player are over content."
            value={preferences.glassOpacity}
            min={0.4}
            max={1}
            step={0.05}
            format={(value) => `${Math.round(value * 100)}%`}
            onChange={(value) => update("glassOpacity", value)}
          />
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Motion
        </h2>
        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Reduce motion"
            note="Jumps every animation to its end state, including the header sweep."
            checked={preferences.reduceMotion}
            onChange={(value) => update("reduceMotion", value)}
          />
        </ul>
      </section>

      <OptionGroup
        title="Navigation style"
        options={navStyles.map(({ id, label, note }) => ({ value: id, label, note }))}
        value={preferences.navStyle}
        onChange={(value) => update("navStyle", value)}
        note="Minimal keeps the icons and drops the labels; flat stretches the bar edge to edge."
      />

      <OptionGroup
        title="Navigation position"
        options={navPositions.map(({ id, label, note }) => ({ value: id, label, note }))}
        value={preferences.navPosition}
        onChange={(value) => update("navPosition", value)}
        note="Top moves the tabs under the header, which trades thumb reach for a shorter screen."
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Type
        </h2>

        <OptionGroup
          title="Font"
          options={fontChoices.map(({ id, label, note }) => ({
            value: id,
            label,
            note,
            swatch: (
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center border border-foreground/25 bg-background text-[19px] leading-none"
                style={{ fontFamily: fontStacks[id] }}
              >
                Aa
              </span>
            ),
          }))}
          value={preferences.fontFamily}
          onChange={(value) => update("fontFamily", value)}
          note="The reading voice of the whole app. Display headlines stay in Instrument Serif so the printed masthead never changes."
        />

        <OptionGroup
          title="Text size"
          options={textSizes.map(({ id, label, note, scale }) => ({
            value: id,
            label,
            note,
            swatch: (
              <span
                aria-hidden
                className="grid w-9 shrink-0 place-items-center font-display leading-none text-foreground"
                style={{ fontSize: `${Math.round(14 * (scale / 100))}px` }}
              >
                Aa
              </span>
            ),
          }))}
          value={preferences.textSize}
          onChange={(value) => update("textSize", value)}
          layout="grid"
          note="Three steps: small, medium and large. Everything in the app scales together, because each size is relative to the root font size."
        />
      </section>

      <OptionGroup
        title="Layout width"
        options={contentWidths.map(({ id, label, note }) => ({ value: id, label, note }))}
        value={preferences.contentWidth}
        onChange={(value) => update("contentWidth", value)}
        note="Applies to the header and the page column together, so nothing drifts out of line."
      />

      <OptionGroup
        title="Corners"
        options={cornerStyles.map(({ id, label, note }) => ({ value: id, label, note }))}
        value={preferences.cornerStyle}
        onChange={(value) => update("cornerStyle", value)}
        note="Every card, row, input and button follows this one radius."
      />

      <OptionGroup
        title="Density"
        options={densities.map(({ id, label, note }) => ({ value: id, label, note }))}
        value={preferences.density}
        onChange={(value) => update("density", value)}
        note="Tightens the spacing on settings screens; the text stays the size you picked."
        layout="grid"
      />

      <OptionGroup
        title="Contrast"
        options={contrastModes.map(({ id, label, note }) => ({ value: id, label, note }))}
        value={preferences.contrast}
        onChange={(value) => update("contrast", value)}
        note="High contrast strengthens borders and secondary text using the theme's own foreground."
        layout="grid"
      />

      <OptionGroup
        title="Navigation labels"
        options={navLabelModes.map(({ id, label, note }) => ({ value: id, label, note }))}
        value={preferences.navLabelMode}
        onChange={(value) => update("navLabelMode", value)}
        note="With Active only, the dock keeps icons and expands the tab you are on."
      />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Header
        </h2>
        <ul className="flex flex-col gap-2">
          <ToggleRow
            title="Hide header while scrolling"
            note="Scrolling down tucks the bar away and centres the screen name; scrolling back up restores it."
            checked={preferences.autoHideHeader}
            onChange={(value) => update("autoHideHeader", value)}
          />
        </ul>
      </section>
    </div>
  );
}
