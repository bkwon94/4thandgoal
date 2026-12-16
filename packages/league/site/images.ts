export const AVATAR_FALLBACK = "/images/avatar-default.svg";

export function avatarSrc(avatars: Readonly<Record<string, string>>, rosterId: number): string {
  return avatars[String(rosterId)] ?? AVATAR_FALLBACK;
}

export const HEADSHOT_FALLBACK = "/images/headshot-default.svg";

export function sleeperHeadshot(playerId: string): string {
  return `https://sleepercdn.com/content/nfl/players/${playerId}.jpg`;
}

export function headshotSrc(headshots: Readonly<Record<string, string>>, playerId: string): string {
  return headshots[playerId] ?? HEADSHOT_FALLBACK;
}
