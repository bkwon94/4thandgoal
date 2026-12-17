import type { Page } from "@playwright/test";
import { TOUR_SEEN_KEY } from "../src/app/front-door/tour-store";

export async function skipTour(page: Page) {
  await page.addInitScript((key) => localStorage.setItem(key, "1"), TOUR_SEEN_KEY);
}
