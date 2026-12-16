import { Reveal } from "@cpc/design/parts/reveal";
import { Chapter } from "@cpc/design/parts/chapter";
import { Label } from "@cpc/design/parts/label";
import { Tile } from "@cpc/design/parts/tile";
import { ordinal } from "@cpc/design/format/format";
import { stagger } from "@cpc/design/lib/motion";
import type { ManagerGrade, Manager } from "../schema/manager-types";
import { PART_NAMES } from "./part-names";
import { stableId, stableKey } from "@cpc/design/lib/stable-id";

function SlotTiles({ grade, teams }: { grade: ManagerGrade; teams: number }) {
  return (
    <ul
      aria-label="Slot Ranks"
      className="gap-sp-2 tablet:grid-cols-4 m-0 grid list-none grid-cols-2 p-0"
    >
      {grade.slots.map((slot, i) => (
        <li key={slot.position}>
          <Reveal delay={stagger(i)} className="h-full">
            <Tile
              label={slot.position}
              value={ordinal(slot.rank)}
              note={`of ${teams} · ${slot.depth}`}
              stable={stableKey("roster-slot", slot.position)}
              className="h-full"
            />
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

function GradeParts({ grade, teams }: { grade: ManagerGrade; teams: number }) {
  return (
    <ol aria-label="Grade Parts" className="mt-sp-5 m-0 flex list-none flex-col p-0 tabular-nums">
      {grade.parts.map((part) => (
        <li
          key={part.key}
          className="gap-sp-3 border-rule py-sp-2 flex items-baseline justify-between border-t first:border-t-0"
          {...stableId("roster-part", part.key)}
        >
          <span className="text-body text-ink-2">{PART_NAMES[part.key]}</span>
          <span className="text-body text-ink font-mono font-bold">
            {ordinal(part.rank)}
            <span className="text-meta text-mute font-normal">{` of ${teams}`}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Roster({ manager, teams }: { manager: Manager; teams: number }) {
  return (
    <Chapter reveal id="roster">
      <Label heading className="text-meta">
        Roster
      </Label>
      {manager.grade ? (
        <>
          <SlotTiles grade={manager.grade} teams={teams} />
          <GradeParts grade={manager.grade} teams={teams} />
        </>
      ) : (
        <div className="text-body text-mute m-0">No grade yet.</div>
      )}
    </Chapter>
  );
}
