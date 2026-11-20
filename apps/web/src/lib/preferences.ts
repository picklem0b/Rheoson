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

export type Preferences = {
  quality: AudioQuality;
  autoplay: boolean;
  normalizeVolume: boolean;
};

export const defaultPreferences: Preferences = {
  quality: "balanced",
  autoplay: true,
  normalizeVolume: true,
};

const STORAGE_KEY = "rheoson-preferences";

function isAudioQuality(value: unknown): value is AudioQuality {
  return audioQualities.some((quality) => quality.id === value);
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
      autoplay:
        typeof parsed.autoplay === "boolean" ? parsed.autoplay : defaultPreferences.autoplay,
      normalizeVolume:
        typeof parsed.normalizeVolume === "boolean"
          ? parsed.normalizeVolume
          : defaultPreferences.normalizeVolume,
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
