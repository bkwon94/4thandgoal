# ui-sdk-everywhere: Evidence flags

The agent sets the action of each entry: `recorded again`, `fix group`, `disagree: <one line>`, or `open`. The Judge never reads this file.

## AT-2, question (a)

Question: the facts
Probability: 0.71
Reason: No file may show this fact of the Then line: "each open state has a shot at each of the 4 viewports, and the report shows 0 failed shots" (shown at 0.29).
Action: disagree: shots.txt lists 28 passed and 4 skipped open-state shots (the 4 skips are the Revision of AT-2), and the compare pass ends "64 passed" with 0 failed.

## AT-3, question (a)

Question: the facts
Probability: 0.71
Reason: No file may show this fact of the Then line: "the run fails, with at least 1 failed shot of `/2026/week-12/` or `/analyze/`" (shown at 0.29).
Action: recorded again

## AT-3, question (d)

Question: the Observation
Probability: 0.78
Reason: No file may show this sentence of the Observation: "The failed shots include `route /2026/week-12/` and `route /analyze/` at each of the 4 viewports." (shown at 0.20, a result of the Then line at 0.98).
Action: recorded again

## AT-5, question (a)

Question: the facts
Probability: 0.83
Reason: No file may show this fact of the Then line: "the only changes of a direct dependency are `@ui-sdk/react` and `@ui-sdk/core` at exactly `0.1.0-beta.24` with no caret, and `@base-ui/react` gone from each `package.json` and from the lock file" (shown at 0.17).
Action: disagree: output.txt holds each package.json diff and the lock lines of ui-sdk and Base UI; the Judge reads the extra workspace entry of packages/league/site there.

## AT-8, question (a)

Question: the facts
Probability: 0.88
Reason: No file may show this fact of the Then line: "each spec passes, with 0 failed tests and 0 retries" (shown at 0.12).
Action: recorded again

## AT-19, question (d)

Question: the Observation
Probability: 0.83
Reason: No file may show this sentence of the Observation: "There, from +4 ms the button reads "Grading…", `aria-disabled="true"`, `aria-busy="true"`, until the grade shows at +23.5 s, where the result view replaces the button." (shown at 0.13, a result of the Then line at 0.95).
Action: recorded again

## AT-8, question (a)

Question: the facts
Probability: 0.87
Reason: No file may show this fact of the Then line: "each spec passes, with 0 failed tests and 0 retries" (shown at 0.13).
Action: disagree: summary.txt shows "109 passed", "1 skipped", 0 lines marked ✘, EXIT 0, and the command sets --retries=0.
