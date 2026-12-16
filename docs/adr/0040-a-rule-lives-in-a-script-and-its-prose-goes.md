# A rule lives in a script, and its prose goes

This ADR amends ADRs 0016, 0019, and 0033. ADR 0016 says that a rule with no check is no rule. The workflow text of the
agents still held about half its bytes as rules that a script can hold: the `AGENTS.md` files, `docs/agents/`, and the
`4ag` skills. An agent read each rule on each run, could skip it, and nothing failed. The prose also went stale. We
decided that each rule that a script can hold moves into a script, and its prose goes in full.

## Two kinds of script

- **A Rule test** fails when the repo breaks a rule. It prints each Offense in the report shape of ADR 0016, with the
  rule and the fix, so the agent needs no prose to fix it. A Rule test leaves no line in the text.
- **A Step script** does one sequence of steps of a skill. The skill keeps one line for it: "Run `<command>`." The
  command is `python3 scripts/<name>.py <arguments>`, the same in Claude Code and in Codex. A Step script uses only the
  Python standard library, starts no subagent, and calls no harness tool. Exit code 0 means done. Exit code 1 means an
  Offense or a gap, and the output gives the fix.

The reason for each rule lives in its script, not in the text. A Python script keeps it in its docstring. A `.mjs` script holds no comment, so it gives the reason in the rule and fix text that it prints.

## The full delete

The change that adds a Rule test or a Step script also deletes the prose that it replaces, in the same merge. A judgment
call stays as prose, and no change rewrites it. No test asserts that a line of prose exists, because such a test pins the
text in place.

## The limits

- **The cap of 120 lines.** A script has 120 lines of code or fewer, without its tests and its docstring. Over the cap,
  the work stops and Brian decides: split the script, raise the cap for it, or cut the candidate.
- **The limit of 1 second of CPU time.** The hook runs the scripts lane in full on each commit, and the hook stays under
  30 seconds. So each test file of the scripts lane uses 1 second of CPU time or less, with its child processes. The
  limit counts CPU time, not clock time, because clock time changes at random with the load of the Mac.
  `scripts/scripts_lane.py` runs the lane and fails a slow file. A file that was slow before the limit sits in its list,
  with its CPU time.
- **The folder for slow tests.** A test of a Step script that uses more than 1 second of CPU time moves to
  `scripts/slow/`. The full check of the root scripts runs it, and the hook does not. The fast tests of the same script
  stay in the lane. A test that runs git child processes is the usual case. The folder has an `__init__.py`, so
  `unittest discover` in the full check reaches it, and the scripts lane reads only `scripts/test_*.py`.

## The guard of `main` (amends ADR 0019)

The prek hook runs `scripts/main_guard.py`. It stops each local commit on `main`, from an agent or from Brian. The one
exception is a commit of only the three publish folders, with the path list of the rule `publish/scope`. No variable
and no flag opens the guard.

## The quick Judge (amends ADR 0033)

The quick Judge reads and writes the quick file. It edits only the `Test verdict:` line of each item in its brief. It
reads no other file, except the images that ADR 0033 already allows. A Step script checks the diff of the quick file, so
the orchestrator writes no verdict word.

We rejected two alternatives:

- **Keep the prose beside the script.** The two would disagree, and the agent would still pay for the prose.
- **A cap that compares the script with its prose.** One line of prose is shorter than almost any check, so the compare
  removes almost every candidate.
