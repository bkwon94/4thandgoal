// WARNING: next.config loads this module and its loader does not resolve the @ alias, so imports here stay relative or type-only.
import type { ApiTarget } from "@cpc/analyzer/lib/api";
import type { WhatIfTarget } from "@cpc/sim/lib/what-if-api";
import type { StoreSeasons } from "@cpc/league/stored-season";
import type { AskTarget } from "../app/front-door/ask-api";
import { clientValues } from "../generated/client-values";

export const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "https://api.4thandgoal.app";

export const season = clientValues.season;

export const storeSeasons: StoreSeasons = { season, first: clientValues.firstSeason };

export const leagueId = clientValues.leagueId;

export const apiTarget: ApiTarget = { url: apiUrl, client: clientValues.slug, season };

export const simTarget: WhatIfTarget = { url: apiUrl, client: clientValues.slug, season };

export const askTarget: AskTarget = { url: apiUrl, client: clientValues.slug, season };

export const finderOn = clientValues.finder;

export const usageCode = clientValues.usageCode;
