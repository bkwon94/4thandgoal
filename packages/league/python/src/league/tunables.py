"""
The shared tunables of the league kernel: the numbers that the kernel modules read, or that three or more
packages read. Each package keeps the rest of its numbers in its own tunables module.
"""

LINEUP_WEEKS = 4

SHARE_WEEKS = 2

RETURN_WINDOW_WEEKS = 2

HANDCUFF_CARRY_GAMES = 3
HANDCUFF_MIN_GAMES = 2

TEAMS_CACHE_SECONDS = 300

TREND_WEEKS = 3

DROP_WEEKS = 3
USAGE_SAVED_WEEKS = DROP_WEEKS + 1

FAST_SOURCES_MAX_AGE_SECONDS = 6 * 60 * 60

IN_PROGRESS_MINUTES = 4 * 60 + 30
