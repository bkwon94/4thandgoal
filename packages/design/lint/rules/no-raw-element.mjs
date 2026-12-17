const WRAPPERS = {
  button:
    '`Button` from the ui folder. `variant="plain"` keeps your own classes, and `pending` marks an async action',
  dialog: "`Sheet` from the ui folder",
  select: "`RadioGroup` for a short list, or `Tabs` to switch a view",
  input: "`Input` from the ui folder. A choice uses `RadioGroup` or `CheckboxGroup`",
};

function isUiFolder(filename) {
  return filename.replaceAll("\\", "/").includes("/site/ui/");
}

function isTest(filename) {
  return /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename);
}

function elementName(name) {
  if (name.type === "JSXIdentifier") return name.name;
  if (
    name.type === "JSXMemberExpression" &&
    name.object.type === "JSXIdentifier" &&
    name.object.name === "motion"
  ) {
    return `motion.${name.property.name}`;
  }
  return null;
}

function isRenderProp(node) {
  const attribute = node.parent?.parent?.parent;
  return (
    node.parent?.parent?.type === "JSXExpressionContainer" &&
    attribute?.type === "JSXAttribute" &&
    attribute.name.name === "render"
  );
}

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Fails a raw <button>, <input>, <select>, or <dialog> and its motion form outside the ui folder, an import of Base UI, and an import of framer-motion in the ui folder.",
    },
    messages: {
      rawElement: "A raw <{{element}}> skips the wrapper of the ui folder. Use {{wrapper}}.",
      baseUi: "Base UI left the repo. Use the ui-sdk wrapper of the ui folder.",
      framerMotion:
        "Motion inside a part comes from ui-sdk state attributes. Page motion stays outside the ui folder.",
    },
    schema: [],
  },
  create(context) {
    const exempt = isUiFolder(context.filename) || isTest(context.filename);
    const motionBanned = isUiFolder(context.filename) && !isTest(context.filename);
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (source === "@base-ui/react" || source.startsWith("@base-ui/react/")) {
          context.report({ node, messageId: "baseUi" });
        }
        if (motionBanned && (source === "framer-motion" || source.startsWith("framer-motion/"))) {
          context.report({ node, messageId: "framerMotion" });
        }
      },
      JSXOpeningElement(node) {
        if (exempt) return;
        const element = elementName(node.name);
        if (!element || isRenderProp(node)) return;
        const raw = element.split(".").at(-1);
        if (!Object.hasOwn(WRAPPERS, raw)) return;
        const wrapper = WRAPPERS[raw];
        context.report({
          node,
          messageId: "rawElement",
          data: { element, wrapper },
        });
      },
    };
  },
};
