# Stale agent text and two doc checks

Kind: quick-win
Status: in-progress
Branch: `win-stale-agent-text`.
Source: the session of 2026-12-07. The audit is in `.scratch/quick-wins/stale-agent-text/inventory/`.
Boundary: holds. 4 items of one kind; no new term or ADR; no moved seam; each done condition is one sentence.

## Items

### 1. Remove the done runbook of the folder move

Done condition: `docs/agents/folder-move.md` is gone, and `rg -l folder-move` outside `.scratch/` finds no link to it.
Method: text only.
Red: none, text only.
Green: at `8c4ba800`, the diff of the text: `git show --stat 8c4ba800` deletes `docs/agents/folder-move.md`. `rg -l folder-move --glob '!.scratch/**'` prints nothing.
Test verdict: none

### 2. A README names only paths that exist

Done condition: a rule test fails when a `README.md` under `apps/` or `packages/` names a repo path in backticks that does not exist, and it passes on every README of the repo.
Method: tdd
Red: at `e58d94fc` with `scripts/test_readme_paths.py` of `4d46ef17`, `python3 -B -m unittest discover -s scripts -p 'test_readme_paths.py'`

```text
FAIL: test_each_path_a_readme_names_exists (test_readme_paths.TheReadmePathRule.test_each_path_a_readme_names_exists)
apps/site/README.md:99  readme/missing-path
packages/design/site/ui/README.md:23  readme/missing-path
packages/week/python/src/week/sheet/README.md:22  readme/missing-path
Ran 1 test in 5.572s
FAILED (failures=1)
```

Green: at `4d46ef17`, `python3 -B -m unittest discover -s scripts -p 'test_readme_paths.py'`

```text
Ran 1 test in 5.484s
OK
```
Test verdict: pending

### 3. The ADR index lists each ADR file

Done condition: a rule test fails when a file in `docs/adr/` has no link in `docs/adr/README.md`, and it passes on the repo.
Method: tdd
Red: at `9c84c9b0` with `scripts/test_adr_index.py` of `45879afb`, `python3 -B -m unittest discover -s scripts -p 'test_adr_index.py'`. The hook runs this test, so the loop and the fix share the commit `45879afb`. The output is cut to the first and last offenses.

```text
FAIL: test_each_adr_file_is_linked_and_each_link_resolves (test_adr_index.TheAdrIndexRule.test_each_adr_file_is_linked_and_each_link_resolves)
docs/adr/README.md:1  adr/not-indexed
  docs/adr/0022-a-client-is-one-root-folder-that-both-apps-read.md has no link in docs/adr/README.md.
  Rule: the ADR index links each ADR file (docs/adr/0016-the-rules-are-checks.md).
  Fix: add a row for 0022-a-client-is-one-root-folder-that-both-apps-read.md to the table in docs/adr/README.md.
... 18 more offenses, among them both 0031 files, 0037-the-season-sim..., and 0038-the-value-screen...
docs/adr/README.md:1  adr/not-indexed
  docs/adr/0039-the-whole-site-is-built-from-ui-sdk.md has no link in docs/adr/README.md.
Ran 1 test in 0.009s
FAILED (failures=1)
```

Green: at `45879afb`, `python3 -B -m unittest discover -s scripts -p 'test_adr_index.py'`

```text
Ran 1 test in 0.009s
OK
```
Test verdict: pending

### 4. Fix the stale claims of the audit

Done condition: each STALE claim in `inventory/inv-1.md` to `inv-5.md` outside `docs/adr/` is true against the code or removed.
Method: text only.
Red: pending
Green: pending
Test verdict: pending

## Smoke

Smoke: pending

## Comments
