/**
 * The player headshot image, with the default headshot in its place until the image loads or when it fails. It ports the .headshot rule of the source stylesheet.
 * It is silent to a screen reader when the player name sits next to it, and it carries the name it gets when no name does.
 */
"use client";

import { HEADSHOT_FALLBACK } from "./images";
import { Picture } from "./picture";

/* A className sets the shape and the layout.
   A headshot below the fold passes lazy. The top story's cutout passes priority, so the browser fetches the biggest image of the first view first.
   A defense id has no CDN image, so the default headshot stays in its place.
   The one named size is the avatar size. A number sets the size in pixels. With no size, the className carries the size. */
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
