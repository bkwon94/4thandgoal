/**
 * The fake timer rule of the site tests. It fails `useFakeTimers` in a file that imports framer-motion, because the
 * fake timers drop each timer that is pending when they end, and a motion part then never finishes.
 */
import { calledName } from "./test-calls.mjs";

const MESSAGE =
  "Fake timers drop each pending timer of framer-motion when they end. Use setSystemTime to fix Date, or wait on the real timers.";

export default {
  meta: { type: "problem", messages: {} },
  create(context) {
    let importsMotion = false;
    const fakes = [];
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (source === "framer-motion" || source.startsWith("framer-motion/")) importsMotion = true;
      },
      CallExpression(node) {
        if (calledName(node) === "useFakeTimers") fakes.push(node);
      },
      "Program:exit"() {
        if (!importsMotion) return;
        for (const node of fakes) context.report({ node, message: MESSAGE });
      },
    };
  },
};
