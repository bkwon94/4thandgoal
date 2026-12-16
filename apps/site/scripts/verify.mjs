import { main } from "./verify/cli.mjs";

process.exit(await main(process.argv.slice(2)));
