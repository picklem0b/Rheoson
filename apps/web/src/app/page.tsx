import { IconHome } from "@tabler/icons-react";

import { ComingSoon } from "@/components/ComingSoon";

export default function HomePage() {
  return (
    <ComingSoon
      icon={IconHome}
      title="Home"
      note="Recent plays, made-for-you rows and quick picks land here next. This tab is not built yet."
    />
  );
}
