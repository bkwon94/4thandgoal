import { it } from "bun:test";

it("writes a global and an env value", () => {
  globalThis.fetch = (() => Promise.reject(new Error("down"))) as typeof fetch;
  process.env.TZ = "UTC";
  delete (window as unknown as Record<string, unknown>).goatcounter;
});
