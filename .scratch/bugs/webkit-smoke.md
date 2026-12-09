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

Test verdict: PASS

### 2. A tall page shot exceeds the WebKit limit

Done condition: takeShot writes one image for a WebKit page taller than 32767 px, and Chromium still writes one full-page image.
Method: diagnosing-bugs
Cause: `takeShot` in `apps/site/e2e/evidence.ts` calls `page.screenshot({ fullPage: true })`, so WebKit throws when a bitmap side is over 32767 px.
Red: at `b93a6445`, `pnpm --dir apps/site exec playwright test --project=rules e2e/evidence-rules.spec.ts -g "takeShot writes one image for a WebKit page taller than 32767 px and Chromium still writes one full-page image"`

```text
    Error: page.screenshot: Cannot take screenshot larger than 32767 pixels on any dimension

      281 | export async function takeShot(page: Page, path: string): Promise<void> {
      282 |   await scrollPass(page);
    > 283 |   await page.screenshot({ path, fullPage: true });
          |              ^

  1 failed
    [rules] › e2e/evidence-rules.spec.ts:683:5 › takeShot writes one image for a WebKit page taller than 32767 px and Chromium still writes one full-page image
```

Green: at `76741b3b`, `pnpm --dir apps/site exec playwright test --project=rules e2e/evidence-rules.spec.ts -g "takeShot writes one image for a WebKit page taller than 32767 px and Chromium still writes one full-page image"`

```text
  ✓  1 [rules] › e2e/evidence-rules.spec.ts:684:5 › takeShot writes one image for a WebKit page taller than 32767 px and Chromium still writes one full-page image (23.2s)

  1 passed (24.0s)
```

Test verdict: FAIL Question 3 is no: the smoke log shows Front door, Passphrase, Week report, Managers index, Manager page, Analyzer, Power rankings, and Midseason report passed, and the shots show those ordinary pages with no WebKit page taller than 32767 px.

## Smoke

Smoke: flows `Front door`, `Passphrase`, `Week report`, `Managers index`, `Manager page`, `Analyzer`, `Power rankings`, `Midseason report`. "Smoke run: 8 flows, 8 passed, 0 failed". Shots in `.scratch/bugs/webkit-smoke/smoke/`.

## Comments
