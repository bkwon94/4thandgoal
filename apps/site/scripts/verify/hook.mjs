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
