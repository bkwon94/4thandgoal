/**
 * The CLI verify. bin/verify at the repo root starts it with the resolve hook of scripts/verify/hook.mjs. Run
 * bin/verify help for its commands.
 */
import { main } from "./verify/cli.mjs";

process.exit(await main(process.argv.slice(2)));
