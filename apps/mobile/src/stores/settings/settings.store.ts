/**
 * Zustand store for theme, AMOLED, and haptics preferences.
 * hydrate() loads saved values once at startup; every setter updates state
 * immediately and mirrors the snapshot to kv-store in the background.
 */
import { create } from 'zustand';

import type { ThemeName } from '@/theme/tokens/colors.tokens';

import {
  DEFAULT_SETTINGS,
  type PersistedSettings,
} from './settings.schema';
import { settingsStorage } from './settings.storage';

export interface SettingsStore extends PersistedSettings {
  hydrated: boolean;
  storageError: boolean;
  hydrate: () => Promise<void>;
  setTheme: (theme: ThemeName) => void;
  setAmoled: (amoled: boolean) => void;
  setHapticsEnabled: (hapticsEnabled: boolean) => void;
}

function snapshot(state: SettingsStore): PersistedSettings {
  return {
    theme: state.theme,
    amoled: state.amoled,
    hapticsEnabled: state.hapticsEnabled,
  };
}

export const useSettingsStore = create<SettingsStore>((set, get) => {
  // Persist in the background. A write failure sets storageError but never blocks the UI change.
  const persist = () => {
    settingsStorage.save(snapshot(get())).catch(() => {
      set({ storageError: true });
    });
  };

  return {
    ...DEFAULT_SETTINGS,
    hydrated: false,
    storageError: false,

    /** Loads saved settings once; on a read failure it uses defaults and flags the error. */
    hydrate: async () => {
      try {
        const stored = await settingsStorage.load();
        set({
          ...(stored ?? DEFAULT_SETTINGS),
          hydrated: true,
          storageError: false,
        });
      } catch {
        set({
          ...DEFAULT_SETTINGS,
          hydrated: true,
          storageError: true,
        });
      }
    },

    setTheme: (theme) => {
      set({ theme });
      persist();
    },

    setAmoled: (amoled) => {
      set({ amoled });
      persist();
    },

    setHapticsEnabled: (hapticsEnabled) => {
      set({ hapticsEnabled });
      persist();
    },
  };
});
