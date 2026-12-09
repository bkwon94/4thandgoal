# WebKit smoke fails on every WebKit size

Kind: bug
Status: in-progress
Branch: `bug-webkit-smoke`.
Source: the session of 2026-12-09.
Boundary: holds. 2 items of one kind; no new term or ADR; no moved seam; each done condition is one sentence.

## Items

### 1. The viewport key is a console error on WebKit

Done condition: A WebKit smoke flow with only the viewport-key console message passes, and a flow with another console error fails.
Method: diagnosing-bugs
Cause: `runFlow` in `apps/site/e2e/smoke.ts` reads each console error, so the WebKit line for the key interactive-widget fails the flow.
Red: at `0eee59f7`, `pnpm --dir apps/site exec playwright test --project=rules e2e/smoke-rules.spec.ts -g "a WebKit flow with only the viewport key console message passes and another console error fails the flow"`

```text
    Error: expect(received).toEqual(expected) // deep equality

    - Expected  - 0
    + Received  + 1

      Array [
    +   "FAIL Viewport key 390x660 webkit: console error: Viewport argument key \"interactive-widget\" not recognized and ignored.",
        "FAIL Other fault 390x660 webkit: console error: other fault",
        "FAIL Other fault 1280x800 chromium: console error: other fault",
      ]

  1 failed
    [rules] › e2e/smoke-rules.spec.ts:251:5 › a WebKit flow with only the viewport key console message passes and another console error fails the flow
```

Green: at `a8f749bb`, `pnpm --dir apps/site exec playwright test --project=rules e2e/smoke-rules.spec.ts -g "a WebKit flow with only the viewport key console message passes and another console error fails the flow"`

```text
  ✓  1 [rules] › e2e/smoke-rules.spec.ts:251:5 › a WebKit flow with only the viewport key console message passes and another console error fails the flow (9.0s)

  1 passed (9.6s)
```

Test verdict: pending

### 2. A tall page shot exceeds the WebKit limit

Done condition: takeShot writes one image for a WebKit page taller than 32767 px, and Chromium still writes one full-page image.
Method: diagnosing-bugs
Cause: pending
Red: pending
Green: pending
Test verdict: pending

## Smoke

Smoke: pending

## Comments
