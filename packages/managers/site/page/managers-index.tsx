import { avatarSrc } from "@cpc/league/images";
import { Rise } from "@cpc/design/parts/rise";
import { record } from "@cpc/design/format/format";
import type { Manager, Managers } from "../schema/manager-types";
import { managerHrefFrom } from "@cpc/league/hrefs";
import { type IndexRow, IndexList } from "./index-list";
import { type FinalSeed, type FinalSeeds, raceGroup } from "./race-group";

function factsOf(manager: Manager, final: FinalSeed | undefined): string {
  const race = final
    ? `Seed ${final.seed}`
    : manager.odds
      ? `${manager.odds.playoff}% playoff`
      : null;
  return [
    record(manager.wins, manager.losses),
    manager.rank !== null ? `Power #${manager.rank}` : null,
    race,
  ]
    .filter((fact): fact is string => fact !== null)
    .join(" · ");
}

function byPowerRank(a: Manager, b: Manager): number {
  return (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.standing - b.standing;
}

export function indexRows(
  managers: Managers,
  avatars: Readonly<Record<string, string>>,
  managersHref: string,
  seeds: FinalSeeds | null = null,
): IndexRow[] {
  return [...managers.managers].sort(byPowerRank).map((manager, i) => {
    const final = seeds?.[manager.roster_id];
    return {
      id: manager.roster_id,
      place: i + 1,
      name: manager.team.name,
      avatar: avatarSrc(avatars, manager.roster_id),
      href: managerHrefFrom(managersHref, manager.roster_id),
      odds: seeds ? null : (manager.odds?.playoff ?? null),
      seed: final?.seed ?? null,
      group: seeds ? (final?.playoffs ? "in" : "out") : raceGroup(manager.odds),
      facts: factsOf(manager, final),
      grade: manager.grade,
    };
  });
}

export function ManagersIndex({
  managers,
  avatars,
  managersHref,
  seeds = null,
}: {
  managers: Managers;
  avatars: Readonly<Record<string, string>>;
  managersHref: string;
  seeds?: FinalSeeds | null;
}) {
  return (
    <div className="px-gutter py-sp-6 tablet:px-0">
      <Rise step={0}>
        <h1 className="text-headline m-0 leading-tight font-bold">Managers</h1>
        <div className="mt-sp-2 text-meta text-mute font-mono leading-tight font-bold tracking-wide uppercase">
          {`${managers.managers.length} teams · through week ${managers.through}`}
        </div>
      </Rise>
      <div className="mt-sp-4">
        <IndexList
          rows={indexRows(managers, avatars, managersHref, seeds)}
          teams={managers.managers.length}
          final={seeds !== null}
        />
      </div>
    </div>
  );
}
