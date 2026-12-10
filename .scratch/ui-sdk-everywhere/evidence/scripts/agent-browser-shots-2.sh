#!/bin/bash
# Scratch agent-browser script of ui-sdk-everywhere, part 2: AT-26 and AT-28, with each press made by a click in the page.
# The site as in agent-browser-shots.sh.
set -u
PORT=$1; EV=$2
U=http://127.0.0.1:$PORT
ab() { echo "+ agent-browser $*"; agent-browser "$@"; }
ab network route "https://api.4thandgoal.app/**" --abort
prep() {
  ab set viewport $1 900
  ab open "$U/404-blank/"
  ab eval "localStorage.clear(); localStorage.setItem('cpc.theme','$2'); $4"
  ab open "$U$3"
  ab wait 1500
}
CHANGE="[...document.querySelectorAll('button')].find(b => /Change the team/.test((b.getAttribute('aria-label') || '') + ' ' + b.textContent))"
for W in 375 768 1280; do for T in light dark; do
  # AT-26: a fresh visit, a pick of the second team, then the team sheet open again.
  prep $W $T / "localStorage.setItem('cpc.tour-seen','1'); localStorage.setItem('cpc.announcement.the-race-2026','seen');"
  ab eval "const r = document.querySelectorAll('[role=dialog] [role=radio]')[1]; r.click(); r.textContent.trim()"
  ab wait 1200
  ab eval "const b = $CHANGE; b.click(); (b.getAttribute('aria-label') || b.textContent.trim())"
  ab wait 1200
  ab eval "[...document.querySelectorAll('[role=dialog] [role=radio]')].slice(0,3).map(e => e.textContent.trim() + ' aria-checked=' + e.getAttribute('aria-checked')).join(' / ')"
  ab screenshot $EV/AT-26/after-pick-$W-$T.png
  # AT-28: the passphrase sheet, from a weekly Topic of More with no kept passphrase.
  prep $W $T / "localStorage.setItem('cpc.your-team','1'); localStorage.setItem('cpc.tour-seen','1'); localStorage.setItem('cpc.announcement.the-race-2026','seen');"
  ab eval "[...document.querySelectorAll('[aria-label=\"Suggestions\"] button')].find(b => b.textContent.trim() === 'More').click()"
  ab wait 900
  ab eval "const t = document.querySelector('[aria-label=\"All Topics\"] button'); t.click(); t.textContent.trim()"
  ab wait 1200
  ab eval "document.querySelector('[role=dialog]')?.textContent.trim().slice(0, 80)"
  ab screenshot $EV/AT-28/passphrase-sheet-$W-$T.png
done; done
ab network unroute
ab close
