const BASE_ROLES = ["accent", "band", "page", "card", "raised", "text", "muted", "grid"] as const;
type BaseRole = (typeof BASE_ROLES)[number];

const DERIVED_ROLES = [
  "accent_text",
  "accent_ink",
  "accent_glow",
  "card_band",
  "ink_2",
  "rule",
  "divider",
  "bar_off",
  "on_dark",
  "on_dark_2",
  "on_dark_muted",
  "rule_dark",
  "chip_dark",
] as const;
type DerivedRole = (typeof DERIVED_ROLES)[number];
export type Role = BaseRole | DerivedRole;

const SETS = ["light", "dark"] as const;
export type SetName = (typeof SETS)[number];

type Hex = string;

type Mix = { mix: Role; percent: number; over: Role | "transparent" };

type Formula = Hex | { role: Role } | Mix;

export type ColorSet = Record<BaseRole, Hex> & {
  derived?: Partial<Record<DerivedRole, Hex | Mix>>;
};

type WrappedColor = { fill: Hex; tint: Hex };

export type WrappedPalette = {
  league: string;
  ink: Hex;
  raised: Hex;
  paper: Hex;
  muted: Hex;
  brand: WrappedColor[];
  extras: WrappedColor[];
};

export type BrandFile = { light: ColorSet; dark: ColorSet; wrapped: WrappedPalette };

const TOKEN: Record<Role, string> = {
  accent: "accent",
  band: "band",
  page: "page",
  card: "card",
  raised: "raised",
  text: "ink",
  muted: "mute",
  grid: "grid",
  ...(Object.fromEntries(DERIVED_ROLES.map((role) => [role, role.replaceAll("_", "-")])) as Record<
    DerivedRole,
    string
  >),
};

const FORMULA: Record<Exclude<DerivedRole, "on_dark">, Formula> = {
  accent_text: { role: "accent" },
  accent_ink: { role: "accent" },
  accent_glow: { mix: "accent", percent: 45, over: "transparent" },
  card_band: { role: "band" },
  ink_2: { mix: "text", percent: 85, over: "page" },
  rule: { mix: "text", percent: 10, over: "page" },
  divider: { mix: "text", percent: 20, over: "page" },
  bar_off: { mix: "text", percent: 20, over: "page" },
  on_dark_2: { mix: "on_dark", percent: 80, over: "band" },
  on_dark_muted: { mix: "on_dark", percent: 60, over: "band" },
  rule_dark: { mix: "on_dark", percent: 15, over: "band" },
  chip_dark: { mix: "on_dark", percent: 10, over: "band" },
};

function onDark(brand: BrandFile): Formula {
  return brand.light.page;
}

export function setsOf(brand: BrandFile): SetName[] {
  return SETS.filter((name) => brand[name] !== undefined);
}

function formulasOf(brand: BrandFile, name: SetName): Record<Role, Formula> {
  const set = brand[name];
  const formulas = {} as Record<Role, Formula>;
  for (const role of BASE_ROLES) formulas[role] = set[role];
  for (const role of DERIVED_ROLES) {
    formulas[role] = set.derived?.[role] ?? (role === "on_dark" ? onDark(brand) : FORMULA[role]);
  }
  return formulas;
}

function cssVar(role: Role | "transparent"): string {
  return role === "transparent" ? "transparent" : `var(--color-${TOKEN[role]})`;
}

function cssValue(formula: Formula): string {
  if (typeof formula === "string") return formula;
  if ("role" in formula) return cssVar(formula.role);
  return `color-mix(in srgb, ${cssVar(formula.mix)} ${formula.percent}%, ${cssVar(formula.over)})`;
}

const STATUS_TINTS: Record<SetName, Record<"in-tint" | "in-ink" | "out-tint" | "out-ink", Hex>> = {
  light: { "in-tint": "#e2f3e7", "in-ink": "#1a6532", "out-tint": "#fbe4e1", "out-ink": "#a52e25" },
  dark: { "in-tint": "#16301f", "in-ink": "#8fd4a4", "out-tint": "#3a1a18", "out-ink": "#f2a59e" },
};

export function statusPairsOf(name: SetName): { text: string; surface: string; ratio: number }[] {
  const tints = STATUS_TINTS[name];
  return (["in", "out"] as const).map((status) => ({
    text: `status-${status}-ink`,
    surface: `status-${status}-tint`,
    ratio: contrastRatio(hexToRgba(tints[`${status}-ink`]), hexToRgba(tints[`${status}-tint`])),
  }));
}

function colorLines(brand: BrandFile, name: SetName): string[] {
  const formulas = formulasOf(brand, name);
  return [
    ...[...BASE_ROLES, ...DERIVED_ROLES].map(
      (role) => `    --color-${TOKEN[role]}: ${cssValue(formulas[role])};`,
    ),
    ...Object.entries(STATUS_TINTS[name]).map(
      ([token, hex]) => `    --color-status-${token}: ${hex};`,
    ),
  ];
}

const WRAPPED_GROUNDS = ["brand", "accent", "cool-1", "cool-2"] as const;

export type WrappedGround = (typeof WRAPPED_GROUNDS)[number];

function groundColors(palette: WrappedPalette): [WrappedGround, WrappedColor][] {
  const [accent, cool1, cool2] = palette.extras;
  return [
    ["brand", palette.brand[0]!],
    ["accent", accent!],
    ["cool-1", cool1!],
    ["cool-2", cool2!],
  ];
}

function colorsOfDeck(palette: WrappedPalette): WrappedColor[] {
  return groundColors(palette).map(([, color]) => color);
}

function onFill(palette: WrappedPalette, fill: Hex): Hex {
  const ratio = (text: Hex) => contrastRatio(hexToRgba(text), hexToRgba(fill));
  return ratio(palette.paper) >= ratio(palette.ink) ? palette.paper : palette.ink;
}

function wrappedLines(palette: WrappedPalette): string[] {
  return [
    ".wr-player,",
    ".wr-palette {",
    `    --wr-ink: ${palette.ink};`,
    `    --wr-raised: ${palette.raised};`,
    `    --wr-paper: ${palette.paper};`,
    `    --wr-muted: ${palette.muted};`,
    ...groundColors(palette).flatMap(([ground, color]) => [
      `    --wr-${ground}: ${color.fill};`,
      `    --wr-${ground}-on: ${onFill(palette, color.fill)};`,
      `    --wr-${ground}-tint: ${color.tint};`,
    ]),
    "}",
  ];
}

export function wrappedPairsOf(
  palette: WrappedPalette,
): { text: string; surface: string; ratio: number }[] {
  const ratio = (text: Hex, surface: Hex) => contrastRatio(hexToRgba(text), hexToRgba(surface));
  const grounds = [
    ["ink", palette.ink],
    ["raised", palette.raised],
  ] as const;
  return [
    ...grounds.flatMap(([surface, ground]) => [
      { text: "paper", surface, ratio: ratio(palette.paper, ground) },
      { text: "muted", surface, ratio: ratio(palette.muted, ground) },
      ...colorsOfDeck(palette).map((color) => ({
        text: `tint ${color.tint}`,
        surface,
        ratio: ratio(color.tint, ground),
      })),
    ]),
    ...colorsOfDeck(palette).map((color) => ({
      text: "on",
      surface: `fill ${color.fill}`,
      ratio: ratio(onFill(palette, color.fill), color.fill),
    })),
  ];
}

export function brandCss(brand: BrandFile, { source }: { source: string }): string {
  const [first, second] = setsOf(brand);
  const lines = [
    `/* GENERATED by apps/site/scripts/client-build.mjs from ${source}. Do not edit. */`,
    "@theme static {",
    ...colorLines(brand, first),
    "}",
    ".dark {",
    ...colorLines(brand, second),
    "}",
    ...wrappedLines(brand.wrapped),
  ];
  return `${lines.join("\n")}\n`;
}

export type Rgba = [number, number, number, number];

function hexToRgba(hex: Hex): Rgba {
  const digits = hex.slice(1);
  const long = digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits;
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(long.slice(at, at + 2), 16) / 255);
  return [r, g, b, 1];
}

export function colorsOf(brand: BrandFile, name: SetName): Record<Role, Rgba> {
  const formulas = formulasOf(brand, name);
  const colors = {} as Record<Role, Rgba>;
  const colorOf = (role: Role | "transparent"): Rgba => {
    if (role === "transparent") return [0, 0, 0, 0];
    colors[role] ??= evaluate(formulas[role]);
    return colors[role];
  };
  const evaluate = (formula: Formula): Rgba => {
    if (typeof formula === "string") return hexToRgba(formula);
    if ("role" in formula) return colorOf(formula.role);
    const p = formula.percent / 100;
    const a = colorOf(formula.mix);
    const b = colorOf(formula.over);
    const alpha = a[3] * p + b[3] * (1 - p);
    const channel = (i: number) =>
      alpha === 0 ? 0 : (a[i] * a[3] * p + b[i] * b[3] * (1 - p)) / alpha;
    return [channel(0), channel(1), channel(2), alpha];
  };
  for (const role of [...BASE_ROLES, ...DERIVED_ROLES]) colorOf(role);
  return colors;
}

function luminance([r, g, b]: Rgba): number {
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrastRatio(a: Rgba, b: Rgba): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export const TEXT_PAIRS: [text: Role, surface: Role][] = [
  ["text", "page"],
  ["text", "card"],
  ["text", "raised"],
  ["ink_2", "page"],
  ["ink_2", "card"],
  ["ink_2", "raised"],
  ["muted", "page"],
  ["muted", "card"],
  ["muted", "raised"],
  ["accent_ink", "page"],
  ["accent_ink", "card"],
  ["on_dark", "band"],
  ["on_dark_2", "band"],
  ["on_dark_muted", "band"],
  ["accent_text", "band"],
  ["on_dark", "card_band"],
  ["on_dark_2", "card_band"],
  ["on_dark_muted", "card_band"],
  ["accent_text", "card_band"],
  ["on_dark", "chip_dark"],
  ["on_dark_2", "chip_dark"],
  ["on_dark_muted", "chip_dark"],
  ["on_dark", "accent"],
];

export function textPairsOf(
  brand: BrandFile,
  name: SetName,
): { text: Role; surface: Role; ratio: number }[] {
  const colors = colorsOf(brand, name);
  return TEXT_PAIRS.map(([text, surface]) => ({
    text,
    surface,
    ratio: contrastRatio(colors[text], colors[surface]),
  }));
}

const HEX = { type: "string", pattern: "^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$" };
const ROLE_NAMES = [...BASE_ROLES, ...DERIVED_ROLES];
const MIX = {
  type: "object",
  additionalProperties: false,
  required: ["mix", "percent", "over"],
  properties: {
    mix: { enum: ROLE_NAMES },
    percent: { type: "number", minimum: 0, maximum: 100 },
    over: { enum: [...ROLE_NAMES, "transparent"] },
  },
};
const COLOR_SET = {
  type: "object",
  additionalProperties: false,
  required: [...BASE_ROLES],
  properties: {
    ...Object.fromEntries(BASE_ROLES.map((role) => [role, HEX])),
    derived: {
      type: "object",
      additionalProperties: false,
      properties: Object.fromEntries(DERIVED_ROLES.map((role) => [role, { anyOf: [HEX, MIX] }])),
    },
  },
};
const WRAPPED_COLOR = {
  type: "object",
  additionalProperties: false,
  required: ["fill", "tint"],
  properties: { fill: HEX, tint: HEX },
};
const WRAPPED = {
  type: "object",
  additionalProperties: false,
  required: ["league", "ink", "raised", "paper", "muted", "brand", "extras"],
  properties: {
    league: { type: "string", pattern: "\\S" },
    ink: HEX,
    raised: HEX,
    paper: HEX,
    muted: HEX,
    brand: { type: "array", minItems: 1, items: WRAPPED_COLOR },
    extras: { type: "array", minItems: 3, maxItems: 3, items: WRAPPED_COLOR },
  },
};
export const BRAND_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "brand.toml",
  type: "object",
  additionalProperties: false,
  required: ["light", "dark", "wrapped"],
  properties: {
    light: COLOR_SET,
    dark: COLOR_SET,
    wrapped: WRAPPED,
  },
};

export const COPY_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "copy.toml",
  type: "object",
  additionalProperties: false,
  required: ["site_name", "masthead", "tagline"],
  properties: {
    site_name: { type: "string", minLength: 1 },
    masthead: { type: "string", minLength: 1 },
    tagline: { type: "string", minLength: 1 },
  },
};
