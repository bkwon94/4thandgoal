import { describe, expect, it } from "bun:test";
import {
  brandCss,
  colorsOf,
  contrastRatio,
  setsOf,
  statusPairsOf,
  textPairsOf,
  type BrandFile,
  type ColorSet,
  type WrappedPalette,
  WRAPPED_TONES,
  wrappedPairsOf,
} from "./brand";

const LIGHT: ColorSet = {
  accent: "#1d4ed8",
  band: "#0b1020",
  page: "#ffffff",
  card: "#eef1f6",
  raised: "#e2e6ee",
  text: "#111111",
  muted: "#555555",
  grid: "#161c30",
};

const DARK: ColorSet = {
  accent: "#2f6fe4",
  band: "#0b1020",
  page: "#0b1020",
  card: "#151b2e",
  raised: "#1d2540",
  text: "#f2f4f8",
  muted: "#a3acbf",
  grid: "#161c30",
};

const WRAPPED: WrappedPalette = {
  ink: "#101010",
  raised: "#222222",
  paper: "#f5f0e6",
  muted: "#a8a29a",
  brand: [{ fill: "#1d4ed8", tint: "#a9b6ff" }],
  extras: [
    { fill: "#f2c14e", tint: "#f2c14e" },
    { fill: "#b91c1c", tint: "#fca5a5" },
    { fill: "#0f766e", tint: "#5eead4" },
  ],
};

function brand(sets: Partial<BrandFile> = {}): BrandFile {
  return { light: LIGHT, dark: DARK, wrapped: WRAPPED, ...sets };
}

function rule(css: string, selector: string): string | undefined {
  const start = css.indexOf(`${selector} {`);
  return start < 0 ? undefined : css.slice(start, css.indexOf("}", start));
}

function declared(
  css: string,
  block: "@theme static" | ".dark",
  token: string,
): string | undefined {
  const start = css.indexOf(`${block} {`);
  if (start < 0) return undefined;
  const body = css.slice(start, css.indexOf("}", start));
  return body.match(new RegExp(`--${token}: ([^;]+);`))?.[1];
}

const css = (file: BrandFile) => brandCss(file, { source: "clients/test/brand.toml" });

describe("the derived roles", () => {
  it("take the formula of the design package when the brand gives no override", () => {
    const text = css(brand());
    expect(declared(text, "@theme static", "color-ink-2")).toBe(
      "color-mix(in srgb, var(--color-ink) 85%, var(--color-page))",
    );
    expect(declared(text, "@theme static", "color-accent-ink")).toBe("var(--color-accent)");
    expect(declared(text, "@theme static", "color-card-band")).toBe("var(--color-band)");
    expect(declared(text, "@theme static", "color-on-dark-2")).toBe(
      "color-mix(in srgb, var(--color-on-dark) 80%, var(--color-band))",
    );
  });

  it("take the light page as the on-dark text in both sets", () => {
    expect(declared(css(brand()), "@theme static", "color-on-dark")).toBe("#ffffff");
    expect(declared(css(brand()), ".dark", "color-on-dark")).toBe("#ffffff");
  });

  it("take the override of the brand, as a hex or as a mix", () => {
    const light: ColorSet = {
      ...LIGHT,
      derived: { rule: "#dddddd", divider: { mix: "accent", percent: 15, over: "card" } },
    };
    const text = css(brand({ light }));
    expect(declared(text, "@theme static", "color-rule")).toBe("#dddddd");
    expect(declared(text, "@theme static", "color-divider")).toBe(
      "color-mix(in srgb, var(--color-accent) 15%, var(--color-card))",
    );
  });

  it("mix in srgb as the browser does", () => {
    const colors = colorsOf(brand(), "light");
    expect(colors.ink_2.slice(0, 3).map((c) => Math.round(c * 255 * 10) / 10)).toEqual([
      52.7, 52.7, 52.7,
    ]);
  });
});

describe("the sets of a brand", () => {
  it("paints the light set in @theme and the dark set under .dark, so each dark: variant stays (ADR 0007)", () => {
    const file = brand();
    expect(setsOf(file)).toEqual(["light", "dark"]);
    expect(declared(css(file), "@theme static", "color-page")).toBe("#ffffff");
    expect(declared(css(file), ".dark", "color-page")).toBe("#0b1020");
  });

  it("writes the raised surface and the grid lines of the look in each set", () => {
    expect(declared(css(brand()), "@theme static", "color-raised")).toBe("#e2e6ee");
    expect(declared(css(brand()), ".dark", "color-raised")).toBe("#1d2540");
    expect(declared(css(brand()), ".dark", "color-grid")).toBe("#161c30");
  });

  it("writes no font and no radius, because the look owns them", () => {
    expect(css(brand())).not.toMatch(/--(font|radius)-|@font-face/);
  });
});

describe("the status tints of The Race", () => {
  it("writes the green tint of Clinched and the red tint of Out in each set, the same for every brand", () => {
    for (const block of ["@theme static", ".dark"] as const) {
      for (const token of ["in-tint", "in-ink", "out-tint", "out-ink"]) {
        expect(declared(css(brand()), block, `color-status-${token}`)).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    const other = brand({ light: { ...LIGHT, accent: "#b8342a" } });
    expect(declared(css(other), "@theme static", "color-status-in-tint")).toBe(
      declared(css(brand()), "@theme static", "color-status-in-tint"),
    );
    expect(declared(css(brand()), ".dark", "color-status-out-ink")).not.toBe(
      declared(css(brand()), "@theme static", "color-status-out-ink"),
    );
  });

  it("gives each pill text 4.5 to 1 or more on its own tint in each set", () => {
    for (const name of ["light", "dark"] as const) {
      const pairs = statusPairsOf(name);
      expect(pairs).toHaveLength(2);
      for (const pair of pairs) {
        console.log(
          `status pill ${name}: ${pair.text} on ${pair.surface} ${pair.ratio.toFixed(2)} to 1`,
        );
        expect(pair.ratio).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("the Wrapped palette", () => {
  it("writes the ground, the raised surface, the text, and the muted text of the deck", () => {
    const deck = rule(css(brand()), ".wr-player");
    expect(deck).toContain("--wr-ink: #101010;");
    expect(deck).toContain("--wr-raised: #222222;");
    expect(deck).toContain("--wr-paper: #f5f0e6;");
    expect(deck).toContain("--wr-muted: #a8a29a;");
  });

  it("gives each tone the brand colors first, then the 3 extra colors, then starts again", () => {
    const fills = Array.from(
      { length: WRAPPED_TONES },
      (_, tone) =>
        rule(css(brand()), `.wr-card[data-tone="${tone}"]`)?.match(/--fill: (#[0-9a-f]+);/)?.[1],
    );
    expect(fills.slice(0, 5)).toEqual(["#1d4ed8", "#f2c14e", "#b91c1c", "#0f766e", "#1d4ed8"]);
    const two = { ...WRAPPED, brand: [...WRAPPED.brand, { fill: "#c2410c", tint: "#fb923c" }] };
    const second = rule(css(brand({ wrapped: two })), '.wr-card[data-tone="1"]');
    expect(second).toContain("--fill: #c2410c;");
    expect(second).toContain("--tint: #fb923c;");
  });

  it("puts the paper or the ink on each fill, the one with more contrast", () => {
    const text = css(brand());
    expect(rule(text, '.wr-card[data-tone="0"]')).toContain("--on: #f5f0e6;");
    expect(rule(text, '.wr-card[data-tone="1"]')).toContain("--on: #101010;");
  });

  it("lists each text pair of the deck, and finds one under 4.5 to 1", () => {
    const lines = wrappedPairsOf(WRAPPED).map((pair) => `${pair.text} on ${pair.surface}`);
    expect(lines).toContain("paper on ink");
    expect(lines).toContain("muted on raised");
    expect(lines).toContain("tint #fca5a5 on ink");
    expect(lines).toContain("on on fill #f2c14e");
    const pale = { ...WRAPPED, muted: "#444444" };
    const failed = wrappedPairsOf(pale).filter((pair) => pair.ratio < 4.5);
    expect(failed.map((pair) => `${pair.text} on ${pair.surface}`)).toEqual([
      "muted on ink",
      "muted on raised",
    ]);
  });
});

describe("the contrast", () => {
  it("gives 21 for black on white and 1 for one color on itself", () => {
    expect(contrastRatio([0, 0, 0, 1], [1, 1, 1, 1])).toBeCloseTo(21, 5);
    expect(contrastRatio([0.5, 0.5, 0.5, 1], [0.5, 0.5, 0.5, 1])).toBe(1);
  });

  it("finds a text pair under 4.5 to 1", () => {
    const pale: ColorSet = { ...LIGHT, muted: "#bbbbbb" };
    const failed = textPairsOf(brand({ light: pale }), "light").filter((pair) => pair.ratio < 4.5);
    expect(failed.map((pair) => `${pair.text} on ${pair.surface}`)).toContain("muted on page");
  });
});
