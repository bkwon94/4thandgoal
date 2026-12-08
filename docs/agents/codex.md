# Codex

This runbook sets up Codex to run the 4ag flow in this repo.
Brian does each step by hand, once. Each step gives the reason, the exact values, and a check.

Do the steps in order. Run the check of each step before the next one. If a check fails, stop.

## 1. Trust the project in Codex

Why: Codex loads the project `.codex/config.toml` only for a trusted project. Without it, the profile `4ag` does not apply.

`~/.codex/config.toml` holds these lines. Write the key as the absolute path of the main checkout, such as the output of `cd ~/repos/4thandgoal && pwd`. Codex matches the key exactly and does not expand `~`.

```
[projects."<absolute path of the main checkout>"]
trust_level = "trusted"
```

Check: run `codex doctor` at the root of the main checkout. It shows `restricted fs + enabled network · approval Never`.

## 2. Start Codex at the main checkout root

Why: Codex in a linked worktree cannot write its own gitdir, so it cannot commit. The other worktrees also sit outside its workspace.

**Warning: never start Codex in a worktree.** A session there cannot commit, and `4ag:implement` stops mid-build.

```
cd ~/repos/4thandgoal && codex
```

Check: run `pwd` before you start Codex. It prints `~/repos/4thandgoal`.

To call a skill, type `$` and the part of the name after the colon, such as `$plan`, then choose `4ag:plan` from the list. The list does not match `$4ag`. A full `$4ag:plan` typed and sent also loads the skill.

A running Codex keeps the skill list that it read at its start. Quit Codex and start it again after a change to `.agents/skills/` or to `~/.codex/config.toml`.

## 3. Add the skill `research`

Why: `4ag:plan` checks for the skill `research`. In Codex, a skill counts when `~/.agents/skills/<name>/SKILL.md` exists. Codex lists it as `mattpocock-skills:research`, the same name as in Claude, because the link resolves into the Claude plugin cache and Codex keeps one entry for each real path.

Run the `ln` one time only. A second run puts a link inside the target folder, and the check then reads a wrong path.

The source is in the cache of the `mattpocock-skills` plugin. The path holds a version number. Change `1.3.1` if the plugin updates.

```
mkdir -p ~/.agents/skills && ln -s ~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/engineering/research ~/.agents/skills/research
```

Check: `test -f ~/.agents/skills/research/SKILL.md && echo ok` prints `ok`.

## 4. Add the GitHub ruleset on `main`

Why: the ruleset stops a push to `main` from any agent, in Claude and in Codex. It needs the check `verdict`. The Repository admin role on the bypass list lets the weekly `publish` still push.

In the repo `bkwon94/4thandgoal`, open Settings, Rules, Rulesets, New branch ruleset. Set these values:

- Ruleset name: `main`
- Enforcement status: Active
- Target branches: Add target, Include default branch
- Rule: Require status checks to pass, with the check `verdict`
- Rules: Restrict deletions, Block force pushes, and Require a pull request before merging, with 0 approvals
- Bypass list: Repository admin, with the mode Always

Click Create.

Check 1: this command lists the ruleset with the enforcement `active`.

```
gh api repos/bkwon94/4thandgoal/rulesets --jq '.[] | [.name,.enforcement] | @tsv'
```

Expected output: `main	active`

Check 2: replace `<id>` with the id of the ruleset. Get the id from `gh api repos/bkwon94/4thandgoal/rulesets --jq '.[].id'`.

```
gh api repos/bkwon94/4thandgoal/rulesets/<id> --jq '.rules, .bypass_actors, .conditions'
```

The output holds the rules `deletion`, `non_fast_forward`, `required_status_checks`, and `pull_request`, and names `verdict` in `required_status_checks`. It shows the admin role, `actor_id` 5, with `bypass_mode` `always`. It shows `~DEFAULT_BRANCH` in `conditions.ref_name.include`.

## 5. Turn off the cached 4ag plugin in Codex

Why: a cached copy of the plugin lists each `4ag:` skill a second time. Codex then loads neither skill for a plain `$4ag:<name>`, and the cached copy goes stale after each change to a skill. The `.agents/skills/` links of the repo replace it.

In `~/.codex/config.toml`, set these two values:

```
[plugins."4ag@4ag-local"]
enabled = false

[plugins."cpc@cpc-local"]
enabled = false
```

`cpc@cpc-local` is the old name of the same plugin, at the old folder `~/repos/cpcfantasyfootball`.

Check: in a checkout that holds `.agents/skills/`, `codex debug prompt-input "hi" | grep -o '\\n- 4ag:[a-z-]*:' | sort | uniq -c` shows each of the eight skills with the count 1.

## 6. Add the skill `diagnosing-bugs`

Why: `4ag:quick` checks for the skill `diagnosing-bugs`. In Codex, a skill counts when `~/.agents/skills/<name>/SKILL.md` exists. Codex lists it as `mattpocock-skills:diagnosing-bugs`, the same name as in Claude.

Run the `ln` one time only. A second run puts a link inside the target folder, and the check then reads a wrong path.

The source is in the cache of the `mattpocock-skills` plugin. The path holds a version number. Change `1.3.1` if the plugin updates.

```
mkdir -p ~/.agents/skills && ln -s ~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/engineering/diagnosing-bugs ~/.agents/skills/diagnosing-bugs
```

Check: `test -f ~/.agents/skills/diagnosing-bugs/SKILL.md && echo ok` prints `ok`.
