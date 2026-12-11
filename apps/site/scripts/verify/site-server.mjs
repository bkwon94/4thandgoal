/** The site server of an instance: a detached process that serves the copy of the export in the instance folder. */
import { serveDir } from "../../e2e/serve.ts";

const [dir, port] = process.argv.slice(2);
const server = await serveDir(dir, Number(port));
console.log(`site ${server.url} serves ${dir}`);
