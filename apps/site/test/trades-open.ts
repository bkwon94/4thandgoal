import { afterEach, beforeEach } from "bun:test";
import { clientValues } from "@/generated/client-values";

export function pinTradesOpen(): void {
  const built = clientValues.tradesClosed;
  beforeEach(() => {
    clientValues.tradesClosed = false;
  });
  afterEach(() => {
    clientValues.tradesClosed = built;
  });
}
