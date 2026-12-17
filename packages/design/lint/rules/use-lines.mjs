const REQUIRED_LINES = ["Use it when:", "Do not use it when:"];

const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*$/;

function exportsComponent(program) {
  for (const statement of program.body) {
    if (statement.type === "ExportDefaultDeclaration") return true;
    if (statement.type !== "ExportNamedDeclaration" || statement.exportKind === "type") continue;
    const names = [];
    const declaration = statement.declaration;
    if (declaration?.type === "FunctionDeclaration" || declaration?.type === "ClassDeclaration") {
      names.push(declaration.id?.name);
    } else if (declaration?.type === "VariableDeclaration") {
      for (const declarator of declaration.declarations) names.push(declarator.id.name);
    }
    for (const specifier of statement.specifiers ?? []) {
      if (specifier.exportKind !== "type") names.push(specifier.exported.name);
    }
    if (names.some((name) => name && COMPONENT_NAME.test(name))) return true;
  }
  return false;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "Require the two use lines in the top docstring of a component file." },
    schema: [],
  },
  create(context) {
    if (/\.test\.[cm]?[jt]sx?$/.test(context.filename)) return {};
    return {
      Program(node) {
        if (!exportsComponent(node)) return;
        const [docstring] = context.sourceCode.getAllComments();
        const lines =
          docstring?.type === "Block"
            ? docstring.value.split("\n").map((line) => line.replace(/^\s*\*?\s?/, ""))
            : [];
        for (const required of REQUIRED_LINES) {
          if (!lines.some((line) => line.startsWith(required))) {
            context.report({
              node,
              message: `The top docstring has no line that starts with "${required}". Add it, and name the part to use instead where one exists.`,
            });
          }
        }
      },
    };
  },
};
