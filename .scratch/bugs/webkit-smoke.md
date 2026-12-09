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
Cause: pending
Red: pending
Green: pending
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
