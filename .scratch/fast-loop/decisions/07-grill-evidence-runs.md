# 07: Where the agent evidence runs go

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** 02

**Status:** done

## Question

The evidence runs and the smoke runs boot Next builds, Playwright, and the local API on the Mac. Choose one:

1. They move to a GitHub job on the spec branch, and the agent reads the files that the job uploads.
2. They stay local, but run lighter, for example with one client, one build that each test shares, and no dev server left open.

The baseline from ticket 02 sets the size of the gain. The rule still holds that no unmerged branch deploys to Fly for an acceptance test.

## Decision

Brian chose option 3 on 2026-11-29. The evidence runs and the smoke runs stay on the Mac.

1. Each run is lighter. It reuses one build per client, keeps one browser open for all its shots, and stops every server that it starts.
2. A lock on the Mac caps the evidence runs and smoke runs that go at the same time. The next run waits for a free slot.
3. The lock logs each wait time, so the cap can change with real numbers. Ticket 08 sets the cap.

The reasons:

- One run is already light. Ticket 02 measured 25 to 31 s, a peak of 3.3 GB, and no swap growth. The load comes from many runs at the same time.
- Brian asked whether a cap backs up the agents. One run takes about 30 s, so with a cap of 3 and 6 agents, the worst wait is about 30 to 60 s. With no cap, parallel runs make tests fail their 5 s timeouts, and each failed run must run again.
- A GitHub job has about 85 s of fixed cost before the first shot, and each round takes about 2 to 4 min. Its jobs also use the free limit of 20 jobs and slow `Check`.
- The evidence of a site test needs the local API, and no unmerged branch deploys to Fly for an acceptance test.
