export function calledName(node) {
  const callee = node.callee;
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && !callee.computed) return callee.property.name;
  return null;
}

export function isSpyCall(node) {
  return calledName(node) === "spyOn";
}
