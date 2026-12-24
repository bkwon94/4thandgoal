import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { runMesh } from "./mesh-canvas";

let frames: FrameRequestCallback[] = [];
let stop: () => void = () => {};

function hero() {
  const section = document.createElement("section");
  section.innerHTML = `
    <div><canvas></canvas><span class="probe"><span></span><span></span><span></span><span></span></span></div>
    <div data-hero-content>
      <span data-mesh-steady><span class="line">Line one</span></span>
      <p>Grading the Trade</p>
    </div>`;
  document.body.append(section);
  return section;
}

function runFrames(at: number) {
  for (let i = 0; i < 100 && frames.length > 0; i++) frames.shift()!(at);
}

function mutated() {
  return new Promise((done) => setTimeout(done, 0));
}

beforeEach(() => {
  frames = [];
  spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
  const section = hero();
  const ctx = { setTransform: mock(), clearRect: mock() } as unknown as CanvasRenderingContext2D;
  stop = runMesh({
    canvas: section.querySelector("canvas")!,
    ctx,
    hero: section,
    probe: section.querySelector<HTMLElement>(".probe")!,
    motionOff: false,
  });
});

afterEach(() => {
  stop();
  document.body.innerHTML = "";
});

describe("runMesh", () => {
  it("reads a change inside a steady box once, with no settle", async () => {
    runFrames(performance.now() + 1000);
    document.querySelector(".line")!.textContent = "Line two";
    await mutated();
    expect(frames).toHaveLength(1);
    runFrames(performance.now());
    expect(frames).toHaveLength(0);
  });

  it("settles after a change that moves the layout", async () => {
    runFrames(performance.now() + 1000);
    document.querySelector("[data-hero-content]")!.append(document.createElement("p"));
    await mutated();
    expect(frames).toHaveLength(1);
    frames.shift()!(performance.now());
    expect(frames).toHaveLength(1);
  });
});
