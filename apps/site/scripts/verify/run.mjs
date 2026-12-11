/** The command run: it records one terminal command as an evidence file, output.txt. */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { shellWord, shownPath } from "./output.mjs";

const NOT_FOUND = 127;

function record(command, cwd) {
  return new Promise((done) => {
    let stdout = "";
    let stderr = "";
    const child = spawn(command[0], command.slice(1), { cwd, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      process.stdout.write(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      process.stderr.write(chunk);
    });
    child.on("error", (error) =>
      done({ stdout, stderr: `${stderr}${error.message}\n`, code: NOT_FOUND }),
    );
    child.on("close", (code, signal) => done({ stdout, stderr, code: code ?? `signal ${signal}` }));
  });
}

const block = (text) => (text === "" || text.endsWith("\n") ? text : `${text}\n`);

export async function runCommand({ flags, rest }, { cwd, write }) {
  const folder = resolve(cwd, flags.out);
  const line = rest.map(shellWord).join(" ");
  const { stdout, stderr, code } = await record(rest, cwd);
  mkdirSync(folder, { recursive: true });
  const file = join(folder, "output.txt");
  writeFileSync(
    file,
    `$ ${line}\n--- stdout\n${block(stdout)}--- stderr\n${block(stderr)}exit code: ${code}\n`,
  );
  const shown = shownPath(flags.out, "output.txt");
  if (code === 0) {
    write(`ok: ${line} exited 0; wrote ${shown}`);
    return 0;
  }
  write(`fail: ${line} exited ${code}; wrote ${shown}`);
  return 1;
}
