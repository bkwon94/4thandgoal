import { readFileSync } from "node:fs";
import { join } from "node:path";
import { StrictMode } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { stubGlobal } from "../../../test/stubs";
import { PersonalAnswerLive } from "./personal-answer";

const TARGET = { url: "https://api.test", client: "cpc", season: 2026 };
const BODY = { topic: "weak_spots" as const, roster_id: 3, team: null };
const fetchStub = mock();

const fixture = (name: string) =>
  readFileSync(join(__dirname, "..", "..", "fixtures", "personal-answer", name), "utf8");

function sse(body: string): Response {
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
  });
}

function renderCard() {
  const ends = { onDone: mock(), onMiss: mock(), onCap: mock(), onError: mock() };
  render(
    <StrictMode>
      <PersonalAnswerLive
        name="Weak spots"
        href={null}
        avatars={{}}
        target={TARGET}
        passphrase="cornerstone-test"
        body={BODY}
        {...ends}
      />
    </StrictMode>,
  );
  return ends;
}

beforeEach(() => {
  fetchStub.mockReset();
  stubGlobal("fetch", fetchStub);
});

afterEach(() => {
  cleanup();
});

describe("the live card of a personal Topic", () => {
  it("sends one request and ends in the checked Answer in strict mode", async () => {
    fetchStub.mockImplementation(async () => sse(fixture("weak-spots-kept.sse")));
    const ends = renderCard();
    await waitFor(() => expect(ends.onDone).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(String(fetchStub.mock.calls[0][0])).toBe("https://api.test/clients/cpc/personal");
    expect(JSON.parse(String(fetchStub.mock.calls[0][1].body))).toMatchObject({
      ...BODY,
      season: 2026,
    });
    expect(ends.onError).not.toHaveBeenCalled();
  });

  it("ends in the error line when the stream closes with no Answer", async () => {
    fetchStub.mockImplementation(async () => sse(""));
    const ends = renderCard();
    await waitFor(() => expect(ends.onError).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(ends.onDone).not.toHaveBeenCalled();
  });
});
