import type { Metadata } from "next";

import { ArtistView } from "@/components/artist/ArtistView";

export const metadata: Metadata = { title: "Artist" };

export default async function ArtistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <ArtistView artistId={id} />;
}
