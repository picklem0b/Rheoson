import type { Metadata } from "next";

import { SavedSongsView } from "@/components/library/SavedSongsView";

export const metadata: Metadata = { title: "Saved songs" };

export default function SavedSongsPage() {
  return <SavedSongsView />;
}
