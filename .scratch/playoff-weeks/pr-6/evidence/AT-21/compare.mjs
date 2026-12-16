// Compares the visible text of /rankings/, /2026/managers/, and each manager page of two static exports.
// Usage: bun compare.mjs <base out folder> <head out folder>
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SKIP = new Set(["script", "style", "noscript", "template", "head"]);

async function visibleText(file) {
  const text = [];
  let skip = 0;
  const rewriter = new HTMLRewriter()
    .on("*", {
      element(el) {
        if (SKIP.has(el.tagName)) {
          skip++;
          el.onEndTag(() => skip--);
        }
      },
    })
    .onDocument({
      text(chunk) {
        if (skip === 0) text.push(chunk.text);
      },
    });
  await rewriter.transform(new Response(readFileSync(file, "utf8"))).text();
  return text.join("").replace(/\s+/g, " ").trim();
}

function pages(out) {
  const managers = join(out, "2026", "managers");
  const rosters = existsSync(managers)
    ? readdirSync(managers)
        .filter((name) => /^\d+$/.test(name))
        .sort((a, b) => Number(a) - Number(b))
        .map((name) => `2026/managers/${name}`)
    : [];
  return ["rankings", "2026/managers", ...rosters];
}

const [base, head] = process.argv.slice(2);
const list = pages(base);
let total = 0;
if (list.join() !== pages(head).join()) {
  console.log(`page list differs: base ${list.join(" ")} head ${pages(head).join(" ")}`);
  total++;
}
for (const page of list) {
  const a = await visibleText(join(base, page, "index.html"));
  const b = await visibleText(join(head, page, "index.html"));
  const diff = a === b ? 0 : 1;
  total += diff;
  console.log(`/${page}/: ${diff} differences, ${a.length} chars of text`);
  if (diff) {
    const at = [...a].findIndex((ch, i) => ch !== b[i]);
    console.log(`  text at ${at}: base "${a.slice(at, at + 80)}" head "${b.slice(at, at + 80)}"`);
  }
}
console.log(`${list.length} pages, ${total} differences`);
if (total > 0) process.exitCode = 1;
