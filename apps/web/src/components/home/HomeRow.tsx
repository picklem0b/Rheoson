import type { ReactNode } from "react";

import { SectionHeading } from "./SectionHeading";

type HomeRowProps = {
  title: string;
  action?: ReactNode;
  children: ReactNode;
};

export function HomeRow({ title, action, children }: HomeRowProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title={title} meta={action} />

      <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </section>
  );
}
