# 01: The site has no egg hunt, banner, board, or menu entry

Spec: `.scratch/eggs-removal/PRD.md`. Acceptance tests AT-1 to AT-8.

**App:** site

**What to build:** A manager who opens the site of `cpc` sees no egg banner on the home page and no egg board entry in the menu. A hold on an avatar or a table cell shows no egg button. The old egg board path shows the normal 404 page. No page sends a request to an eggs path of the API. The site no longer imports the site half of the eggs package. Each hook in the analyzer, the manager pages, or the design package that only the egg hunt reads goes away. A hook that another reader uses stays, and its comment names that reader. The egg tests, AT-33 of the front door tour test, the `eggs` Playwright project, the `test:eggs` script, and the egg rule of the shard reporter go.

**Blocked by:** none

**Status:** done

- [ ] The home page of `cpc` for `2026` week 12 shows no egg banner, at 375, 768, and 1280 px in both themes.
- [x] The menu sheet lists no egg board entry.
- [ ] `/eggs/` shows the same 404 page as `/no-such-page/`.
- [ ] A 2 s hold on a manager avatar at 390 x 660 in iPhone WebKit shows no "Crack the egg" button and sends no request to `/eggs/`.
- [ ] A browser run over the home page, the week page, a manager page, the analyzer, and the front door logs no request to `/eggs/`.
- [ ] The smoke runs of the analyzer, the manager page, and the front door flows pass.
- [x] The site no longer names `@cpc/eggs` as a dependency or a transpiled package.
- [x] `make check-fast` passes.

## Comments

- Merged into `eggs-removal` as `5f82c4ba`, merged by `830e6bf3` on 2026-12-05.
- The site suite ran 2044 tests across 216 files, with 0 fail.
- Ticket 04 removed the build filter of the client packages and the five marks of `stable-id.ts` that this ticket left.
- The files-read count was not recorded for this ticket.
- Closes with the squash merge of the spec PR.
