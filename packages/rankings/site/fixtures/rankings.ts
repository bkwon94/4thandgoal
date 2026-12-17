import json from "./rankings.json";
import { rankingsSchema } from "../schema/rankings";

export const rankings = rankingsSchema.parse(json);
