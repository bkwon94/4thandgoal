/**
 * The round team avatar image, with the default avatar in its place until the image loads or when it fails. It ports the .avatar rule of the source stylesheet.
 * It is silent to a screen reader when the team name sits next to it, and it carries the name it gets when no name does.
 */
"use client";

import { AVATAR_FALLBACK } from "./images";
import { Picture, type PictureSize } from "./picture";

/* A named size maps to a size class of the theme, and a number sets the size in pixels. Picture turns the size into a class or a style.
   A spot with no team name next to the avatar passes the name, so a screen reader knows whose picture it is. */
export function Avatar({
  src,
  size = "avatar",
  // The shared avatar class list is the default, so a caller with no override renders the same markup as every plain avatar.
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
