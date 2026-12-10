/**
 * The global write rule of the app tests. It fails a direct write or delete of a property of the global object or of
 * `process.env`. A direct write outlives the test, while a stub ends with it.
 */

const GLOBALS = new Set(["globalThis", "window", "global", "self"]);
const WRAPPERS = new Set([
  "TSAsExpression",
  "TSNonNullExpression",
  "TSSatisfiesExpression",
  "ParenthesizedExpression",
]);

function unwrap(node) {
  return WRAPPERS.has(node.type) ? unwrap(node.expression) : node;
}

function isProcessEnv(node) {
  return (
    node.type === "MemberExpression" &&
    unwrap(node.object).type === "Identifier" &&
    unwrap(node.object).name === "process" &&
    node.property.name === "env"
  );
}

function isGlobalProperty(target) {
  const node = unwrap(target);
  if (node.type !== "MemberExpression") return false;
  const owner = unwrap(node.object);
  return (owner.type === "Identifier" && GLOBALS.has(owner.name)) || isProcessEnv(owner);
}

const MESSAGE =
  "A direct write of a global or of process.env outlives the test. Use stubGlobal or stubEnv of apps/site/test/stubs.ts.";

export default {
  meta: { type: "problem", messages: {} },
  create(context) {
    const check = (node, target) => {
      if (isGlobalProperty(target)) context.report({ node, message: MESSAGE });
    };
    return {
      AssignmentExpression: (node) => check(node, node.left),
      UpdateExpression: (node) => check(node, node.argument),
      UnaryExpression: (node) => node.operator === "delete" && check(node, node.argument),
    };
  },
};
