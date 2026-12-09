# Bump pnpm to 12.28.0

Kind: quick-win
Status: in-progress
Branch: `win-pnpm-12`
Source: the session of 2026-12-09.
Boundary: holds. 1 item of one kind; no new term or ADR; no moved seam; each done condition is one sentence.

## Items

### 1. Bump the pinned pnpm to 12.28.0

Done condition: The packageManager field that pins pnpm names pnpm@12.28.0, and a clean install with that pnpm and --frozen-lockfile passes.
Method: text only.
Red: none, text only.
Green: at `850cba07df1905a60110f02bc2d86609eab55394`, the diff of the text.

```text
diff --git a/apps/site/package.json b/apps/site/package.json
index 309667c5..eb2016c4 100644
--- a/apps/site/package.json
+++ b/apps/site/package.json
@@ -2,7 +2,7 @@
   "name": "4thandgoal-site",
   "version": "0.1.0",
   "private": true,
-  "packageManager": "pnpm@10.12.4",
+  "packageManager": "pnpm@12.28.0",
   "engines": {
     "node": ">=22"
   },
diff --git a/pnpm-workspace.yaml b/pnpm-workspace.yaml
index cb941ccc..aa15f413 100644
--- a/pnpm-workspace.yaml
+++ b/pnpm-workspace.yaml
@@ -3,3 +3,7 @@
 packages:
   - "apps/site"
   - "packages/*/site"

# The postinstall of unicode-animations only draws a terminal demo. The site imports the published frames, so the script stays off.
allowBuilds:
  unicode-animations: false
```

Test verdict: none

## Smoke

Smoke: flows `Front door`, `Passphrase`, `Week report`, `Managers index`, `Manager page`, `Analyzer`, `Power rankings`, `Midseason report`. "Smoke run: 8 flows, 0 passed, 8 failed". Shots in `.scratch/quick-wins/pnpm-12/smoke/`.

## Comments

The smoke run is red on each WebKit size. The console line says the viewport key `interactive-widget` is not recognized and is ignored. Each Chromium size passed. `apps/site/src/app/viewport.ts` has no diff. This is not a break from pnpm 12. The floor half of `make check` passed on WebKit.
