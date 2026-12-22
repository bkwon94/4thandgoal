export function yourWrappedLabel(season: number | string): string {
  return `Your ${season} Fantasy Season Wrapped`;
}

export function leagueWrappedLabel(season: number | string, leagueName: string): string {
  return `${season} ${leagueName.trim()} Wrapped`;
}
