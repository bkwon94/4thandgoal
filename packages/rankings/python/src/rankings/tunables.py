"""
The tunable table of the rankings: every algorithm number of the power rankings, the odds facts, and the why facts.
Each has a name and a reason. The numbers that change with the size of the league derive from league_settings.py.
"""


FORM_HEAD_TO_HEAD_WEIGHT = 2
FORM_MEDIAN_WEIGHT = 1

POWER_WEIGHTS = {"standing": 0.10, "form": 0.60, "schedule_played": 0.10, "scoring": 0.20}

SWING_FLAT = 5

WHY_MOVE_AT = 2
WHY_ODDS_AT = 25
