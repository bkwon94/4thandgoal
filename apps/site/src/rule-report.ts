export type Offense = {
  path: string;
  line: number | string;
  ruleId: string;
  what: string;
  rule: string;
  adr: string;
  fix: string;
};

function format(offense: Offense): string {
  return [
    `${offense.path}:${offense.line}  ${offense.ruleId}`,
    `  ${offense.what}`,
    `  Rule: ${offense.rule} (${offense.adr}).`,
    `  Fix: ${offense.fix}`,
  ].join("\n");
}

export function report(offenses: Offense[]): string {
  const count = `${offenses.length} ${offenses.length === 1 ? "offense" : "offenses"}.`;
  return [count, ...offenses.map(format)].join("\n\n");
}
