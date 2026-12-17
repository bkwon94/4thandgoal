import type { LucideIcon } from "lucide-react";

export function HomeTile({
  href,
  icon: Icon,
  name,
  line,
}: {
  href: string;
  icon: LucideIcon;
  name: string;
  line: string;
}) {
  return (
    <a
      href={href}
      className="press group gap-sp-3 rounded-card border-rule bg-card p-sp-4 text-ink flex h-full min-w-0 flex-col border no-underline"
    >
      <span className="size-touch rounded-tile border-rule bg-raised text-accent-ink inline-flex items-center justify-center border">
        <Icon aria-hidden className="size-sp-5" />
      </span>
      <b className="text-lead group-hover:text-accent-ink leading-tight">{name}</b>
      <span className="text-meta leading-body text-mute">{line}</span>
    </a>
  );
}
