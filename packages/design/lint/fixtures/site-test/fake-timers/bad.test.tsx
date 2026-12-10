import { it, jest } from "bun:test";
import { motion } from "framer-motion";

it("fakes the timers of a motion part", () => {
  jest.useFakeTimers();
  return <motion.div />;
});
