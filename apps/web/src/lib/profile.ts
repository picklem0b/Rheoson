const STORAGE_KEY = "rheoson-profile";

export const profileAccents = [
  { id: "aurora", label: "Aurora", gradient: "from-primary to-primary/50" },
  { id: "ocean", label: "Ocean", gradient: "from-sky-500 to-cyan-400" },
  { id: "violet", label: "Violet", gradient: "from-violet-500 to-fuchsia-400" },
  { id: "ember", label: "Ember", gradient: "from-orange-500 to-amber-300" },
  { id: "rose", label: "Rose", gradient: "from-rose-500 to-pink-300" },
] as const;

export type ProfileAccent = (typeof profileAccents)[number]["id"];

export type Profile = {
  displayName: string;
  /** Stored without the leading @. */
  handle: string;
  accent: ProfileAccent;
};

export const defaultProfile: Profile = {
  displayName: "Guest listener",
  handle: "guest",
  accent: "aurora",
};

let snapshot: Profile | null = null;
const listeners = new Set<() => void>();

function isAccent(value: unknown): value is ProfileAccent {
  return profileAccents.some((accent) => accent.id === value);
}

function readProfile(): Profile {
  if (typeof window === "undefined") {
    return defaultProfile;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return defaultProfile;
    }

    const parsed = JSON.parse(raw) as Partial<Profile>;

    return {
      displayName:
        typeof parsed.displayName === "string" && parsed.displayName.trim().length > 0
          ? parsed.displayName.trim().slice(0, 40)
          : defaultProfile.displayName,
      handle:
        typeof parsed.handle === "string" && parsed.handle.trim().length > 0
          ? parsed.handle.trim().replace(/^@+/, "").slice(0, 24)
          : defaultProfile.handle,
      accent: isAccent(parsed.accent) ? parsed.accent : defaultProfile.accent,
    };
  } catch {
    return defaultProfile;
  }
}

export function getProfileSnapshot(): Profile {
  if (!snapshot) {
    snapshot = readProfile();
  }

  return snapshot;
}

export function subscribeToProfile(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function updateProfile(patch: Partial<Profile>): Profile {
  const current = getProfileSnapshot();
  const next: Profile = {
    displayName:
      typeof patch.displayName === "string" && patch.displayName.trim().length > 0
        ? patch.displayName.trim().slice(0, 40)
        : current.displayName,
    handle:
      typeof patch.handle === "string" && patch.handle.trim().length > 0
        ? patch.handle.trim().replace(/^@+/, "").slice(0, 24)
        : current.handle,
    accent: isAccent(patch.accent) ? patch.accent : current.accent,
  };

  snapshot = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable; the in-memory snapshot still works.
    }
  }

  for (const listener of listeners) {
    listener();
  }

  return next;
}

export function profileAccentGradient(accent: ProfileAccent): string {
  return (
    profileAccents.find((preset) => preset.id === accent)?.gradient ?? "from-primary to-primary/50"
  );
}

export function profileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);

  if (parts.length === 0) {
    return "R";
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}
