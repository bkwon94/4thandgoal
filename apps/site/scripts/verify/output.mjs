import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

/** A stop of a command: the exit code, the cause, and the command that fixes it. */
export class CliError extends Error {
  constructor(code, message, { next = "", usage = "" } = {}) {
    super(message);
    this.code = code;
    this.next = next;
    this.usage = usage;
  }
}

/*
 * The last lines of a failed command. A missing precondition (exit 2) ends with the next: line, so the agent reads the fix
 * last. Any other failure ends with the fail: line.
 */
export function failLines(error) {
  const lines = error.usage ? [error.usage] : [];
  const fail = `fail: ${error.message}`;
  const next = error.next ? [`next: ${error.next}`] : [];
  return error.code === 2 ? [...lines, fail, ...next] : [...lines, ...next, fail];
}

/* The lines of a failed browser action: the error: line, then one log: line per line of the Playwright call log. */
export function errorLines(error) {
  const [first, ...rest] = stripVTControlCharacters(error.message).split("\n");
  const start = rest.indexOf("Call log:");
  const log = start < 0 ? [] : rest.slice(start + 1).filter((line) => line.trim());
  return [`error: ${first}`, ...log.map((line) => `log: ${line}`)];
}

/* The distance of Levenshtein between two words: the count of one-letter edits from a to b. */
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

/* The name of the list that is nearest to the word. */
export function nearest(word, names) {
  return [...names].sort((a, b) => editDistance(word, a) - editDistance(word, b))[0];
}

/**
 * The path that a command prints: the form that the caller gave, so a relative flag prints relative and an absolute flag
 * prints absolute. The CLI never compares a path with the working folder, because a link in the path makes two forms.
 */
export function shownPath(given, ...names) {
  return join(given, ...names);
}

/* One argument as the shell reads it: a plain word stays, any other word gets single quotes. */
export function shellWord(word) {
  return /^[\w@%+=:,./-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`;
}
