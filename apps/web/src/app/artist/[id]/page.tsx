import type { Metadata } from "next";

import { ArtistView } from "@/components/artist/ArtistView";

export const metadata: Metadata = { title: "Artist" };

export default async function ArtistPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ provider?: string }>;
}) {
  const { id } = await params;
  const { provider } = await searchParams;

  return <ArtistView artistId={id} provider={provider} />;
}
