import type { Metadata } from "next";

import { NowPlayingView } from "@/components/player/NowPlayingView";

export const metadata: Metadata = { title: "Now playing" };

export default function NowPlayingPage() {
  return <NowPlayingView />;
}
