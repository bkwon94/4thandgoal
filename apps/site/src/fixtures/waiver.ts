import json from "./waiver.json";
import { waiverBoardSchema } from "@cpc/waiver/schema";

export const waiver = waiverBoardSchema.parse(json);
