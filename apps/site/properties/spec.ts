/**
 * The specification of a property run (ADR 0044). Bombadil checks each exported property in each state, and picks each
 * action from the exported action generators. `bin/verify property-run` passes this file to Bombadil.
 */
import { actions, extract, registerCustomAction, weighted } from "@antithesishq/bombadil/browser";
import { defaultActions } from "@antithesishq/bombadil/browser/defaults";

export {
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from "@antithesishq/bombadil/browser/defaults/properties";

const PASSPHRASE_KEY = "cpc.passphrase";
const LOCAL_PASSPHRASE = "localtest";

const keepPassphrase = registerCustomAction("keepPassphrase", async (_document, window) => {
  window.localStorage.setItem(PASSPHRASE_KEY, LOCAL_PASSPHRASE);
});

const keptPassphrase = extract((state) => state.window.localStorage.getItem(PASSPHRASE_KEY));

const firstAction = actions(() =>
  keptPassphrase.current === LOCAL_PASSPHRASE ? [] : [keepPassphrase()],
);

export const siteActions = weighted([
  [1000, firstAction],
  [1, defaultActions],
]);
