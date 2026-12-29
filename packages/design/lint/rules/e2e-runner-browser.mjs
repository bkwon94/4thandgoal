import { knownPath } from "./known-path.mjs";
import { calledName } from "./test-calls.mjs";

const FIX =
  "A browser that a test launches can hang on close and fail the test at its time limit. Take page or browser from the test arguments, and set the engine with test.use({ browserName }) at the top of the file.";
const LAUNCHES = new Set(["launch", "launchPersistentContext", "launchServer"]);

export default {
  meta: {
    type: "problem",
    docs: {
      description: "Fails a browser launch in a browser test, past the maximum of its file.",
    },
    messages: {},
    schema: false,
  },
  create(context) {
    const known = context.options[0]?.known ?? {};
    const path = knownPath(context.filename, known);
    const allowed = path ? known[path].max : 0;
    const launches = [];
    return {
      CallExpression(node) {
        if (node.callee.type === "MemberExpression" && LAUNCHES.has(calledName(node)))
          launches.push(node);
      },
      "Program:exit"() {
        if (launches.length <= allowed) return;
        const count = path
          ? ` The file holds ${launches.length} launches, and the list of design/e2e-runner-browser in .oxlintrc.json allows ${allowed}.`
          : "";
        for (const node of launches) context.report({ node, message: FIX + count });
      },
    };
  },
};
