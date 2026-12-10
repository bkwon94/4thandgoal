/**
 * The storage spy rule of the site tests. It fails a `spyOn` of `localStorage` or `sessionStorage`. The storage
 * object of happy-dom is a Proxy that keeps the spy as data, so the spy never runs.
 */
import { isSpyCall } from "./test-calls.mjs";

const STORAGES = new Set(["localStorage", "sessionStorage"]);

function isStorage(node) {
  if (node?.type === "Identifier") return STORAGES.has(node.name);
  return node?.type === "MemberExpression" && !node.computed && STORAGES.has(node.property.name);
}

const MESSAGE =
  "A spy on the storage object never runs, because its Proxy keeps the spy as data. Use spyOn(Storage.prototype, name).";

export default {
  meta: { type: "problem", messages: {} },
  create(context) {
    return {
      CallExpression(node) {
        if (isSpyCall(node) && isStorage(node.arguments[0]))
          context.report({ node, message: MESSAGE });
      },
    };
  },
};
