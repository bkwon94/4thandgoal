# 02: The select rule covers the site files that tests read

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-1, AT-4, AT-5, AT-9 and AT-10.

**App:** site

**What to build:** The site groups use Bun `--changed` with a base, plus path globs for fixtures, client files, CSS, and client data. A rule test over the real tree fails on a path that no glob selects.

**Blocked by:** 01.

**Status:** ready-for-agent

- [ ] The rule gives the groups of AT-1, AT-4, AT-5, and AT-9.
- [ ] The rule test over the real tree is green, and it goes red on the throwaway commit of AT-10.
- [ ] Each of the site test files that read files with `fs` has a glob or a reason in the rule test.
- [ ] `make check-fast` passes.

## Comments
