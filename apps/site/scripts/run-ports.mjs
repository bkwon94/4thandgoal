/* The file in apiOut where the test of a run names the URL of each server that it started, one per line. Playwright loads
   this module in the specs as CommonJS, so it holds only the constant. */
export const PORTS_FILE = "run.ports";
