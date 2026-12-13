/**
 * Build-time config. This is the only module that reads process.env, and it passes on the client values of the build.
 * A value that changes with the deploy is an env value. A value that changes with the league comes from client.toml.
 */
// Relative import, not the @ alias: next.config imports this module, and its loader does not resolve the alias.
// A type import only, so the next.config loader never loads the analyzer package.
import type { ApiTarget } from "@cpc/analyzer/lib/api";
import type { WhatIfTarget } from "@cpc/sim/lib/what-if-api";
import type { StoreSeasons } from "@cpc/league/stored-season";
import type { AskTarget } from "../app/front-door/ask-api";
import { clientValues } from "../generated/client-values";

export const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "https://api.4thandgoal.app";

// The league season the teams and analyze routes read: the current season of the client (ADR 0045).
export const season = clientValues.season;

// The seasons of each value that the browser stores: the current season, and the first season of client.toml.
export const storeSeasons: StoreSeasons = { season, first: clientValues.firstSeason };

// The Sleeper league of the current season, for the Live names of every page.
export const leagueId = clientValues.leagueId;

// The API of the analyzer: the base URL, the slug of the client of the build, and the season. Each call goes to
// /clients/<slug>/ of the API.
export const apiTarget: ApiTarget = { url: apiUrl, client: clientValues.slug, season };

// The What-if of the sim page: the base URL, the slug of the client, and the season. Each call goes to
// /clients/<slug>/sim/what-if.
export const simTarget: WhatIfTarget = { url: apiUrl, client: clientValues.slug, season };

// The ask box of the front door: the base URL, the slug of the client, and the season. Each question goes to
// /clients/<slug>/ask.
export const askTarget: AskTarget = { url: apiUrl, client: clientValues.slug, season };

// The trade finder, from finder under [values.analyzer] of client.toml.
export const finderOn = clientValues.finder;

// The GoatCounter site code, from usage_code of client.toml. The count script loads only when it is set.
export const usageCode = clientValues.usageCode;
