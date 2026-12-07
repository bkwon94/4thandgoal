/**
 * The round picture that the avatar and the headshot share: the image, and a default image in its place until the image loads.
 * It calls the avatar wrapper of the design package, so a failed image keeps the default image with no error handler.
 */
"use client";

import type { CSSProperties } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@cpc/design/ui/avatar";

/* The root takes no box of its own, so the image and the default image each sit in the layout of the parent, and only the size and the className of the image set its box.
   With no name, a name sits next to the picture, so the whole picture is hidden from a screen reader.
   With a name, the image and the default image each carry it as their alt text. */
export function Picture({
  src,
  fallback,
  name,
  style,
  className,
  loading,
  fetchPriority,
}: {
  src: string;
  fallback: string;
  name?: string;
  style?: CSSProperties;
  className?: string;
  loading?: "lazy";
  fetchPriority?: "high";
}) {
  const alt = name ?? "";
  return (
    <Avatar className="contents" aria-hidden={name ? undefined : true}>
      <AvatarImage
        src={src}
        alt={alt}
        loading={loading}
        fetchPriority={fetchPriority}
        style={style}
        className={className}
      />
      <AvatarFallback className="contents">
        <img src={fallback} alt={alt} loading={loading} style={style} className={className} />
      </AvatarFallback>
    </Avatar>
  );
}
