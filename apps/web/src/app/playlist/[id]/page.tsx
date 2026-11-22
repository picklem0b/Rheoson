import type { Metadata } from "next";

import { CatalogueTracks } from "@/components/search/CatalogueTracks";

export const metadata: Metadata = { title: "Playlist" };

export default async function PublicPlaylistPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ provider?: string }>;
}) {
  const { id } = await params;
  const { provider } = await searchParams;

  return <CatalogueTracks id={id} kind="playlist" provider={provider} />;
}
