"""
The tunables of the managers: the weights of the roster grade, the hole cost, the depth spares, and the letter bands.
Each number has a name and a reason, beside the rule that reads it. The numbers of the other packages stay in theirs.
"""

GRADE_WEIGHTS = {
    "projection": 50,
    "production": 33,
    "depth": 17,
}
GRADE_HOLE_COST = 0.25
GRADE_DEPTH_SPARES = 1
GRADE_BANDS = (("A", 70), ("B", 55), ("C", 40))
GRADE_BELOW_BANDS = "D"
