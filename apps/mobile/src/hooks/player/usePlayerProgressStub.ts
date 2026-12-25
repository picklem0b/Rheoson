/**
 * Engine-free playback clock. Advances the current position while the UI
 * player is marked playing so seek, progress, and track-end states can be
 * tested before Phase 11 adds real audio.
 */
import { useEffect } from 'react';

import { usePlayerStore } from '@/stores/player/player.store';

export const PLAYER_PROGRESS_TICK_MS = 500;

export function usePlayerProgressStub(): void {
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const timer = setInterval(() => {
      const state = usePlayerStore.getState();
      if (!state.isPlaying || state.durationMs <= 0) {
        return;
      }
      const nextPosition = state.positionMs + PLAYER_PROGRESS_TICK_MS;
      if (nextPosition >= state.durationMs) {
        state.handleTrackEnded();
      } else {
        state.seekTo(nextPosition);
      }
    }, PLAYER_PROGRESS_TICK_MS);

    return () => {
      clearInterval(timer);
    };
  }, [isPlaying]);
}
