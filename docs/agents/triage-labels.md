# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |
| none                       | `in-review`          | Built, and waits in an open PR |
| none                       | `blocked`            | No agent can build it now; the comment says why |

## The queue labels

The queue is a Todoist project (ADR 0032). Each open task has one status label, and the label has the same
name as the status. `scripts/queue.py` writes and reads each label. See "The queue" in `docs/agents/issue-tracker.md`.

| Status            | Queue label       | Who sets it                                  |
| ----------------- | ----------------- | -------------------------------------------- |
| `needs-triage`    | `needs-triage`    | `queue.py add`, on each new task            |
| `ready-for-human` | `ready-for-human` | `queue.py wait`, on each wait task          |
| `blocked`         | `blocked`         | the Merge sweep, on the wait task of a PR closed with no merge |
| other triage      | the same name     | Brian                                        |

The Merge sweep completes a task when its PR merges. `queue.py pull` writes a triage label of Brian into the `Status:` line of a ticket of an old feature.

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.
