"""
The season check of each request of the site. The site sends the season of its build, so a page of one season never
shows an answer of another season under the same week number. A request with no season gets the current season, so a
page that a browser cached before the season field still works.
"""
from fastapi import HTTPException


def check_season(season: int | None, current: int) -> None:
    """Refuse `season` with 422 when it is not `current`. None passes."""
    if season is not None and season != current:
        raise HTTPException(status_code=422, detail=f"The season {season} is not the current season.")
