import { SettingsTabs } from "@/components/settings/SettingsTabs";

/** Every settings screen carries the same contents rail. */
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:items-start lg:gap-12">
      <SettingsTabs />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
