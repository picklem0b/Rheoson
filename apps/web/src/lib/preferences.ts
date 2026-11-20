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
};

const STORAGE_KEY = "rheoson-preferences";

function isAudioQuality(value: unknown): value is AudioQuality {
  return audioQualities.some((quality) => quality.id === value);
}

function isPreviewLength(value: unknown): value is PreviewLength {
  return previewLengths.some((length) => length === value);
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
