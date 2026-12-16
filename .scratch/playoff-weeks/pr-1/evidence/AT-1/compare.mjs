// Compares the week pages of two static exports: the visible text, the region names, and the rail links.
// Usage: bun compare.mjs <base out folder> <head out folder>
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SKIP = new Set(["script", "style", "noscript", "template", "head"]);

async function read(file) {
  const html = readFileSync(file, "utf8");
  const ids = new Map();
  const open = [];
  const text = [];
  const regions = [];
  const rail = [];
  let skip = 0;
  let inRail = false;
  let link = null;
  const rewriter = new HTMLRewriter()
    .on("*", {
      element(el) {
        if (SKIP.has(el.tagName)) {
          skip++;
          el.onEndTag(() => skip--);
        }
        const id = el.getAttribute("id");
        if (id) {
          const entry = { id, text: "" };
          open.push(entry);
          el.onEndTag(() => {
            open.splice(open.indexOf(entry), 1);
            ids.set(id, entry.text.replace(/\s+/g, " ").trim());
          });
        }
        const isRegion = el.getAttribute("role") === "region" || el.tagName === "section";
        const label = el.getAttribute("aria-label");
        const by = el.getAttribute("aria-labelledby");
        if (isRegion && (label || by)) regions.push({ label, by });
        if (el.tagName === "nav" && label === "Chapters") {
          inRail = true;
          el.onEndTag(() => (inRail = false));
        }
        if (inRail && el.tagName === "a") {
          link = { href: el.getAttribute("href"), text: "" };
          rail.push(link);
          el.onEndTag(() => (link = null));
        }
      },
      text(chunk) {
        if (skip > 0) return;
        text.push(chunk.text);
        for (const entry of open) entry.text += chunk.text;
        if (link) link.text += chunk.text;
      },
    });
  await rewriter.transform(new Response(html)).text();
  return {
    text: text.join("").replace(/\s+/g, " ").trim(),
    regions: regions.map(({ label, by }) =>
      label ?? by.split(" ").map((id) => ids.get(id) ?? `#${id}`).join(" "),
    ),
    rail: rail.map(({ href, text }) => `${text.trim()} ${href}`),
  };
}

function weekPages(out) {
  return readdirSync(out)
    .filter((season) => /^\d{4}$/.test(season))
    .flatMap((season) =>
      readdirSync(join(out, season))
        .filter((week) => /^week-\d{2}$/.test(week) && existsSync(join(out, season, week, "index.html")))
        .map((week) => `${season}/${week}`),
    )
    .sort();
}

const [base, head] = process.argv.slice(2);
const pages = weekPages(base);
const headPages = weekPages(head);
if (pages.join() !== headPages.join()) {
  console.log(`page list differs: base ${pages.join(" ")} head ${headPages.join(" ")}`);
  process.exitCode = 1;
}
let total = 0;
for (const page of pages) {
  const a = await read(join(base, page, "index.html"));
  const b = await read(join(head, page, "index.html"));
  const diffs = [];
  if (a.text !== b.text) {
    const at = [...a.text].findIndex((ch, i) => ch !== b.text[i]);
    diffs.push(`text at ${at}: base "${a.text.slice(at, at + 80)}" head "${b.text.slice(at, at + 80)}"`);
  }
  if (a.regions.join("|") !== b.regions.join("|")) diffs.push(`regions: base ${a.regions.join(", ")} head ${b.regions.join(", ")}`);
  if (a.rail.join("|") !== b.rail.join("|")) diffs.push(`rail: base ${a.rail.join(", ")} head ${b.rail.join(", ")}`);
  total += diffs.length;
  console.log(`/${page}/: ${diffs.length} differences, ${a.text.length} chars of text, ${a.regions.length} regions, ${a.rail.length} rail links`);
  console.log(`  regions: ${a.regions.join(", ")}`);
  console.log(`  rail: ${a.rail.join(", ")}`);
  for (const diff of diffs) console.log(`  ${diff}`);
}
console.log(`${pages.length} pages, ${total} differences`);
if (total > 0) process.exitCode = 1;
