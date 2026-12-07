/**
 * A lint fixture: a file outside the ui folder that imports framer-motion for page motion.
 * Page motion stays on framer-motion, so the element rule passes it.
 */
import { motion } from "framer-motion";

export const Part = motion.div;
