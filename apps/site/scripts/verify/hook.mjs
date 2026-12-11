/**
 * The resolve hook of the CLI verify. The modules of e2e/ import each other with no file extension, as Playwright and Bun
 * allow, and plain Node does not. Load it with node --import, before the first import of a module of e2e/.
 */
import { registerHooks } from "node:module";

const ENDINGS = [".ts", ".tsx", "/index.ts"];

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND" && error.code !== "ERR_UNSUPPORTED_DIR_IMPORT")
        throw error;
      for (const ending of ENDINGS) {
        try {
          return nextResolve(specifier + ending, context);
        } catch {}
      }
      throw error;
    }
  },
});
