export const audioQualities = [
  {
    id: "saver",
    label: "Data saver",
    note: "Smallest stream. Good when the connection is thin.",
  },
  {
    id: "balanced",
    label: "Balanced",
    note: "The default: clean sound without burning through data.",
  },
  {
    id: "best",
    label: "Best available",
    note: "Asks the catalogue for the highest bitrate it serves.",
  },
] as const;

export type AudioQuality = (typeof audioQualities)[number]["id"];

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
  { id: "pill", label: "Pill", note: "Floating rounded bar — the default." },
  { id: "flat", label: "Flat", note: "Solid edge-to-edge bar, no rounding." },
  { id: "minimal", label: "Minimal", note: "Icons only, no labels." },
] as const;

export type NavStyle = (typeof navStyles)[number]["id"];

export const navPositions = [
  { id: "bottom", label: "Bottom", note: "Standard mobile navigation." },
  { id: "top", label: "Top", note: "Tabs sit under the header instead." },
] as const;

export type NavPosition = (typeof navPositions)[number]["id"];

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
  { id: "always", label: "Always", note: "Every tab keeps its label." },
  { id: "active", label: "Active only", note: "Labels appear only on the current tab." },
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

export type RecentSearchLimit = (typeof recentSearchLimits)[number];

export const fontChoices = [
  { id: "outfit", label: "Outfit", note: "The Rheoson default." },
  { id: "system", label: "System", note: "Your device's native interface font." },
  { id: "serif", label: "Serif", note: "A book-like reading font." },
  { id: "mono", label: "Monospace", note: "Fixed width, technical feel." },
] as const;

export type FontChoice = (typeof fontChoices)[number]["id"];

export const textSizes = [
  { id: "small", label: "Small", note: "Fits more on screen — 14 px base.", scale: 87.5 },
  { id: "default", label: "Default", note: "Balanced readability — 16 px.", scale: 100 },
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
  quality: AudioQuality;
  autoplay: boolean;
  normalizeVolume: boolean;
  reelAutoplay: boolean;
  moodBackdrop: boolean;
  previewLength: PreviewLength;
  notifyReleases: boolean;
  notifyPlaylists: boolean;
  notifyFollowers: boolean;
  saveHistory: boolean;
  personalisedPicks: boolean;
  accent: AccentPreset;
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
};

export const defaultPreferences: Preferences = {
  quality: "balanced",
  autoplay: true,
  normalizeVolume: true,
  reelAutoplay: true,
  moodBackdrop: true,
  previewLength: 30,
  notifyReleases: false,
  notifyPlaylists: false,
  notifyFollowers: false,
  saveHistory: true,
  personalisedPicks: true,
  accent: "theme",
  glassOpacity: 0.85,
  reduceMotion: false,
  navStyle: "pill",
  navPosition: "bottom",
  fontFamily: "outfit",
  textSize: "default",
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
};

const STORAGE_KEY = "rheoson-preferences";

function isAudioQuality(value: unknown): value is AudioQuality {
  return audioQualities.some((quality) => quality.id === value);
}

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

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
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

    const parsed = JSON.parse(raw) as Partial<Preferences>;

    return {
      quality: isAudioQuality(parsed.quality) ? parsed.quality : defaultPreferences.quality,
      autoplay: readBoolean(parsed.autoplay, defaultPreferences.autoplay),
      normalizeVolume: readBoolean(parsed.normalizeVolume, defaultPreferences.normalizeVolume),
      reelAutoplay: readBoolean(parsed.reelAutoplay, defaultPreferences.reelAutoplay),
      moodBackdrop: readBoolean(parsed.moodBackdrop, defaultPreferences.moodBackdrop),
      previewLength: isPreviewLength(parsed.previewLength)
        ? parsed.previewLength
        : defaultPreferences.previewLength,
      notifyReleases: readBoolean(parsed.notifyReleases, defaultPreferences.notifyReleases),
      notifyPlaylists: readBoolean(parsed.notifyPlaylists, defaultPreferences.notifyPlaylists),
      notifyFollowers: readBoolean(parsed.notifyFollowers, defaultPreferences.notifyFollowers),
      saveHistory: readBoolean(parsed.saveHistory, defaultPreferences.saveHistory),
      personalisedPicks: readBoolean(
        parsed.personalisedPicks,
        defaultPreferences.personalisedPicks,
      ),
      accent: isAccent(parsed.accent) ? parsed.accent : defaultPreferences.accent,
      glassOpacity: isGlassOpacity(parsed.glassOpacity)
        ? parsed.glassOpacity
        : defaultPreferences.glassOpacity,
      reduceMotion: readBoolean(parsed.reduceMotion, defaultPreferences.reduceMotion),
      navStyle: isNavStyle(parsed.navStyle) ? parsed.navStyle : defaultPreferences.navStyle,
      navPosition: isNavPosition(parsed.navPosition)
        ? parsed.navPosition
        : defaultPreferences.navPosition,
      fontFamily: isFontChoice(parsed.fontFamily)
        ? parsed.fontFamily
        : defaultPreferences.fontFamily,
      textSize: isTextSize(parsed.textSize) ? parsed.textSize : defaultPreferences.textSize,
      soundEffects: readBoolean(parsed.soundEffects, defaultPreferences.soundEffects),
      chimeVolume: isChimeVolume(parsed.chimeVolume)
        ? parsed.chimeVolume
        : defaultPreferences.chimeVolume,
      saveSearchHistory: readBoolean(
        parsed.saveSearchHistory,
        defaultPreferences.saveSearchHistory,
      ),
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
    };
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

export function qualityLabel(id: AudioQuality): string {
  return audioQualities.find((quality) => quality.id === id)?.label ?? "Balanced";
}

export function chimeVolumeValue(id: ChimeVolume): number {
  return chimeVolumes.find((volume) => volume.id === id)?.value ?? 0.6;
}
