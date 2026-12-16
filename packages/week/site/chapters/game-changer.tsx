import { gap, num } from "@cpc/design/format/format";
import { Card } from "@cpc/design/parts/card";
import { PhotoFrame } from "@cpc/design/parts/photo-frame";
import { Tile } from "@cpc/design/parts/tile";
import type { GameChanger as GameChangerData, HeadshotMap } from "../schema/week-types";
import { photoOf } from "../parts/photo";
import { WeekChapter } from "../parts/week-chapter";
import { textId } from "@cpc/design/lib/stable-id";

const DASH = "—";

export function GameChanger({
  gameChanger,
  headshots,
  blurb,
}: {
  gameChanger: GameChangerData;
  headshots: HeadshotMap;
  blurb?: string;
}) {
  const line = gameChanger.award.line;
  const tiles = [
    { label: "Scored", value: num(line.points) },
    { label: "Projected", value: line.projection === null ? DASH : num(line.projection) },
    { label: "Over", value: line.projection === null ? DASH : gap(line.points - line.projection) },
  ];
  return (
    <WeekChapter id="game-changer" title="Game Changer">
      <Card className="gap-sp-4 flex flex-col">
        <div className="gap-sp-4 flex items-center">
          <PhotoFrame src={photoOf(headshots, line.player_id)} name={line.name} size="lg" />
          <div className="min-w-0">
            <div className="text-lead leading-tight font-bold">{line.name}</div>
            <div className="mt-sp-1 text-meta text-mute leading-tight">
              {[line.position, line.nfl_team, gameChanger.team].filter(Boolean).join(" · ")}
            </div>
          </div>
        </div>
        <ul className="gap-sp-2 m-0 flex list-none flex-wrap p-0">
          {tiles.map((tile) => (
            <li key={tile.label} className="flex-1">
              <Tile label={tile.label} value={tile.value} className="h-full" />
            </li>
          ))}
        </ul>
        {blurb && (
          <p
            className="max-w-measure text-lead leading-body text-ink-2 m-0"
            {...textId("blurb", blurb)}
          >
            {blurb}
          </p>
        )}
      </Card>
    </WeekChapter>
  );
}
