import json from "./midseason.json";
import { midseasonSchema } from "../schema/midseason";

export const midseason = midseasonSchema.parse(json);
