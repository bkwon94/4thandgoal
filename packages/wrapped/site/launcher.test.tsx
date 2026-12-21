import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import "@cpc/design/ui/sheet-jsdom";
import fixture from "./fixtures/cpc-2025.json";
import { openWrapped, WrappedLauncher } from "./launcher";

const fetchSpy = () => spyOn(globalThis, "fetch").mockResolvedValue(Response.json(fixture));

beforeEach(() => window.history.replaceState(null, "", "/"));
afterEach(cleanup);

describe("WrappedLauncher", () => {
  it("fetches no deck and shows nothing with no wrapped address", async () => {
    const fetched = fetchSpy();
    render(<WrappedLauncher src="/2025/wrapped.json" avatars={{}} yourTeam={() => null} />);
    await act(() => new Promise<void>((done) => setTimeout(done, 50)));
    expect(fetched).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("loads the deck of the address, and closes it back to the home page", async () => {
    window.history.replaceState(null, "", "/?wrapped=league");
    const fetched = fetchSpy();
    render(<WrappedLauncher src="/2025/wrapped.json" avatars={{}} yourTeam={() => null} />);
    const dialog = await screen.findByRole("dialog", { name: "Wrapped: Cornerstone League 2025" });
    expect(fetched).toHaveBeenCalledWith("/2025/wrapped.json");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await act(() => new Promise<void>((done) => setTimeout(done, 50)));
    expect(dialog.isConnected).toBe(false);
    expect(window.location.search).toBe("");
  });

  it("opens the deck that openWrapped names, and closes it back to the page", async () => {
    fetchSpy();
    render(<WrappedLauncher src="/2025/wrapped.json" avatars={{}} yourTeam={() => null} />);
    act(() => openWrapped("6"));
    expect(window.location.search).toBe("?wrapped=6");
    const dialog = await screen.findByRole("dialog", { name: "Wrapped: Super Lamario Bros 2025" });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await act(() => new Promise<void>((done) => setTimeout(done, 50)));
    expect(dialog.isConnected).toBe(false);
    expect(window.location.search).toBe("");
  });
});
