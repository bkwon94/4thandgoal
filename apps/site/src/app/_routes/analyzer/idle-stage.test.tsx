import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import "@cpc/design/ui/sheet-jsdom";
import { apiTarget } from "@cpc/analyzer/lib/fixtures/api";
import type { Team } from "@cpc/analyzer/lib/api";
import { teamsResponseSchema } from "@cpc/analyzer/lib/schemas/api";
import { rawTeams } from "@/fixtures/raw-teams";
import { pickPlayers, pickTeam } from "@cpc/analyzer/form/form-steps";
import { TradeForm } from "@cpc/analyzer/form/trade-form";

const TEAMS: Team[] = teamsResponseSchema.parse({
  teams: rawTeams("cpc").filter((team) => [6, 12].includes(team.roster_id)),
}).teams;

const teamName = (rosterId: number) => TEAMS.find((team) => team.roster_id === rosterId)!.team;
const SIX = teamName(6);
const TWELVE = teamName(12);

beforeEach(() => {
  render(
    <TradeForm
      teams={TEAMS}
      target={apiTarget}
      finderOn={false}
      passphrase="localtest"
      onUnauthorized={() => {}}
    />,
  );
});

afterEach(() => cleanup());

describe("the idle stage", () => {
  it("draws the ground of the title hero as the mesh, in the art layer of the hero", () => {
    const hero = screen.getByRole("region", { name: "Trade Analyzer" });
    const art = hero.querySelector("[data-hero-art='texture']")!;
    expect(art.querySelector("canvas[data-hero-mesh]")).not.toBeNull();
    expect(art.classList.contains("hero-texture")).toBe(false);
  });

  it("shows no player on the stage of an empty Stack", () => {
    const hero = screen.getByRole("region", { name: "Trade Analyzer" });
    expect(hero.querySelector("[data-hero-slot=feature]")).toBeNull();
  });

  it("counts Kenneth Walker III in the row of roster 12 after the add, with no headshot on the stage (AT-2)", async () => {
    await pickTeam("Your Team", SIX);
    await pickTeam("Team Two", TWELVE);
    await pickPlayers("Team Two", SIX, "Kenneth Walker III");
    const hero = screen.getByRole("region", { name: "Trade Analyzer" });
    const stage = hero.querySelector("[data-hero-slot=feature]") as HTMLElement;
    const row = (team: string) =>
      within(stage).getByText(team, { exact: true }).closest("li") as HTMLElement;
    expect(within(row(TWELVE)).getByText("1 player")).toBeTruthy();
    expect(row(SIX).querySelector("[data-stage-empty]")).not.toBeNull();
    expect(within(stage).queryByText("Kenneth Walker III")).toBeNull();
    expect(stage.querySelector("[title]")).toBeNull();
  });
});
