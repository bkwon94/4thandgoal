import { fireEvent, screen, waitFor, within } from "@testing-library/react";

export type SideTitle = "Your Team" | "Team Two" | "Team Three" | "Team Four";

export const slot = (side: SideTitle) =>
  screen.getByRole("button", {
    name: new RegExp(`^(Pick ${side}|${side}: )`),
  }) as HTMLButtonElement;

export const addPlayer = (side: SideTitle) =>
  screen.getByRole("button", { name: `Add a player ${side} gets` }) as HTMLButtonElement;

export async function chooseTeam(team: string) {
  const picker = await screen.findByRole("dialog", { name: /^Pick / });
  fireEvent.click(within(picker).getByRole("button", { name: new RegExp(team) }));
  await waitFor(() => {
    if (picker.isConnected) throw new Error("The picker is still open.");
  });
}

export async function pickTeam(side: SideTitle, team: string) {
  fireEvent.click(slot(side));
  await chooseTeam(team);
}

export async function pickPlayers(side: SideTitle, from: string, ...names: string[]) {
  fireEvent.click(addPlayer(side));
  const open = await screen.findByRole("dialog", { name: `${side} gets` });
  fireEvent.click(within(open).getByRole("tab", { name: from }));
  for (const name of names)
    fireEvent.click(within(open).getByRole("checkbox", { name: new RegExp(name) }));
  fireEvent.click(within(open).getByRole("button", { name: /^Done/ }));
  await waitFor(() => {
    if (open.isConnected) throw new Error("The sheet is still open.");
  });
}

export type TwoTeamTrade = { mine: string; other: string; mineGets: string; otherGets: string };

export async function pickTrade({ mine, other, mineGets, otherGets }: TwoTeamTrade) {
  await pickTeam("Your Team", mine);
  await pickTeam("Team Two", other);
  await pickPlayers("Your Team", other, mineGets);
  await pickPlayers("Team Two", mine, otherGets);
}
