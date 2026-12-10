# fast-loop: Evidence flags

The agent sets the action of each entry: `recorded again`, `fix group`, `disagree: <one line>`, or `open`. The Judge never reads this file.

## AT-11, question (a)

Question: the facts
Probability: 0.79
Reason: No file may show this fact of the Then line: "The three selections name the same groups." (shown at 0.21).
Action: recorded again

## AT-12, question (a)

Question: the facts
Probability: 0.97
Reason: No file may show this fact of the Then line: "The median wall time from the start of the run to the end of the gate job `check` is 180 s or less." (shown at 0.03).
Action: recorded again

## AT-13, question (a)

Question: the facts
Probability: 0.98
Reason: No file may show this fact of the Then line: "The median wall time to the end of the gate job `check` is 180 s or less." (shown at 0.02).
Action: recorded again

## AT-14, question (a)

Question: the facts
Probability: 0.97
Reason: No file may show this fact of the Then line: "The median wall time to the end of the gate job `check` is 30 s or less, and the tracker rule test ran in each run." (shown at 0.03).
Action: recorded again

## AT-17, question (a)

Question: the facts
Probability: 0.95
Reason: No file may show this fact of the Then line: "The job has no file under `.scratch/*/evidence/`, and its checkout step takes at least 30 s less than the median of 61 to 100 s before." (shown at 0.05).
Action: recorded again

## AT-18, question (a)

Question: the facts
Probability: 0.98
Reason: No file may show this fact of the Then line: "No job is skipped." (shown at 0.02).
Action: recorded again

## AT-19, question (d)

Question: the Observation
Probability: 0.78
Reason: No file may show this sentence of the Observation: "On the throwaway branch, the red run 48493323658 (a site unit test fails on purpose) ran check / deploy-sites-build green from 07:10:05 to 07:11:15Z beside the full run, and the job deploy with the echo was skipped; the green run 48494262526 ran the deploy job, which printed "The upload of cpc would run here" and the same for norcal; no Deploy API run started on either branch." (shown at 0.17, a result of the Then line at 0.94).
Action: disagree: the two run files and throwaway-green-echo.txt show each job, its times, and the echo line

## AT-20, question (a)

Question: the facts
Probability: 0.88
Reason: No file may show this fact of the Then line: "The full run time plus the median upload step time of the last 5 deploys is 5 min or less." (shown at 0.12).
Action: recorded again

## AT-25, question (a)

Question: the facts
Probability: 0.95
Reason: No file may show this fact of the Then line: "`Check` shows `api (1)` and `api (2)`, both green, and the slower shard ends at least 100 s before the old api job time of 280 to 370 s." (shown at 0.05).
Action: recorded again

## AT-27, question (a)

Question: the facts
Probability: 0.86
Reason: No file may show this fact of the Then line: "On the shards of a normal runner, the slowest browser step is at most 30 s longer than the fastest." (shown at 0.14).
Action: recorded again

## AT-29, question (a)

Question: the facts
Probability: 0.98
Reason: No file may show this fact of the Then line: "The build time of each shard is less than the 59 s baseline, and each kept candidate has its own saving in the evidence." (shown at 0.02).
Action: recorded again
