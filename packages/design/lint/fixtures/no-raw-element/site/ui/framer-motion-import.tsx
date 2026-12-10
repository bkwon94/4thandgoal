/**
 * A lint fixture: a file in a copy of the ui folder that imports framer-motion.
 * Motion inside a part comes from ui-sdk, so the element rule fails the import at line 5.
 */
import { motion } from "framer-motion";

export const Part = motion.div;
