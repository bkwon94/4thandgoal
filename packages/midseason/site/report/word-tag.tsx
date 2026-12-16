import type { ReactNode } from "react";
import { cn } from "@cpc/design/lib/utils";

export type TagTone = "mute" | "accent";

export function WordTag({
  children,
  tone = "mute",
  className,
}: {
  children: ReactNode;
  tone?: TagTone;
  className?: string;
}) {
  return (
    <span
      data-tag={tone}
      className={cn(
        "ml-sp-2 text-meta tracking-caps inline-block align-baseline font-mono font-bold whitespace-nowrap uppercase",
        tone === "accent" ? "text-accent-ink" : "text-mute",
        className,
      )}
    >
      {children}
    </span>
  );
}
