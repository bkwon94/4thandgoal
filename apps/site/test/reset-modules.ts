const KEPT = ["/node_modules/", "/apps/site/test/"];

export function resetModules(): void {
  for (const path of Object.keys(require.cache)) {
    if (!KEPT.some((part) => path.includes(part))) delete require.cache[path];
  }
}
