Source: .scratch/agent-text-checks/RECORD.md at 49398ffb, the section "AT-53". Copied as it is. The runs of that section are at aaca3664 or 57ddb376, as the file says.

## AT-53: the size of the text at the end

Command: `wc -c` on the 29 in-scope files at the head of the Spec branch. The start column is `git ls-tree -r -l f850659e`. The spec adds no file to the scope list.

| File | Start | End | Change |
| --- | ---: | ---: | ---: |
| `AGENTS.md` | 7189 | 6754 | -435 |
| `apps/site/AGENTS.md` | 10179 | 9408 | -771 |
| `apps/pipeline/AGENTS.md` | 2720 | 2720 | 0 |
| `.codex/config.toml` | 1945 | 1924 | -21 |
| `docs/agents/codex.md` | 5331 | 4399 | -932 |
| `docs/agents/domain.md` | 1531 | 1531 | 0 |
| `docs/agents/issue-tracker.md` | 7946 | 7589 | -357 |
| `docs/agents/state.md` | 1265 | 975 | -290 |
| `docs/agents/triage-labels.md` | 2582 | 2498 | -84 |
| `implement/SKILL.md` | 4660 | 3916 | -744 |
| `implement/build.md` | 7963 | 6346 | -1617 |
| `implement/evidence.md` | 14000 | 13934 | -66 |
| `implement/judge.md` | 7678 | 7460 | -218 |
| `implement/pr.md` | 5071 | 5284 | 213 |
| `plan/SKILL.md` | 5062 | 4897 | -165 |
| `plan/build-out.md` | 1203 | 1203 | 0 |
| `plan/formats.md` | 1821 | 1072 | -749 |
| `quick/SKILL.md` | 14508 | 13845 | -663 |
| `quick/format.md` | 8202 | 6499 | -1703 |
| `quick/judge.md` | 5696 | 5806 | 110 |
| `retro/SKILL.md` | 10448 | 6575 | -3873 |
| `review/SKILL.md` | 5750 | 4944 | -806 |
| `review/github.md` | 3096 | 1920 | -1176 |
| `to-acceptance/SKILL.md` | 2898 | 2733 | -165 |
| `to-acceptance/format.md` | 1297 | 103 | -1194 |
| `to-spec/SKILL.md` | 2451 | 2048 | -403 |
| `to-tickets/SKILL.md` | 3427 | 2747 | -680 |
| `verify/SKILL.md` | 5603 | 5603 | 0 |
| `verify/flows.json` | 6842 | 6842 | 0 |
| **Total** | **158364** | **141575** | **-16789** |

The end total is 141575 bytes. That is 16789 bytes, or 10.6 percent, less than the start.
