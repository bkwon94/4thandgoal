/**
 * A lint fixture: a file outside the ui folder that renders the motion form of an input, a select, and a dialog.
 * The element rule test expects design(no-raw-element) to fail each one at its line.
 */
import { motion } from "framer-motion";

export function Part() {
  return (
    <motion.dialog open>
      <motion.input type="text" />
      <motion.select defaultValue="a" />
    </motion.dialog>
  );
}
