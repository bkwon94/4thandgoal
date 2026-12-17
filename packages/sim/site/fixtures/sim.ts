import json from "./sim.json";
import weekJson from "./week-sim.json";
import norcalWeekJson from "./week-sim-norcal.json";
import playoffsJson from "./week-sim-playoffs.json";
import roundTwoJson from "./week-sim-round-2.json";
import finalJson from "./week-sim-final.json";
import weekElevenJson from "./week-sim-week-11.json";
import weekTwelveJson from "./week-sim-week-12.json";
import { simSchema, weekSimSchema } from "../schema/sim";

export const sim = simSchema.parse(json);

export const weekSim = weekSimSchema.parse(weekJson);

export const weekElevenSim = weekSimSchema.parse(weekElevenJson);

export const weekTwelveSim = weekSimSchema.parse(weekTwelveJson);

export const norcalWeekSim = weekSimSchema.parse(norcalWeekJson);

export const playoffsWeekSim = weekSimSchema.parse(playoffsJson);

export const roundTwoWeekSim = weekSimSchema.parse(roundTwoJson);

export const finalWeekSim = weekSimSchema.parse(finalJson);
