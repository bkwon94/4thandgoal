/**
 * The module spy rule of the site tests. It fails a `spyOn`, `stubGlobal`, or `stubEnv` call at module scope or in
 * the body of a `describe`. The preload restores each spy after the first test, so such a spy is gone for the rest.
 */
import { calledName } from "./test-calls.mjs";

const SPIES = new Set(["spyOn", "stubGlobal", "stubEnv"]);
const FUNCTIONS = new Set(["FunctionExpression", "ArrowFunctionExpression", "FunctionDeclaration"]);

function isDescribe(call) {
  return call?.type === "CallExpression" && calledName(call) === "describe";
}

/* True when no function holds the call, or when the nearest function is the callback of a describe. */
function runsOnLoad(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (FUNCTIONS.has(parent.type)) return isDescribe(parent.parent);
  }
  return true;
}

const MESSAGE =
  "The preload restores each spy and each stub after each test, so this one is gone after the first test. Put it in beforeEach.";

export default {
  meta: { type: "problem", messages: {} },
  create(context) {
    return {
      CallExpression(node) {
        if (SPIES.has(calledName(node)) && runsOnLoad(node)) {
          context.report({ node, message: MESSAGE });
        }
      },
    };
  },
};
