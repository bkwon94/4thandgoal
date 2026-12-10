#!/bin/bash
# Scratch agent-browser script of ui-sdk-everywhere, part 3: AT-32 in a fresh browser session "at32", so no cached avatar
# loads. Each request for an avatar file of the week aborts. The site as in agent-browser-shots.sh.
set -u
PORT=$1; EV=$2
U=http://127.0.0.1:$PORT
ab() { echo "+ agent-browser --session at32 $*"; agent-browser --session at32 "$@"; }
ab network route "https://api.4thandgoal.app/**" --abort
ab network route "$U/2026/week-12/avatars/*" --abort
for W in 375 768 1280; do for T in light dark; do
  ab set viewport $W 900
  ab open "$U/404-blank/"
  ab eval "localStorage.clear(); localStorage.setItem('cpc.theme','$T')"
  ab open "$U/2026/managers/"
  ab wait 1500
  ab eval "window.scrollTo(0, document.body.scrollHeight)"
  ab wait 1500
  ab eval "window.scrollTo(0, 0)"
  ab wait 500
  ab eval "JSON.stringify([...document.querySelectorAll('main img')].map(i => 'visible=' + i.checkVisibility({opacityProperty:true}) + ' shown=' + i.currentSrc.replace(location.origin,'').replace(/avatars\\/\\d+\\.\\w+$/,'avatars/<n>') + ' loaded=' + (i.naturalWidth > 0)).reduce((m,k) => (m[k] = (m[k] || 0) + 1, m), {}))"
  ab screenshot $EV/AT-32/managers-$W-$T.png --full
done; done
ab network unroute
ab close
