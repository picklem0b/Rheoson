import { BottomNav } from "./BottomNav";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <TopBar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-3 pt-4 pb-32">{children}</main>
      <BottomNav />
    </div>
  );
}
