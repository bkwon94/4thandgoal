"use client";

import { type ReactNode, useEffect, useState } from "react";
import { ErrorLine } from "@cpc/design/parts/error-line";
import { PassphraseDialog } from "./passphrase-dialog";
import { Reveal } from "@cpc/design/parts/reveal";
import { TradeForm } from "./trade-form";
import { Button } from "@cpc/design/ui/button";
import { useRequest } from "./use-request";
import { ApiError, type ApiTarget, retryText, type Team } from "../lib/api";
import { DURATION } from "@cpc/design/lib/motion";
import { type Deadline, PASSED_TEXT } from "../lib/deadline";
import { useDeadline } from "../lib/use-deadline";
import { type AnalyzerMode, readMode, withMode } from "../lib/mode";
import { clearPassphrase, getPassphrase, setPassphrase } from "../lib/passphrase";
import { clearStoredTeams, fetchAndStoreTeams, readStoredTeams } from "../lib/teams-store";
import { prefillSides, readPrefill } from "../lib/prefill";
import type { Sides } from "../lib/trade";
import { getYourTeam } from "../lib/your-team";

type TeamsState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; teams: Team[] }
  | { status: "rate-limited"; retryAfter?: number }
  | { status: "failed" };

const WRONG_PASSPHRASE = "That passphrase is wrong.";

const NO_TEAMS: Team[] = [];

function deadlineEyebrow(deadline: Deadline | null): ReactNode {
  if (deadline === null || deadline.phase === "ended") return undefined;
  if (deadline.countdown === null) return PASSED_TEXT;
  return (
    <>
      Trade deadline <span className="normal-case tabular-nums">{deadline.countdown}</span>
    </>
  );
}

export function Analyzer({
  target,
  firstSeason,
  finderOn,
  lock,
  deadlineWeek = false,
}: {
  target: ApiTarget;
  firstSeason: number;
  finderOn: boolean;
  lock?: number | null;
  deadlineWeek?: boolean;
}) {
  // WARNING: The Next.js static export renders with no localStorage and no query, so the effect reads them after mount, not useState.
  const [passphrase, setPassphraseState] = useState<string | null | undefined>(undefined);
  const [authError, setAuthError] = useState<string | undefined>();
  const [teams, setTeams] = useState<TeamsState>({ status: "idle" });
  const [attempt, setAttempt] = useState(0);
  const request = useRequest();

  const [prefill, setPrefill] = useState<Sides | null>(null);
  const [mode, setMode] = useState<AnalyzerMode>("grade");
  const deadline = useDeadline(deadlineWeek ? lock : null);

  useEffect(() => {
    setPassphraseState(getPassphrase());
    setMode(readMode(window.location.search, finderOn));
    const named = readPrefill(window.location.search);
    if (named) {
      setPrefill(prefillSides(named));
      return;
    }
    const team = getYourTeam({ season: target.season, first: firstSeason });
    if (team !== null) setPrefill(prefillSides({ team, partner: null, gives: [], gets: [] }));
  }, []);

  useEffect(() => {
    const follow = () => setMode(readMode(window.location.search, finderOn));
    window.addEventListener("popstate", follow);
    return () => window.removeEventListener("popstate", follow);
  }, [finderOn]);

  useEffect(() => {
    if (!passphrase) return;
    let current = true;
    const stored = readStoredTeams(target);
    setTeams(stored ? { status: "ready", teams: stored } : { status: "loading" });
    fetchAndStoreTeams(target, passphrase)
      .then((list) => current && setTeams({ status: "ready", teams: list }))
      .catch((error: unknown) => {
        if (!current) return;
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        if (stored) return;
        if (error instanceof ApiError && error.status === 429) {
          setTeams({ status: "rate-limited", retryAfter: error.retryAfter });
        } else {
          setTeams({ status: "failed" });
        }
      });
    return () => {
      current = false;
    };
  }, [passphrase, attempt]);

  function handleUnauthorized() {
    clearPassphrase();
    setPassphraseState(null);
    setAuthError(WRONG_PASSPHRASE);
    setTeams({ status: "idle" });
  }

  function handleStaleRosters() {
    if (!passphrase) return;
    clearStoredTeams(target);
    const run = request.start();
    fetchAndStoreTeams(target, passphrase)
      .then((list) => run.isCurrent() && setTeams({ status: "ready", teams: list }))
      .catch((error: unknown) => {
        if (!run.isCurrent()) return;
        if (error instanceof ApiError && error.status === 401) handleUnauthorized();
      });
  }

  function changeMode(next: AnalyzerMode, how: "replace" | "push" = "replace") {
    setMode(next);
    const address = `${window.location.pathname}${withMode(window.location.search, next)}`;
    if (how === "push") window.history.pushState(window.history.state, "", address);
    else window.history.replaceState(window.history.state, "", address);
  }

  function handleSubmit(value: string) {
    setPassphrase(value);
    setAuthError(undefined);
    setPassphraseState(value);
  }

  const states = (
    <>
      <PassphraseDialog open={passphrase === null} error={authError} onSubmit={handleSubmit} />
      {teams.status === "loading" && (
        <p role="status" className="mt-sp-4 text-lead text-mute mb-0">
          Loading the teams…
        </p>
      )}
      {teams.status === "rate-limited" && (
        <div className="mt-sp-4">
          <ErrorLine>{retryText(teams.retryAfter)}</ErrorLine>
        </div>
      )}
      {teams.status === "failed" && (
        <div className="mt-sp-4 gap-sp-3 flex flex-col">
          <ErrorLine>The API did not answer. Try again.</ErrorLine>
          <Button
            className="press h-touch rounded-card px-sp-4 text-lead w-full font-bold"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Try Again
          </Button>
        </div>
      )}
    </>
  );

  const ready = teams.status === "ready" && passphrase;

  return (
    <TradeForm
      teams={ready ? teams.teams : NO_TEAMS}
      target={target}
      finderOn={finderOn}
      passphrase={passphrase ?? ""}
      onUnauthorized={handleUnauthorized}
      onRostersStale={handleStaleRosters}
      prefill={prefill}
      mode={mode}
      onModeChange={changeMode}
      eyebrow={deadlineEyebrow(deadline)}
    >
      {({ hero, form, result }) => (
        <>
          {hero}
          {states}
          <Reveal trigger="mount" duration={DURATION.page}>
            {form}
          </Reveal>
          {result}
        </>
      )}
    </TradeForm>
  );
}
