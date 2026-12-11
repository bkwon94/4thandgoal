/**
 * The fixed wait rule of the browser tests. It fails `waitForTimeout` and a promise sleep by `setTimeout` in
 * apps/site/e2e/. A wait of a fixed time passes on a fast Mac and fails on a loaded runner, so main goes red.
 * The option `known` maps the path of each file from the repo root to the count of its fixed waits and the reason. A file
 * fails when it holds more fixed waits than its count, and when it holds fewer, so the count only goes down.
 */
import { calledName } from "./test-calls.mjs";

const FIX = "A fixed wait races a loaded runner. Wait on an element, an attribute, or expect.poll.";

/* The path of the file from the repo root, when the key list of `known` holds it. */
function knownPath(filename, known) {
  const path = filename.replaceAll("\\", "/");
  return Object.keys(known).find((key) => path.endsWith(`/${key}`));
}

/* True for `new Promise((done) => setTimeout(done, ms))`: the timer calls the resolve function of its promise. */
function isPromiseSleep(node) {
  const [callback] = node.arguments;
  if (calledName(node) !== "setTimeout" || callback?.type !== "Identifier") return false;
  for (let fn = node.parent; fn; fn = fn.parent) {
    if (fn.type !== "ArrowFunctionExpression" && fn.type !== "FunctionExpression") continue;
    const promise = fn.parent;
    return (
      fn.params[0]?.type === "Identifier" &&
      fn.params[0].name === callback.name &&
      promise.type === "NewExpression" &&
      promise.callee.type === "Identifier" &&
      promise.callee.name === "Promise"
    );
  }
  return false;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "Fails a fixed wait in a browser test, past the count of its file." },
    messages: {},
    schema: false,
  },
  create(context) {
    const known = context.options[0]?.known ?? {};
    const path = knownPath(context.filename, known);
    const allowed = path ? known[path].count : 0;
    const waits = [];
    return {
      CallExpression(node) {
        if (calledName(node) === "waitForTimeout" || isPromiseSleep(node)) waits.push(node);
      },
      "Program:exit"(program) {
        if (waits.length > allowed) {
          const count = path
            ? ` The file holds ${waits.length} fixed waits, and the list of design/e2e-no-fixed-wait in .oxlintrc.json allows ${allowed}.`
            : "";
          for (const node of waits) context.report({ node, message: FIX + count });
        } else if (waits.length < allowed) {
          context.report({
            node: program,
            message: `The file holds ${waits.length} fixed waits. Set its count in the list of design/e2e-no-fixed-wait in .oxlintrc.json to ${waits.length}.`,
          });
        }
      },
    };
  },
};
