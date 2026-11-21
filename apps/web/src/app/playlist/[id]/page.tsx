import type { Metadata } from "next";

import { CatalogueTracks } from "@/components/search/CatalogueTracks";

export const metadata: Metadata = { title: "Playlist" };

export default async function PublicPlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <CatalogueTracks id={id} kind="playlist" />;
}
