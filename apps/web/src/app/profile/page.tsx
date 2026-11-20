import { IconUserCircle } from "@tabler/icons-react";

import { ComingSoon } from "@/components/ComingSoon";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <ComingSoon
      icon={IconUserCircle}
      title="Profile"
      note="Sign-in and the avatar tab light up as soon as the Clerk keys are in place — the provider is installed but not connected yet."
    />
  );
}
