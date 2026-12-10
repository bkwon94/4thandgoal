# Skill text pointers

Kind: quick-win
Status: done
Branch: `win-skill-text-pointers`.
Source: the session of 2026-12-09.
Boundary: holds. 5 items of one kind; no new term or ADR; no moved seam; each done condition is one sentence.

## Items

### 1. Drop the dangling "below" words of three format lines

Done condition: `to-acceptance/format.md`, step 6 of `to-spec/SKILL.md`, and step 3 of `to-tickets/SKILL.md` no longer say "below" for a format that the file does not hold.
Method: text only.
Red: none, text only.
Green: at `0bf29cd7`, the diff of the text: `git show --stat 0bf29cd7` changes `to-acceptance/format.md`, `to-spec/SKILL.md`, and `to-tickets/SKILL.md`. A search of the three lines finds no "as below", "header below", or "format below".
Test verdict: none

### 2. Remove the empty shape heading of the quick format

Done condition: `quick/format.md` has no empty `## The shape` heading, and its first-write list counts from 1 to 7 with no gap.
Method: text only.
Red: none, text only.
Green: at `c45a33ee`, the diff of the text: `quick/format.md` has no `## The shape` heading, and the list of "The first write" counts from 1 to 7.
Test verdict: none

### 3. Drop the Node pointer to the Commits section

Done condition: No line of `implement/build.md` or `quick/SKILL.md` holds the text "(see Commits in AGENTS.md)".
Method: text only.
Red: none, text only.
Green: at `eb20efc2`, the diff of the text: `grep -rn "see Commits in AGENTS" .claude/plugin` prints nothing.
Test verdict: none

### 4. Drop the PR number from the screenshot rule

Done condition: The `NEEDS SCREENSHOT` line of `quick/SKILL.md` no longer holds the text "per the lesson of PR #40".
Method: text only.
Red: none, text only.
Green: at `ebf4447d`, the diff of the text: `grep -rn "lesson of PR" .claude/plugin` prints nothing.
Test verdict: none

### 5. Name both run kinds in step 1 of the Retro

Done condition: Item 1 under Step 1 of `retro/SKILL.md` starts with "For a quick run and for a spec build," in place of "For both,".
Method: text only.
Red: none, text only.
Green: at `d6d4abfb`, the diff of the text: item 1 under Step 1 of `retro/SKILL.md` starts with "For a quick run and for a spec build,".
Test verdict: none

## Smoke

Smoke: none, no site or API change.

## Comments

- Closes with the squash merge of the PR of `win-skill-text-pointers`. Commits: `0bf29cd7`, `c45a33ee`, `eb20efc2`, `ebf4447d`, `d6d4abfb`. Date: 2026-12-09.
- `make check-fast BASE=main` passes, and each item is text only, so no loop ran.
- Five flags of the prompt audit stay open for Brian: the format lines that only a Rule test holds (ADR 0040), the approval count of `plan/build-out.md`, the step numbers of the Retro, the skill name `prototype`, and the subagent per item of `4ag:quick`.
- Read 23 files: the 18 files under .claude/plugin/skills/, AGENTS.md, docs/agents/issue-tracker.md, docs/adr/0033-a-quick-run-skips-the-spec-flow.md, GLOSSARY.md, .scratch/quick-wins/stale-agent-text.md.
