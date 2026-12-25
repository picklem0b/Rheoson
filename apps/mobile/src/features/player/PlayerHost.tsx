/** Global player host mounted in the root overlay slot. */
import { usePlayerProgressStub } from '@/hooks/player/usePlayerProgressStub';

import { MiniPlayer } from './MiniPlayer';

export function PlayerHost() {
  usePlayerProgressStub();

  return <MiniPlayer />;
}
