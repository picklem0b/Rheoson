import { IconMessageCircle } from "@tabler/icons-react";

import { ComingSoon } from "@/components/ComingSoon";

export const metadata = { title: "Chat" };

export default function ChatPage() {
  return (
    <ComingSoon
      icon={IconMessageCircle}
      title="Chat"
      note="Listening rooms and sharing are deferred until the music tabs are verified, so no half-wired chat ships first."
    />
  );
}
