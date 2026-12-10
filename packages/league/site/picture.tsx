/**
 * The round picture that the avatar and the headshot share: the image, and a default image in its place until the image loads.
 * It calls the avatar wrapper of the design package, so a failed image keeps the default image with no error handler.
 */
"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@cpc/design/ui/avatar";

/* A named size maps to a size class of the theme. A number sets the width and the height in pixels, for a size that comes from a layout table.
   With no size, the className carries the size. */
const SIZES = {
  avatar: "size-avatar",
  headshot: "size-headshot",
  ring: "size-ring-avatar",
} as const;

export type PictureSize = keyof typeof SIZES | number;

/* The root takes no box of its own, so the image and the default image each sit in the layout of the parent, and only the size and the className of the image set its box.
   With no name, a name sits next to the picture, so the whole picture is hidden from a screen reader.
   With a name, the image and the default image each carry it as their alt text.
   The size class comes first and the className follows. A plain join keeps each class list exactly as the caller gives it, because cn can merge or drop a name it does not know. */
export function Picture({
  src,
  fallback,
  name,
  size,
  className,
  loading,
  fetchPriority,
}: {
  src: string;
  fallback: string;
  name?: string;
  size?: PictureSize;
  className?: string;
  loading?: "lazy";
  fetchPriority?: "high";
}) {
  const alt = name ?? "";
  const style = typeof size === "number" ? { width: size, height: size } : undefined;
  const classes =
    typeof size === "string" ? [SIZES[size], className].filter(Boolean).join(" ") : className;
  return (
    <Avatar className="contents" aria-hidden={name ? undefined : true}>
      <AvatarImage
        src={src}
        alt={alt}
        loading={loading}
        fetchPriority={fetchPriority}
        style={style}
        className={classes}
      />
      <AvatarFallback className="contents">
        <img src={fallback} alt={alt} loading={loading} style={style} className={classes} />
      </AvatarFallback>
    </Avatar>
  );
}
