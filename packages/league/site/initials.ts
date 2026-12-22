export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  if (words.length > 0)
    return words
      .slice(0, 2)
      .map((word) => Array.from(word)[0]!.toUpperCase())
      .join("");
  return Array.from(name.trim())[0] ?? "";
}
