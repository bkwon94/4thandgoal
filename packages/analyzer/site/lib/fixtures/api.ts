import analyzeJson from "./analyze-response.json";
import analyzeThreeJson from "./analyze-response-three.json";
import analyzeTradeAJson from "./analyze-response-trade-a.json";
import findJson from "./find-response.json";
import teamBoGirdsJson from "./team-bo-girds.json";
import type { ApiTarget } from "../api";
import { analyzeResponseSchema, findResponseSchema, teamSchema } from "../schemas/api";

export const analyzeResponse = analyzeResponseSchema.parse(analyzeJson);
export const analyzeResponseThree = analyzeResponseSchema.parse(analyzeThreeJson);
export const analyzeResponseTradeA = analyzeResponseSchema.parse(analyzeTradeAJson);
export const findResponse = findResponseSchema.parse(findJson);
export const teamBoGirds = teamSchema.parse(teamBoGirdsJson);

export const apiTarget: ApiTarget = {
  url: "https://api.example.test",
  client: "cpc",
  season: 2026,
};
