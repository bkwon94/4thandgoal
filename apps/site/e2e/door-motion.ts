import { type Page, expect } from "@playwright/test";
import { settledTeamPicker } from "./team-picker";

export async function openDoor(page: Page, href: string) {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.addInitScript(() => localStorage.setItem("cpc.passphrase", "test"));
  await page.goto(href);
  await (await settledTeamPicker(page)).getByRole("radio").first().click();
  await expect(page.getByRole("textbox", { name: "Ask a question" })).toBeVisible();
}

export async function openTopic(page: Page, name: string) {
  await expect(page.getByRole("list", { name: "All Topics" })).toHaveCount(0);
  await page.getByRole("button", { name: "More" }).click({ delay: 100 });
  await page
    .getByRole("list", { name: "All Topics" })
    .getByRole("button", { name: new RegExp(`^${name}:`) })
    .click();
  await expect(page.getByRole("article", { name })).toBeVisible();
}

export async function askQuestion(page: Page, question: string) {
  await page.getByRole("textbox", { name: "Ask a question" }).fill(question);
  await page.getByRole("button", { name: "Send" }).click();
}

export async function startSamples<T>(page: Page, read: () => T) {
  await page.evaluate((source) => {
    const run = new Function(`return (${source})()`) as () => unknown;
    const store = window as unknown as { doorSamples: unknown[] };
    store.doorSamples = [];
    const tick = () => {
      store.doorSamples.push(run());
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, read.toString());
}

export async function samplesWhenStill<T>(page: Page, frames = 20): Promise<T[]> {
  return page.evaluate(
    (frames) =>
      new Promise<T[]>((done) => {
        const store = window as unknown as { doorSamples: T[] };
        const check = () => {
          const last = store.doorSamples.slice(-frames - 1).map((sample) => JSON.stringify(sample));
          const still = last.length > frames && last.every((sample) => sample === last[0]);
          if (still || store.doorSamples.length > 900) done([...store.doorSamples]);
          else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }),
    frames,
  );
}
