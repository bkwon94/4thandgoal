#!/bin/bash
# Scratch agent-browser script of ui-sdk-everywhere: the shots that no verb of the evidence runner covers.
# The site: the static export of CLIENT=cpc, BUILD_NOW=2026-11-21T09:55:00-05:00, NEXT_PUBLIC_API_URL=http://127.0.0.1:9 (a port with no server),
# served on http://127.0.0.1:$PORT with the 404 page for a missing path. Each call to the production API aborts too.
set -u
PORT=$1; EV=$2
U=http://127.0.0.1:$PORT
ab() { echo "+ agent-browser $*"; agent-browser "$@"; }
ab network route "https://api.4thandgoal.app/**" --abort
prep() { # $1 width, $2 theme, $3 path, $4 storage js
  ab set viewport $1 900
  ab open "$U/404-blank/"
  ab eval "localStorage.clear(); localStorage.setItem('cpc.theme','$2'); $4"
  ab open "$U$3"
  ab wait 1500
}
for W in 375 768 1280; do for T in light dark; do
  # AT-23: one Tab into the Playoff Race row on /2026/managers/, then ArrowRight.
  prep $W $T /2026/managers/ ""
  ab scrollintoview '[aria-label="Playoff Race"]'
  ab focus '[aria-label="Playoff Race"] button'
  ab press Shift+Tab
  ab press Tab
  ab eval "document.activeElement.textContent.trim() + ' | in the row: ' + !!document.activeElement.closest('[aria-label=\"Playoff Race\"]')"
  ab screenshot $EV/AT-23/tab-$W-$T.png
  ab press ArrowRight
  ab eval "document.activeElement.textContent.trim() + ' | in the row: ' + !!document.activeElement.closest('[aria-label=\"Playoff Race\"]')"
  ab screenshot $EV/AT-23/arrow-right-$W-$T.png
  # AT-26: a fresh visit, a pick of the second team, then the team sheet open again.
  prep $W $T / "localStorage.setItem('cpc.tour-seen','1'); localStorage.setItem('cpc.announcement.the-race-2026','seen');"
  ab click '[role=dialog] [role=radio]:nth-child(2)'
  ab wait 1200
  ab click 'button[aria-label*="Change the team"]'
  ab wait 1200
  ab eval "[...document.querySelectorAll('[role=dialog] [role=radio]')].slice(0,3).map(e => e.textContent.trim() + ' aria-checked=' + e.getAttribute('aria-checked')).join(' / ')"
  ab screenshot $EV/AT-26/after-pick-$W-$T.png
  # AT-28: the passphrase sheet, from a weekly Topic of More with no kept passphrase.
  prep $W $T / "localStorage.setItem('cpc.your-team','1'); localStorage.setItem('cpc.tour-seen','1'); localStorage.setItem('cpc.announcement.the-race-2026','seen');"
  ab click '[aria-label="Suggestions"] button:has-text("More")'
  ab wait 800
  ab click '[aria-label="All Topics"] button'
  ab wait 1200
  ab screenshot $EV/AT-28/passphrase-sheet-$W-$T.png
  # AT-33: the team sheet of a first visit to /.
  prep $W $T / ""
  ab wait 800
  ab screenshot $EV/AT-33/team-sheet-$W-$T.png
  # AT-36: the first stop card of the Tour, with a kept team and no seen key of the Tour.
  prep $W $T / "localStorage.setItem('cpc.your-team','1'); localStorage.setItem('cpc.announcement.the-race-2026','seen');"
  ab wait 1500
  ab eval "(() => { const c = document.querySelector('[data-agent-hidden]'); return c ? c.getAttribute('role') + ' data-agent-hidden=' + c.getAttribute('data-agent-hidden') + ' | ' + c.textContent.trim().slice(0,60) : 'none'; })()"
  ab screenshot $EV/AT-36/stop-card-$W-$T.png
done; done
# AT-32: each avatar image request aborts, on /2026/managers/.
ab network route "**/avatars/**" --abort
for W in 375 768 1280; do for T in light dark; do
  prep $W $T /2026/managers/ ""
  ab eval "window.scrollTo(0, document.body.scrollHeight)"
  ab wait 1500
  ab eval "window.scrollTo(0, 0)"
  ab wait 500
  ab eval "[...document.querySelectorAll('main img')].filter(i => i.checkVisibility({opacityProperty:true})).map(i => i.currentSrc.replace(location.origin,'')).reduce((m,s)=>(m[s.replace(/avatars\/\d+\.\w+$/,'avatars/<n>')]=(m[s.replace(/avatars\/\d+\.\w+$/,'avatars/<n>')]||0)+1,m),{})"
  ab screenshot $EV/AT-32/managers-$W-$T.png --full
done; done
ab network unroute
ab close
