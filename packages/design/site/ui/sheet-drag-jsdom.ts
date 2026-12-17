// WARNING: Framer Motion uses Element.animate when it exists, so this stand-in stays per test and never global.

export function standInForAnimate(): () => void {
  const before = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
  Element.prototype.animate = function () {
    const animation = {
      startTime: null as number | null,
      cancel() {},
      set onfinish(handler: (() => void) | null) {
        if (handler) setTimeout(handler, 0);
      },
    };
    return animation as unknown as Animation;
  };
  return () => {
    if (before) Object.defineProperty(Element.prototype, "animate", before);
    else delete (Element.prototype as { animate?: unknown }).animate;
  };
}
