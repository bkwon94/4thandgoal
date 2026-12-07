/**
 * The element rule of the design plugin. It fails a raw `<button>`, `<input>`, `<select>`, or `<dialog>` and its
 * `motion.` form outside the ui folder, an import of Base UI anywhere, and an import of framer-motion in the ui folder.
 * The ui folder holds the wrappers, so each part keeps the look, the focus ring, and the behavior of its wrapper.
 */

/* Each raw element maps to the wrapper of the ui folder that replaces it. The rule cannot tell a sync action from an
   async one, so the button text names the prop for an async action. */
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

/* Gives the name of a plain element, such as "button", or of its motion form, such as "motion.button". It gives
   null for each other element, such as a component. */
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

/* An element that is the render prop of a Wrapper, such as `<Button render={<motion.button />} />`, is rendered by the
   Wrapper, so it keeps the look and the behavior of the Wrapper. */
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
    // The ui folder holds the wrappers, and a test may render a raw element to check a wrapper, so both are exempt
    // from the element check.
    const exempt = isUiFolder(context.filename) || isTest(context.filename);
    // Motion inside a part comes from ui-sdk, so a Wrapper does not import framer-motion. Page motion stays outside.
    const motionBanned = isUiFolder(context.filename) && !isTest(context.filename);
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        // Base UI left the repo, so no file imports it, the ui folder included.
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
