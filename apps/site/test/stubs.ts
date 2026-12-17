const globals = new Map<string, { had: boolean; value: unknown }>();
const envs = new Map<string, string | undefined>();

export function stubGlobal(name: string, value: unknown): void {
  const scope = globalThis as Record<string, unknown>;
  if (!globals.has(name)) globals.set(name, { had: name in scope, value: scope[name] });
  scope[name] = value;
}

export function stubEnv(name: string, value: string | undefined): void {
  if (!envs.has(name)) envs.set(name, process.env[name]);
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

export function restoreStubs(): void {
  const scope = globalThis as Record<string, unknown>;
  for (const [name, real] of globals) {
    if (real.had) scope[name] = real.value;
    else delete scope[name];
  }
  globals.clear();
  for (const [name, real] of envs) {
    if (real === undefined) delete process.env[name];
    else process.env[name] = real;
  }
  envs.clear();
}
