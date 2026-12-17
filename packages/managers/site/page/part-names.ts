import type { GradePart } from "../schema/manager-types";

export const PART_NAMES: Record<GradePart["key"], string> = {
  projection: "Projection Ahead",
  production: "Season Production",
  depth: "Depth And Holes",
};
