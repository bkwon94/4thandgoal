import { test } from "@playwright/test";
import { playoffWeekTests } from "./playoff-week";

test.use({ browserName: "chromium" });

playoffWeekTests([{ width: 1280, height: 800 }]);
