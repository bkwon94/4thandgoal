import { calledName } from "./test-calls.mjs";

const FIX = "A fixed wait races a loaded runner. Wait on an element, an attribute, or expect.poll.";

function knownPath(filename, known) {
  const path = filename.replaceAll("\\", "/");
  return Object.keys(known).find((key) => path.endsWith(`/${key}`));
}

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

const PAGE_CLOCK = /\b(?:performance|Date)\.now\s*\(/;

function isClockWait(node, sourceCode) {
  const [predicate] = node.arguments;
  return (
    calledName(node) === "waitForFunction" &&
    predicate !== undefined &&
    PAGE_CLOCK.test(sourceCode.getText(predicate))
  );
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
        if (
          calledName(node) === "waitForTimeout" ||
          isPromiseSleep(node) ||
          isClockWait(node, context.sourceCode)
        )
          waits.push(node);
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
