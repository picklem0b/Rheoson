/**
 * Pauses playback when the sleep timer ends and clears the timer state.
 * Mount once at the player host so every route shares the same timer.
 */
import { useEffect } from 'react';

import { usePlayerStore } from '@/stores/player/player.store';

export function useSleepTimer(): void {
  const endsAt = usePlayerStore((state) => state.sleepTimerEndsAtMillis);

  useEffect(() => {
    if (endsAt === null) {
      return;
    }
    const finish = () => {
      const state = usePlayerStore.getState();
      if (state.sleepTimerEndsAtMillis !== endsAt) {
        return;
      }
      state.pause();
      state.clearSleepTimer();
    };
    const timer = setTimeout(finish, Math.max(0, endsAt - Date.now()));

    return () => {
      clearTimeout(timer);
    };
  }, [endsAt]);
}
