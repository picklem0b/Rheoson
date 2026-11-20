import { IconPlaylist } from "@tabler/icons-react";

import { ComingSoon } from "@/components/ComingSoon";

export const metadata = { title: "Library" };

export default function LibraryPage() {
  return (
    <ComingSoon
      icon={IconPlaylist}
      title="Library"
      note="Liked tracks and your own playlists appear here once the player and database are wired."
    />
  );
}
