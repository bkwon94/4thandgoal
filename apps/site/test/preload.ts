import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterEach, beforeEach, mock } from "bun:test";

const { TransformStream: webTransformStream, WritableStream: webWritableStream } = globalThis;

GlobalRegistrator.register({ url: "http://localhost:3000/" });
globalThis.TransformStream = webTransformStream;
globalThis.WritableStream = webWritableStream;

const FRAME_MS = 1000 / 60;
const frameSetTimeout = globalThis.setTimeout;
let frameQueue = new Map<number, FrameRequestCallback>();
let lastFrameId = 0;
let frameTimer: ReturnType<typeof setTimeout> | null = null;
const runFrame = () => {
  frameTimer = null;
  const callbacks = frameQueue;
  frameQueue = new Map();
  const time = performance.now();
  for (const callback of callbacks.values()) {
    try {
      callback(time);
    } catch (error) {
      queueMicrotask(() => {
        throw error;
      });
    }
  }
};
globalThis.requestAnimationFrame = (callback: FrameRequestCallback) => {
  lastFrameId += 1;
  frameQueue.set(lastFrameId, callback);
  frameTimer ??= frameSetTimeout(runFrame, FRAME_MS);
  return lastFrameId;
};
globalThis.cancelAnimationFrame = (id: number) => {
  frameQueue.delete(id);
};

for (const storage of [localStorage, sessionStorage]) {
  for (const name of ["getItem", "setItem", "removeItem", "clear", "key"] as const) {
    Object.defineProperty(storage, name, {
      configurable: true,
      writable: true,
      value: (...args: unknown[]) =>
        (Storage.prototype[name] as (...args: unknown[]) => unknown).apply(storage, args),
    });
  }
}

const cancel = Animation.prototype.cancel;
Animation.prototype.cancel = function (this: Animation) {
  this.finished.catch(() => {});
  cancel.call(this);
};

const { cleanup, prettyDOM } = await import("@testing-library/react");
const { restoreStubs, stubGlobal } = await import("./stubs");

Object.defineProperty(Node.prototype, Bun.inspect.custom, {
  configurable: true,
  value(this: Node) {
    const markup =
      this instanceof Element || this instanceof Document
        ? prettyDOM(this, 7000, { highlight: false })
        : false;
    return markup || `${this.nodeName} ${JSON.stringify(this.textContent?.slice(0, 200))}`;
  },
});

const realFetch = globalThis.fetch;
const localHost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//;
beforeEach(() =>
  stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (localHost.test(url)) return realFetch(input, init);
    return Promise.reject(new TypeError(`Failed to fetch ${url}: the tests reach no other host`));
  }),
);

afterEach(() => {
  cleanup();
  mock.restore();
  restoreStubs();
});
