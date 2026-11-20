import type { ReactNode } from "react";

type HomeRowProps = {
  title: string;
  action?: ReactNode;
  children: ReactNode;
};

export function HomeRow({ title, action, children }: HomeRowProps) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <h2 className="truncate text-[15px] font-semibold tracking-tight">{title}</h2>
        {action}
      </div>

      <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </section>
  );
}
