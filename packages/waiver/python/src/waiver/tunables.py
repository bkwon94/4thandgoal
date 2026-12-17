"""
The tunables of the waiver package: every algorithm number of the waiver board, its price, and its research step.
Each has a name and a reason. The shared numbers of the league kernel sit in league/tunables.py.
"""

BOARD_WEIGHTS = {"usage": 0.5, "environment": 0.3, "projection": 0.2}
BUCKET_SIZE = 8
PER_POSITION = 3
BUCKET_POSITIONS = ("QB", "RB", "WR", "TE")
USAGE_WEEKS = 2
NEED_SHARE = {"need": 0.35, "covered": 0.12}
FLOOR_WEEKS = 3
SNEAKY_USAGE_FLOOR = 0.75
TOP_HALF = 0.5

RESEARCH_PLAYERS = 32
CLAIMS_PER_PLAYER = 2
RESEARCH_SEARCHES = 4
