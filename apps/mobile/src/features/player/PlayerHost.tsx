/** Global player host mounted in the root overlay slot. */
import { usePlayerProgressStub } from '@/hooks/player/usePlayerProgressStub';
import { useSleepTimer } from '@/hooks/player/useSleepTimer';

import { MiniPlayer } from './MiniPlayer';

export function PlayerHost() {
  usePlayerProgressStub();
  useSleepTimer();

  return <MiniPlayer />;
}
