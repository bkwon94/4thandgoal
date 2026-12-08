/**
 * The shared helpers of the site test rules: the name of a called function, and the test of a spy call.
 */

/* Gives "spyOn" for `spyOn(...)` and for `jest.spyOn(...)`, and null for a call of each other shape. */
export function calledName(node) {
  const callee = node.callee;
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && !callee.computed) return callee.property.name;
  return null;
}

export function isSpyCall(node) {
  return calledName(node) === "spyOn";
}
