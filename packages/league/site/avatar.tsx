"use client";

import { AVATAR_FALLBACK } from "./images";
import { Picture, type PictureSize } from "./picture";

export function Avatar({
  src,
  size = "avatar",
  className = "flex-none rounded-full bg-card object-cover",
  name,
}: {
  src: string;
  size?: PictureSize;
  className?: string;
  name?: string;
}) {
  return (
    <Picture src={src} fallback={AVATAR_FALLBACK} name={name} size={size} className={className} />
  );
}
