import { it } from "bun:test";
import { config } from "@/lib/config";
import { stubGlobal } from "../../../../../apps/site/test/stubs";

it("reads the app", () => {
  stubGlobal("x", config);
});
