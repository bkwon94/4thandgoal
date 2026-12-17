"use client";

import { HEADSHOT_FALLBACK } from "./images";
import { Picture } from "./picture";

export function Headshot({
  src,
  size,
  lazy,
  priority,
  className,
  name,
}: {
  src: string;
  size?: "avatar" | number;
  lazy?: boolean;
  priority?: boolean;
  className?: string;
  name?: string;
}) {
  return (
    <Picture
      src={src}
      fallback={HEADSHOT_FALLBACK}
      name={name}
      loading={lazy ? "lazy" : undefined}
      fetchPriority={priority ? "high" : undefined}
      size={size}
      className={className}
    />
  );
}
