$ git -C /private/tmp/claude-503/s/001277744628/scratchpad/pr-11/main rev-parse HEAD
dbece6b2a686eb4a94c0db1f6cb8a2dce658eda2

The main checkout at dbece6b2a686eb4a94c0db1f6cb8a2dce658eda2 ran on a past-season root that the worktree made:
$ bin/verify season-root --state past-season
/var/folders/bz/st0_2tgs66q70nd0m5w3gq3c0000gq/T/season-past-season-HeeV7T
ok: the season state past-season of cpc is at /var/folders/bz/st0_2tgs66q70nd0m5w3gq3c0000gq/T/season-past-season-HeeV7T
$ CLIENT_ROOT=/var/folders/bz/st0_2tgs66q70nd0m5w3gq3c0000gq/T/season-past-season-HeeV7T bin/verify launch --client cpc   (in the main checkout)
launch cpc: site http://127.0.0.1:50374, API http://127.0.0.1:50375
build cpc: 9.4 s
build cpc: Trades closed
ok: cpc is live in 9.6 s. Site http://127.0.0.1:50374, API http://127.0.0.1:50375
teams/output.txt holds the request of AT-25 to the API of main, on port 50375.
