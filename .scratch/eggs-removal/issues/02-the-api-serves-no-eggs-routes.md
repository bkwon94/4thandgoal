# 02: The API serves no eggs routes and starts with no commissioner key

Spec: `.scratch/eggs-removal/PRD.md`. Acceptance tests AT-11, AT-12, and AT-24.

**App:** both

**What to build:** A call to an old eggs path of the API, such as the egg board or the egg check of `cpc`, answers 404. The API starts with no commissioner key and no eggs folder in its environment. The API no longer imports the Python half of the eggs package. The egg check limit, the board read limit, the commissioner guard, the egg store, the eggs folder setting, and the commissioner key settings go. The Fly config drops the eggs folder line. The analyzer rate limit keeps each window that another route uses. The ticket deploys nothing to Fly.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] `GET /clients/cpc/eggs/board` and `POST /clients/cpc/eggs/check` on the local evidence API answer 404.
- [ ] The local API starts with no `CORNERSTONE_COMMISSIONER_KEY_*` and no `CORNERSTONE_EGGS_DIR`, and `GET /health` answers 200.
- [ ] The egg tests of the API are gone, and each other API test that named eggs keeps its real assert.
- [ ] `fly releases` shows no release from the spec branch, and `fly secrets list` still holds the commissioner keys.
- [ ] `make check-fast` passes.
