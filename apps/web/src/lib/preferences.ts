import type { ProviderId } from "@music/providers";

import type { TrackKind } from "./trackKind";

export const previewLengths = [15, 30, 45] as const;

export type PreviewLength = (typeof previewLengths)[number];

/** Accents rotate the hue of the active theme's primary colour. */
export const accentPresets = [
  { id: "theme", label: "Theme default", hue: null },
  { id: "ocean", label: "Ocean", hue: 235 },
  { id: "violet", label: "Violet", hue: 290 },
  { id: "mint", label: "Mint", hue: 165 },
  { id: "amber", label: "Amber", hue: 70 },
  { id: "rose", label: "Rose", hue: 350 },
] as const;

export type AccentPreset = (typeof accentPresets)[number]["id"];

export const navStyles = [
  { id: "pill", label: "Raised", note: "A soft shadow over the tabs — the default." },
  { id: "flat", label: "Flat", note: "A single hairline, no shadow." },
  { id: "minimal", label: "Minimal", note: "No shadow and no labels." },
] as const;

export type NavStyle = (typeof navStyles)[number]["id"];

export const navPositions = [
  { id: "bottom", label: "Bottom", note: "Standard mobile navigation." },
  {
    id: "top",
    label: "Top",
    note: "Tabs sit under the header instead. Desktop always keeps the side rail.",
  },
] as const;

export type NavPosition = (typeof navPositions)[number]["id"];

export const uiStyles = [
  {
    id: "printed",
    label: "Printed",
    note: "The house look: paper stock, ink hairlines and the serif display face.",
  },
  {
    id: "shadcn",
    label: "Shadcn",
    note: "Neutral stock, soft radii and flat cards — the shadcn/ui look.",
  },
] as const;

export type UiStyle = (typeof uiStyles)[number]["id"];

export const glassModes = [
  {
    id: "liquid",
    label: "Liquid glass",
    note: "A tinted lens: lit rim, specular sheen and accent pools that bend the content behind it.",
  },
  {
    id: "frosted",
    label: "Frosted",
    note: "A plain even blur with a translucent tint — lighter on older devices.",
  },
  {
    id: "solid",
    label: "Solid",
    note: "No translucency at all: every panel returns to plain card stock.",
  },
] as const;

export type GlassMode = (typeof glassModes)[number]["id"];

export const cornerStyles = [
  { id: "default", label: "Default", note: "The soft corners the app ships with." },
  { id: "compact", label: "Compact", note: "Tighter corners on cards, rows and buttons." },
] as const;

export type CornerStyle = (typeof cornerStyles)[number]["id"];

export const densities = [
  { id: "comfortable", label: "Comfortable", note: "Roomier rows with more air between them." },
  { id: "compact", label: "Compact", note: "Fits more rows on screen without shrinking text." },
] as const;

export type Density = (typeof densities)[number]["id"];

export const contrastModes = [
  { id: "normal", label: "Normal", note: "The palette as designed." },
  { id: "high", label: "High", note: "Stronger borders and brighter secondary text." },
] as const;

export type ContrastMode = (typeof contrastModes)[number]["id"];

export const contentWidths = [
  { id: "comfortable", label: "Comfortable", note: "Narrower column, easier to scan." },
  { id: "wide", label: "Wide", note: "Uses more of a desktop window." },
] as const;

export type ContentWidth = (typeof contentWidths)[number]["id"];

export const navLabelModes = [
  {
    id: "always",
    label: "Always",
    note: "Every tab keeps its label, in the bottom dock and the top tab bar.",
  },
  {
    id: "active",
    label: "Active only",
    note: "Only the current tab is named, in the bottom dock and the top tab bar.",
  },
] as const;

export type NavLabelMode = (typeof navLabelModes)[number]["id"];

export const activityAudiences = [
  { id: "friends", label: "Friends", note: "Friends you accepted see what you share below." },
  { id: "nobody", label: "Just me", note: "Nothing about your listening leaves this device." },
] as const;

export type ActivityVisibility = (typeof activityAudiences)[number]["id"];

/** How far back the listening stats look, in days. */
export const activityWindows = [7, 30, 90, 365] as const;

export type ActivityWindow = (typeof activityWindows)[number];

export const recentSearchLimits = [3, 5, 8] as const;

/** Every catalogue the search bar may read from, in the order it lists them. */
export const searchProviderChoices: { id: ProviderId; label: string; note: string }[] = [
  { id: "audius", label: "Audius", note: "Full tracks from the home catalogue." },
  {
    id: "deezer",
    label: "Deezer",
    note: "Wide catalogue; each track plays a 30-second preview.",
  },
  {
    id: "itunes",
    label: "iTunes",
    note: "Store previews, 30 seconds per track.",
  },
  { id: "jamendo", label: "Jamendo", note: "Independent releases, full length." },
];

/** Song shapes the catalogue may return: songs, beats, instrumentals and so on. */
export const trackKindChoices: { id: TrackKind; label: string; note: string }[] = [
  { id: "song", label: "Songs", note: "Vocals and a full arrangement." },
  { id: "beat", label: "Beats", note: "Type beats and instrumental beats." },
  { id: "instrumental", label: "Instrumentals", note: "No vocal line." },
  { id: "remix", label: "Remixes", note: "Another artist's version." },
  { id: "live", label: "Live", note: "Recorded in front of an audience." },
  { id: "mix", label: "Mixes", note: "Continuous mixes and DJ sets." },
  { id: "acapella", label: "Acapella", note: "Vocals on their own." },
  { id: "interlude", label: "Interludes", note: "Short linking pieces and skits." },
];

export type RecentSearchLimit = (typeof recentSearchLimits)[number];

export const fontChoices = [
  {
    id: "geist",
    label: "Geist",
    note: "The shadcn preset font: neutral and geometric.",
    stack: "var(--font-geist), ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "instrument",
    label: "Instrument",
    note: "The house voice: editorial, a little condensed.",
    stack: "var(--font-instrument), ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "outfit",
    label: "Outfit",
    note: "Geometric and even — calm over long lists.",
    stack: "var(--font-outfit), ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "system",
    label: "System",
    note: "Your device's native interface font.",
    stack: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  {
    id: "serif",
    label: "Serif",
    note: "A book-like reading font.",
    stack: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
  },
  {
    id: "mono",
    label: "Monospace",
    note: "Fixed width, technical feel.",
    stack: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, monospace",
  },
] as const;

export type FontChoice = (typeof fontChoices)[number]["id"];

/** The stack each choice applies, keyed by id, for live specimens in settings. */
export const fontStacks = Object.fromEntries(
  fontChoices.map((font) => [font.id, font.stack]),
) as Record<FontChoice, string>;

/** One hierarchy: small, medium, large. Percentages scale the root font size. */
export const textSizes = [
  { id: "small", label: "Small", note: "Fits more on screen — 14 px base.", scale: 87.5 },
  { id: "medium", label: "Medium", note: "Balanced readability — 16 px base.", scale: 100 },
  { id: "large", label: "Large", note: "Easier to read — 18 px base.", scale: 112.5 },
] as const;

export type TextSize = (typeof textSizes)[number]["id"];

export const chimeVolumes = [
  { id: "quiet", label: "Quiet", note: "A subtle tap — 30%.", value: 0.3 },
  { id: "medium", label: "Medium", note: "The default — 60%.", value: 0.6 },
  { id: "loud", label: "Loud", note: "Full volume — hard to miss.", value: 1 },
] as const;

export type ChimeVolume = (typeof chimeVolumes)[number]["id"];

export type Preferences = {
  autoplay: boolean;
  reelAutoplay: boolean;
  moodBackdrop: boolean;
  previewLength: PreviewLength;
  saveHistory: boolean;
  personalisedPicks: boolean;
  accent: AccentPreset;
  uiStyle: UiStyle;
  glassMode: GlassMode;
  glassOpacity: number;
  reduceMotion: boolean;
  navStyle: NavStyle;
  navPosition: NavPosition;
  fontFamily: FontChoice;
  textSize: TextSize;
  soundEffects: boolean;
  chimeVolume: ChimeVolume;
  saveSearchHistory: boolean;
  recentSearchLimit: RecentSearchLimit;
  cornerStyle: CornerStyle;
  density: Density;
  contrast: ContrastMode;
  contentWidth: ContentWidth;
  navLabelMode: NavLabelMode;
  activityVisibility: ActivityVisibility;
  shareNowPlaying: boolean;
  sharePresence: boolean;
  shareTyping: boolean;
  showListeningStats: boolean;
  showStreak: boolean;
  showTopArtists: boolean;
  keepRecentlyPlayed: boolean;
  activityDays: ActivityWindow;
  pauseActivity: boolean;
  shareProfileName: boolean;
  quietShareLinks: boolean;
  pauseWhenHidden: boolean;
  clearSearchOnLaunch: boolean;
  autoHideHeader: boolean;
  /** Catalogues search may read; an empty list means every one of them. */
  searchProviders: ProviderId[];
  /** Song shapes search and Discover may show; empty means all of them. */
  searchKinds: TrackKind[];
};

export const defaultPreferences: Preferences = {
  autoplay: true,
  reelAutoplay: true,
  moodBackdrop: true,
  previewLength: 30,
  saveHistory: true,
  personalisedPicks: true,
  accent: "theme",
  uiStyle: "shadcn",
  glassMode: "liquid",
  glassOpacity: 0.85,
  reduceMotion: false,
  navStyle: "pill",
  navPosition: "bottom",
  fontFamily: "geist",
  textSize: "medium",
  soundEffects: true,
  chimeVolume: "medium",
  saveSearchHistory: true,
  recentSearchLimit: 5,
  cornerStyle: "default",
  density: "comfortable",
  contrast: "normal",
  contentWidth: "comfortable",
  navLabelMode: "always",
  activityVisibility: "friends",
  shareNowPlaying: true,
  sharePresence: true,
  shareTyping: true,
  showListeningStats: true,
  showStreak: true,
  showTopArtists: true,
  keepRecentlyPlayed: true,
  activityDays: 90,
  pauseActivity: false,
  shareProfileName: true,
  quietShareLinks: false,
  pauseWhenHidden: false,
  clearSearchOnLaunch: false,
  autoHideHeader: true,
  searchProviders: ["audius", "deezer", "itunes"],
  searchKinds: ["song", "beat", "instrumental", "remix", "live", "mix", "acapella", "interlude"],
};

const STORAGE_KEY = "rheoson-preferences";
/* The shadcn look and its Geist font become the app's face. A stored profile
   carries the older printed look, so one migration hands it the new one; the
   setting still lets anyone switch back at any time. */
const UI_MIGRATION_KEY = "rheoson-ui-migrated";
const UI_MIGRATION_VERSION = "2";

function isPreviewLength(value: unknown): value is PreviewLength {
  return previewLengths.some((length) => length === value);
}

function isAccent(value: unknown): value is AccentPreset {
  return accentPresets.some((preset) => preset.id === value);
}

function isNavStyle(value: unknown): value is NavStyle {
  return navStyles.some((style) => style.id === value);
}

function isNavPosition(value: unknown): value is NavPosition {
  return navPositions.some((position) => position.id === value);
}

function isGlassMode(value: unknown): value is GlassMode {
  return glassModes.some((mode) => mode.id === value);
}

function isUiStyle(value: unknown): value is UiStyle {
  return uiStyles.some((style) => style.id === value);
}

function isFontChoice(value: unknown): value is FontChoice {
  return fontChoices.some((font) => font.id === value);
}

function isTextSize(value: unknown): value is TextSize {
  return textSizes.some((size) => size.id === value);
}

function isChimeVolume(value: unknown): value is ChimeVolume {
  return chimeVolumes.some((volume) => volume.id === value);
}

function isCornerStyle(value: unknown): value is CornerStyle {
  return cornerStyles.some((style) => style.id === value);
}

function isDensity(value: unknown): value is Density {
  return densities.some((density) => density.id === value);
}

function isContrast(value: unknown): value is ContrastMode {
  return contrastModes.some((mode) => mode.id === value);
}

function isContentWidth(value: unknown): value is ContentWidth {
  return contentWidths.some((width) => width.id === value);
}

function isNavLabelMode(value: unknown): value is NavLabelMode {
  return navLabelModes.some((mode) => mode.id === value);
}

function isRecentSearchLimit(value: unknown): value is RecentSearchLimit {
  return recentSearchLimits.some((limit) => limit === value);
}

function isGlassOpacity(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0.4 && value <= 1;
}

function isActivityVisibility(value: unknown): value is ActivityVisibility {
  return activityAudiences.some((audience) => audience.id === value);
}

function isActivityWindow(value: unknown): value is ActivityWindow {
  return activityWindows.some((window) => window === value);
}

function readProviders(value: unknown): ProviderId[] {
  if (!Array.isArray(value)) {
    return defaultPreferences.searchProviders;
  }

  return value.filter((item): item is ProviderId =>
    searchProviderChoices.some((choice) => choice.id === item),
  );
}

function readKinds(value: unknown): TrackKind[] {
  if (!Array.isArray(value)) {
    return defaultPreferences.searchKinds;
  }

  return value.filter((item): item is TrackKind =>
    trackKindChoices.some((choice) => choice.id === item),
  );
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * Validates any object against the schema. The local reader and the account
 * sync both go through here, so a hand-edited backup or a stale server row
 * cannot introduce a value the app does not understand.
 */
export function parsePreferences(value: unknown): Preferences {
  if (!value || typeof value !== "object") {
    return defaultPreferences;
  }

  const parsed = value as Partial<Preferences>;

  return {
    autoplay: readBoolean(parsed.autoplay, defaultPreferences.autoplay),
    reelAutoplay: readBoolean(parsed.reelAutoplay, defaultPreferences.reelAutoplay),
    moodBackdrop: readBoolean(parsed.moodBackdrop, defaultPreferences.moodBackdrop),
    previewLength: isPreviewLength(parsed.previewLength)
      ? parsed.previewLength
      : defaultPreferences.previewLength,
    saveHistory: readBoolean(parsed.saveHistory, defaultPreferences.saveHistory),
    personalisedPicks: readBoolean(parsed.personalisedPicks, defaultPreferences.personalisedPicks),
    accent: isAccent(parsed.accent) ? parsed.accent : defaultPreferences.accent,
    uiStyle: isUiStyle(parsed.uiStyle) ? parsed.uiStyle : defaultPreferences.uiStyle,
    glassMode: isGlassMode(parsed.glassMode) ? parsed.glassMode : defaultPreferences.glassMode,
    glassOpacity: isGlassOpacity(parsed.glassOpacity)
      ? parsed.glassOpacity
      : defaultPreferences.glassOpacity,
    reduceMotion: readBoolean(parsed.reduceMotion, defaultPreferences.reduceMotion),
    navStyle: isNavStyle(parsed.navStyle) ? parsed.navStyle : defaultPreferences.navStyle,
    navPosition: isNavPosition(parsed.navPosition)
      ? parsed.navPosition
      : defaultPreferences.navPosition,
    fontFamily: isFontChoice(parsed.fontFamily) ? parsed.fontFamily : defaultPreferences.fontFamily,
    textSize: isTextSize(parsed.textSize) ? parsed.textSize : defaultPreferences.textSize,
    soundEffects: readBoolean(parsed.soundEffects, defaultPreferences.soundEffects),
    chimeVolume: isChimeVolume(parsed.chimeVolume)
      ? parsed.chimeVolume
      : defaultPreferences.chimeVolume,
    saveSearchHistory: readBoolean(parsed.saveSearchHistory, defaultPreferences.saveSearchHistory),
    recentSearchLimit: isRecentSearchLimit(parsed.recentSearchLimit)
      ? parsed.recentSearchLimit
      : defaultPreferences.recentSearchLimit,
    cornerStyle: isCornerStyle(parsed.cornerStyle)
      ? parsed.cornerStyle
      : defaultPreferences.cornerStyle,
    density: isDensity(parsed.density) ? parsed.density : defaultPreferences.density,
    contrast: isContrast(parsed.contrast) ? parsed.contrast : defaultPreferences.contrast,
    contentWidth: isContentWidth(parsed.contentWidth)
      ? parsed.contentWidth
      : defaultPreferences.contentWidth,
    navLabelMode: isNavLabelMode(parsed.navLabelMode)
      ? parsed.navLabelMode
      : defaultPreferences.navLabelMode,
    activityVisibility: isActivityVisibility(parsed.activityVisibility)
      ? parsed.activityVisibility
      : defaultPreferences.activityVisibility,
    shareNowPlaying: readBoolean(parsed.shareNowPlaying, defaultPreferences.shareNowPlaying),
    sharePresence: readBoolean(parsed.sharePresence, defaultPreferences.sharePresence),
    shareTyping: readBoolean(parsed.shareTyping, defaultPreferences.shareTyping),
    showListeningStats: readBoolean(
      parsed.showListeningStats,
      defaultPreferences.showListeningStats,
    ),
    showStreak: readBoolean(parsed.showStreak, defaultPreferences.showStreak),
    showTopArtists: readBoolean(parsed.showTopArtists, defaultPreferences.showTopArtists),
    keepRecentlyPlayed: readBoolean(
      parsed.keepRecentlyPlayed,
      defaultPreferences.keepRecentlyPlayed,
    ),
    activityDays: isActivityWindow(parsed.activityDays)
      ? parsed.activityDays
      : defaultPreferences.activityDays,
    pauseActivity: readBoolean(parsed.pauseActivity, defaultPreferences.pauseActivity),
    shareProfileName: readBoolean(parsed.shareProfileName, defaultPreferences.shareProfileName),
    quietShareLinks: readBoolean(parsed.quietShareLinks, defaultPreferences.quietShareLinks),
    pauseWhenHidden: readBoolean(parsed.pauseWhenHidden, defaultPreferences.pauseWhenHidden),
    clearSearchOnLaunch: readBoolean(
      parsed.clearSearchOnLaunch,
      defaultPreferences.clearSearchOnLaunch,
    ),
    autoHideHeader: readBoolean(parsed.autoHideHeader, defaultPreferences.autoHideHeader),
    searchProviders: readProviders(parsed.searchProviders),
    searchKinds: readKinds(parsed.searchKinds),
  };
}

export function readPreferences(): Preferences {
  if (typeof window === "undefined") {
    return defaultPreferences;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return defaultPreferences;
    }

    const preferences = parsePreferences(JSON.parse(raw) as unknown);

    if (window.localStorage.getItem(UI_MIGRATION_KEY) !== UI_MIGRATION_VERSION) {
      const next: Preferences = { ...preferences, uiStyle: "shadcn", fontFamily: "geist" };

      window.localStorage.setItem(UI_MIGRATION_KEY, UI_MIGRATION_VERSION);
      writePreferences(next);

      return next;
    }

    return preferences;
  } catch {
    return defaultPreferences;
  }
}

export function writePreferences(preferences: Preferences): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    return;
  }
}

export function resetPreferences(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}

/** A catalogue is searched unless the advanced list explicitly narrows it. */
export function allowsProvider(preferences: Preferences, provider: ProviderId): boolean {
  return preferences.searchProviders.length === 0 || preferences.searchProviders.includes(provider);
}

/** Same rule for song shapes: an empty list is every shape. */
export function allowsKind(preferences: Preferences, kind: TrackKind): boolean {
  return preferences.searchKinds.length === 0 || preferences.searchKinds.includes(kind);
}

export function chimeVolumeValue(id: ChimeVolume): number {
  return chimeVolumes.find((volume) => volume.id === id)?.value ?? 0.6;
}
