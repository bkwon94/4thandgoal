/**
 * The round team avatar image, with the default avatar in its place until the image loads or when it fails. It ports the .avatar rule of the source stylesheet.
 * It is silent to a screen reader when the team name sits next to it, and it carries the name it gets when no name does.
 */
"use client";

import { AVATAR_FALLBACK } from "./images";
import { Picture } from "./picture";

/* A named size maps to a size class of the theme. A number sets the width and the height in pixels, for a size that comes from a layout table. */
const SIZES = {
  avatar: "size-avatar",
  headshot: "size-headshot",
  ring: "size-ring-avatar",
} as const;

/* The size class comes first and the className follows. A plain join keeps each class list exactly as the caller gives it, because cn can merge or drop a name it does not know.
   A spot with no team name next to the avatar passes the name, so a screen reader knows whose picture it is. */
export function Avatar({
  src,
  size = "avatar",
  // The shared avatar class list is the default, so a caller with no override renders the same markup as every plain avatar.
  className = "flex-none rounded-full bg-card object-cover",
  name,
}: {
  src: string;
  size?: keyof typeof SIZES | number;
  className?: string;
  name?: string;
}) {
  const named = typeof size === "string";
  return (
    <Picture
      src={src}
      fallback={AVATAR_FALLBACK}
      name={name}
      style={named ? undefined : { width: size, height: size }}
      className={named ? `${SIZES[size]} ${className}` : className}
    />
  );
}
