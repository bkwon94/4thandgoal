/* The types of the wrapper of a run, for the specs that name the ports of their run. */
export const PORTS_FILE: string;
export function runCommand(
  name: string,
  command: string[],
  env: NodeJS.ProcessEnv,
  apiOut: string,
  log?: (line: string) => void,
): Promise<number>;
export function runProject(project: string, env: NodeJS.ProcessEnv, apiOut: string): Promise<never>;
