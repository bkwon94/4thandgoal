import json from "./managers.json";
import { managersFileSchema } from "../schema/managers";

export const managers = managersFileSchema.parse(json);
