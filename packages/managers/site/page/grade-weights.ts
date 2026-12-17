import type { GradePart } from "../schema/manager-types";

export const GRADE_WEIGHTS: Record<GradePart["key"], number> = {
  projection: 50,
  production: 33,
  depth: 17,
};
