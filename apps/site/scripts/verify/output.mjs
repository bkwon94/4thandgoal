import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

export class CliError extends Error {
  constructor(code, message, { next = "", usage = "" } = {}) {
    super(message);
    this.code = code;
    this.next = next;
    this.usage = usage;
  }
}

export function failLines(error) {
  const lines = error.usage ? [error.usage] : [];
  const fail = `fail: ${error.message}`;
  const next = error.next ? [`next: ${error.next}`] : [];
  return error.code === 2 ? [...lines, fail, ...next] : [...lines, ...next, fail];
}

export function errorLines(error) {
  const [first, ...rest] = stripVTControlCharacters(error.message).split("\n");
  const start = rest.indexOf("Call log:");
  const log = start < 0 ? [] : rest.slice(start + 1).filter((line) => line.trim());
  return [`error: ${first}`, ...log.map((line) => `log: ${line}`)];
}

export function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

export function nearest(word, names) {
  return [...names].sort((a, b) => editDistance(word, a) - editDistance(word, b))[0];
}

export function shownPath(given, ...names) {
  return join(given, ...names);
}

export function shellWord(word) {
  return /^[\w@%+=:,./-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`;
}
