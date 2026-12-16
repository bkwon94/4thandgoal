import { existsSync, readFileSync } from "node:fs";

type Schema<T> = { parse: (data: unknown) => T };

export function parseVersioned<T>(
  file: string,
  version: number | readonly number[],
  schema: Schema<T>,
): T {
  const data = JSON.parse(readFileSync(file, "utf8")) as { schema_version?: unknown };
  const versions: readonly number[] = typeof version === "number" ? [version] : version;
  if (!versions.includes(data.schema_version as number)) {
    throw new Error(
      `${file} has schema_version ${String(data.schema_version)}, but this site reads schema_version ${versions.join(" or ")}.`,
    );
  }
  return schema.parse(data);
}

export function readPublished<T>(
  file: string,
  version: number | readonly number[],
  schema: Schema<T>,
): T | null {
  return existsSync(file) ? parseVersioned(file, version, schema) : null;
}
