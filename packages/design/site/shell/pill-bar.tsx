import { cn } from "../lib/utils";
import type { NavItem } from "./nav";

type PillBarProps = {
  items: NavItem[];
  current?: string;
  className?: string;
};

export function PillBar({ items, current, className }: PillBarProps) {
  return (
    <nav
      aria-label="Site menu"
      className={cn("gap-sp-1 desktop:flex hidden items-center overflow-x-auto", className)}
    >
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          aria-current={item.href === current ? "page" : undefined}
          className="press min-h-touch rounded-pill px-sp-4 text-meta text-ink-2 hover-fine:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink inline-flex flex-none items-center font-semibold whitespace-nowrap no-underline"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
