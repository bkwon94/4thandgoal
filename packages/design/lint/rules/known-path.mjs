export function knownPath(filename, known) {
  const path = filename.replaceAll("\\", "/");
  return Object.keys(known).find((key) => path.endsWith(`/${key}`));
}
