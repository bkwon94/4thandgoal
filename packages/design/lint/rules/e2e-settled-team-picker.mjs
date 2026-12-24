import { calledName } from "./test-calls.mjs";

const FIX =
  "A press on a row of the team picker that still rises can close the sheet. Take the picker from settledTeamPicker(page) of apps/site/e2e/team-picker.ts.";
const PRESSES = new Set(["click", "dblclick", "tap", "check"]);

function rolesOf(node, variables, seen = new Set()) {
  switch (node?.type) {
    case "AwaitExpression":
      return rolesOf(node.argument, variables, seen);
    case "TSNonNullExpression":
      return rolesOf(node.expression, variables, seen);
    case "MemberExpression":
      return rolesOf(node.object, variables, seen);
    case "CallExpression": {
      const roles = rolesOf(node.callee, variables, seen);
      return calledName(node) === "getByRole" ? [...roles, node.arguments[0]?.value] : roles;
    }
    case "Identifier":
      if (seen.has(node.name)) return [];
      return rolesOf(variables.get(node.name), variables, seen.add(node.name));
    default:
      return [];
  }
}

export default {
  meta: {
    type: "problem",
    docs: { description: "Fails a press on a radio of a dialog that does not wait for its rows." },
    messages: {},
    schema: [],
  },
  create(context) {
    const variables = new Map();
    return {
      VariableDeclarator(node) {
        if (node.id.type === "Identifier") variables.set(node.id.name, node.init);
      },
      CallExpression(node) {
        if (node.callee.type !== "MemberExpression" || !PRESSES.has(calledName(node))) return;
        const roles = rolesOf(node.callee.object, variables);
        if (roles.includes("dialog") && roles.includes("radio"))
          context.report({ node, message: FIX });
      },
    };
  },
};
