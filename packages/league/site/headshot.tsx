/**
 * The player headshot image, with the default headshot in its place until the image loads or when it fails. It ports the .headshot rule of the source stylesheet.
 * It is silent to a screen reader when the player name sits next to it, and it carries the name it gets when no name does.
 */
"use client";

import { HEADSHOT_FALLBACK } from "./images";
import { Picture } from "./picture";

/* A named size maps to a size class of the theme. A number sets the width and the height in pixels, for a size that comes from a layout table.
   With no size, the className carries the size. */
const SIZES = { avatar: "size-avatar" } as const;

/* A className sets the shape and the layout.
   A headshot below the fold passes lazy. The top story's cutout passes priority, so the browser fetches the biggest image of the first view first.
   A defense id has no CDN image, so the default headshot stays in its place.
   The size class comes first and the className follows. A plain join keeps each class list exactly as the caller gives it, because cn can merge or drop a name it does not know. */
export function Headshot({
  src,
  size,
  lazy,
  priority,
  className,
  name,
}: {
  src: string;
  size?: keyof typeof SIZES | number;
  lazy?: boolean;
  priority?: boolean;
  className?: string;
  name?: string;
}) {
  const named = typeof size === "string";
  const sized = typeof size === "number";
  return (
    <Picture
      src={src}
      fallback={HEADSHOT_FALLBACK}
      name={name}
      loading={lazy ? "lazy" : undefined}
      fetchPriority={priority ? "high" : undefined}
      style={sized ? { width: size, height: size } : undefined}
      className={named ? [SIZES[size], className].filter(Boolean).join(" ") : className}
    />
  );
}
