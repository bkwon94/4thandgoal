/**
 * A lint fixture: a file outside the ui folder that gives a motion.button to the render prop of the Button wrapper.
 * The Wrapper renders the element, so the element rule passes it.
 */
import { motion } from "framer-motion";
import { Button } from "../../../../site/ui/button";

export function Part() {
  return <Button variant="plain" render={<motion.button initial={false} />} />;
}
