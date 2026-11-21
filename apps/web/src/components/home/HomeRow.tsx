import type { ReactNode } from "react";

import { SectionHeading } from "./SectionHeading";

type HomeRowProps = {
  index?: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
};

export function HomeRow({ index, title, action, children }: HomeRowProps) {
  return (
    <section className="flex flex-col gap-3">
      {index ? (
        <SectionHeading index={index} title={title} meta={action} />
      ) : (
        <div className="flex items-baseline justify-between gap-2 border-b border-foreground/55 pb-1.5">
          <h2 className="truncate font-display text-[21px] leading-none tracking-[-0.01em]">
            {title}
          </h2>
          {action}
        </div>
      )}

      <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </section>
  );
}
