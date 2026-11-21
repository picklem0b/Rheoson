import { playChime } from "./chime";
import { chimeVolumeValue, readPreferences } from "./preferences";

/**
 * The app's confirmation sound, gated by the switch that owns it. Callers do
 * not think about the preference: turning sound effects off silences every
 * call site at once.
 */
export function playFeedback(): void {
  const preferences = readPreferences();

  if (!preferences.soundEffects) {
    return;
  }

  playChime(chimeVolumeValue(preferences.chimeVolume));
}
