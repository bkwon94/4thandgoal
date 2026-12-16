/**
 * The round photo frame of a headshot or a team avatar: the photo on a ground of the brand glow, cropped at the shoulders.
 * With no image, the frame shows the initials of the name, so a missing photo leaves no hole.
 * Use it when: a headshot or a team avatar needs a round frame.
 * Do not use it when: the image is art and not a person or a team.
 */
import { cn } from "../lib/utils";

const SIZES = {
  sm: "size-avatar text-meta",
  md: "size-photo text-meta",
  lg: "size-headshot text-stat",
} as const;

type PhotoFrameProps = {
  src: string | null;
  name: string;
  size?: keyof typeof SIZES;
  decorative?: boolean;
  className?: string;
};

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export function PhotoFrame({
  src,
  name,
  size = "md",
  decorative = false,
  className,
}: PhotoFrameProps) {
  const frame = cn(
    "shadow-orb relative inline-flex flex-none overflow-hidden rounded-full",
    SIZES[size],
    className,
  );
  if (src === null) {
    return (
      <span
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : name}
        aria-hidden={decorative ? true : undefined}
        className={cn(frame, "bg-raised text-ink items-center justify-center font-mono font-bold")}
      >
        {initialsOf(name)}
      </span>
    );
  }
  return (
    <span className={cn(frame, "photo-ground items-end justify-center")}>
      <img
        src={src}
        alt={decorative ? "" : name}
        loading="lazy"
        className="size-full object-cover object-top"
      />
    </span>
  );
}
