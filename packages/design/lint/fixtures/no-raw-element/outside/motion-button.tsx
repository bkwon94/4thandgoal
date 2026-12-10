/**
 * A lint fixture: a file outside the ui folder that renders a raw motion.button.
 * The element rule test expects design(no-raw-element) to fail it at line 8.
 */
import { motion } from "framer-motion";

export function Part() {
  return <motion.button type="button">Go</motion.button>;
}
