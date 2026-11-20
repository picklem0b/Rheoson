import type { Metadata } from "next";

import { PlaylistView } from "@/components/library/PlaylistView";

export const metadata: Metadata = { title: "Playlist" };

export default async function PlaylistPage({
  params,
}: {
  params: Promise<{ playlistId: string }>;
}) {
  const { playlistId } = await params;

  return <PlaylistView playlistId={playlistId} />;
}
