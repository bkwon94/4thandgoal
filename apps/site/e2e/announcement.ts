import type { Page } from "@playwright/test";
import { ANNOUNCEMENT_KEY_PREFIX } from "../src/app/use-announcement";

export async function skipAnnouncements(page: Page) {
  await page.addInitScript((prefix) => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key: string) {
      return key.startsWith(prefix) ? "seen" : read.call(this, key);
    };
  }, ANNOUNCEMENT_KEY_PREFIX);
}
