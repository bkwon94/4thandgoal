import { test } from "@playwright/test";
import { fitTests, serveHome } from "./wrapped-home";

test.use({ browserName: "chromium" });

fitTests("chromium", serveHome());
