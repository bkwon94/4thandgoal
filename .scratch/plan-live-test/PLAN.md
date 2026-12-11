# Plan live test: the plan

This feature is a test of the check `verdict` on a plan file. The PR closes with no merge.

## PR-1: The check verdict reads a plan file

- [ ] Depends on: none
- [ ] Files: `.scratch/plan-live-test/`
- [ ] Change: none. The PR holds only this plan file.
- [ ] Result: the check `verdict` reads the test of this file.
- [ ] Unit: n/a: the PR changes no code.
- [ ] Live:

AT-1: The check verdict is red with no VERDICTS.md and green with one
Flow: none: the test reads a commit status, not the site.
When: the PR has this plan file and no `VERDICTS.md`, and then gets one.
Then: the status `verdict` is failure first, and success after the push of `VERDICTS.md`.

- [ ] Perf: n/a: the PR changes no code.
