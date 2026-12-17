import { count, oneDecimal } from "@cpc/design/format/format";
import type { Manager } from "../schema/manager-types";
import { PlayerChapter } from "./player-chapter";
import { playerMetaLine } from "./player-row";

export function BestAdds({ manager }: { manager: Manager }) {
  const items = manager.best_adds.map((add) => ({
    player: add,
    meta: playerMetaLine(add, `Added week ${add.week}`, count(add.games, "game", "games")),
    points: add.points,
    under: `${oneDecimal(add.projection)} proj`,
  }));
  return <PlayerChapter id="best-adds" title="Best Adds" empty="No adds yet." items={items} />;
}
