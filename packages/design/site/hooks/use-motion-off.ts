import { useReducedMotion } from "framer-motion";

export function useMotionOff(): boolean {
  return useReducedMotion() === true;
}
