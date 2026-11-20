import { IconCompass } from "@tabler/icons-react";

import { ComingSoon } from "@/components/ComingSoon";

export const metadata = { title: "Discover" };

export default function DiscoverPage() {
  return (
    <ComingSoon
      icon={IconCompass}
      title="Discover"
      note="The full-screen reel feed with 30-second previews, like-to-save and play-full-song comes after Home is verified."
    />
  );
}
