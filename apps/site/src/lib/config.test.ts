/**
 * Smoke test of the config module. It checks the env defaults, the env overrides, and the values of the client build.
 * The fast check builds the cpc client first, so the client values are the values of clients/cpc/client.toml.
 */
import { afterEach, describe, expect, it } from "bun:test";
import { resetModules } from "../../test/reset-modules";
import { stubEnv } from "../../test/stubs";

afterEach(resetModules);

describe("config", () => {
  it("uses the defaults when the env is empty", async () => {
    const { apiUrl } = await import("./config");
    expect(apiUrl).toBe("https://api.4thandgoal.app");
  });

  it("reads the env when it is set", async () => {
    stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:8080");
    const { apiUrl } = await import("./config");
    expect(apiUrl).toBe("http://localhost:8080");
  });

  it("has no base path, because each client serves at the root of its own host", async () => {
    stubEnv("NEXT_PUBLIC_BASE_PATH", "/site");
    const config = await import("./config");
    expect(config).not.toHaveProperty("basePath");
  });

  it("takes the season, the finder, and the usage code from the cpc client.toml", async () => {
    const { finderOn, season, usageCode } = await import("./config");
    expect(season).toBe(2026);
    expect(finderOn).toBe(true);
    expect(usageCode).toBe("cpcfantasy");
  });

  it("aims the analyzer at the routes of the cpc client of the API", async () => {
    stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:8080");
    const { apiTarget } = await import("./config");
    expect(apiTarget).toEqual({ url: "http://localhost:8080", client: "cpc", season: 2026 });
  });

  it("gives the season of the build to the ask box and to the What-if", async () => {
    stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:8080");
    const { askTarget, simTarget } = await import("./config");
    expect(askTarget).toEqual({ url: "http://localhost:8080", client: "cpc", season: 2026 });
    expect(simTarget).toEqual({ url: "http://localhost:8080", client: "cpc", season: 2026 });
  });

  it("ignores the old env flags of the season, the finder, the waiver page, and the usage code", async () => {
    stubEnv("NEXT_PUBLIC_SEASON", "2027");
    stubEnv("NEXT_PUBLIC_FINDER", "off");
    stubEnv("NEXT_PUBLIC_USAGE_CODE", "other");
    const config = await import("./config");
    expect(config.season).toBe(2026);
    expect(config.finderOn).toBe(true);
    expect(config.usageCode).toBe("cpcfantasy");
    expect("waiverOn" in config).toBe(false);
  });
});
