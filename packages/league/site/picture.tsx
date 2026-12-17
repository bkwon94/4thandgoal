"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@cpc/design/ui/avatar";

const SIZES = {
  avatar: "size-avatar",
  headshot: "size-headshot",
  ring: "size-ring-avatar",
} as const;

export type PictureSize = keyof typeof SIZES | number;

// WARNING: cn runs tailwind-merge, which can drop a class name it does not know, so the classes join plainly here.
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
