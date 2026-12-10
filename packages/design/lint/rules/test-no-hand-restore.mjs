/**
 * The hand restore rule of the site tests. It fails `mockRestore`, `restoreAllMocks`, and `mock.restore`, because the
 * preload restores each spy and each stub after each test.
 */
import { calledName } from "./test-calls.mjs";

const RESTORES = new Set(["mockRestore", "restoreAllMocks"]);

function isMockRestore(node) {
  const callee = node.callee;
  return (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.object.name === "mock" &&
    calledName(node) === "restore"
  );
}

const MESSAGE =
  "The preload restores each spy and each stub after each test. Restore nothing by hand. For a new fake in the same test, call mockImplementation again.";

export default {
  meta: { type: "problem", messages: {} },
  create(context) {
    return {
      CallExpression(node) {
        if (RESTORES.has(calledName(node)) || isMockRestore(node)) {
          context.report({ node, message: MESSAGE });
        }
      },
    };
  },
};
