"""
The refresh route group: one route that refreshes the slow sources and the chart of the trade window now.
A daily cron pings it for each client, because a stopped Fly machine cannot run a scheduler inside the service.
"""
from fastapi import APIRouter, Request

from analyzer.errors import season_in_progress
from analyzer.routes import ServedClient

router = APIRouter()


@router.post("/refresh")
def refresh(request: Request, served: ServedClient, season: int | None = None) -> dict[str, list[str]]:
    """Refresh what the live snapshot reads, for `season` or else the current season (ADR 0045). Return what the run
    fetched again and what is still stale."""
    if season is None:
        season = served.client.current_season
    with season_in_progress(season):
        result = request.app.state.sources[served.client.slug].refresh(season, max_age_seconds=0)
    stale = list(result.stale)
    if result.chart is None and "chart" not in stale:
        stale.append("chart")
    return {"refreshed": result.refreshed, "stale": stale}
