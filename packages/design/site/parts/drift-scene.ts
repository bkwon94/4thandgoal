import type { HeroScene, SceneLight } from "./scene-math";

const DRIFT_LIGHTS = 12;

export const driftScene: HeroScene = {
  lights: Array.from({ length: DRIFT_LIGHTS }, (_, index): SceneLight => ({
    x: index,
    y: (index * 7) % DRIFT_LIGHTS,
    label: "",
    tone: index % 3 === 2 ? "dim" : "bright",
  })),
  guides: [],
  margin: null,
  restIndex: null,
  mode: "drift",
};
