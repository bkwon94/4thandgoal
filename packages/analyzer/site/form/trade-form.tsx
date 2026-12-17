"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import AnalyzeResult from "./analyze-result";
import { ArrowLeftIcon, CircleAlertIcon } from "lucide-react";
import { Card } from "@cpc/design/parts/card";
import { ErrorLine } from "@cpc/design/parts/error-line";
import { Hero } from "@cpc/design/parts/hero";
import { HeroMesh } from "@cpc/design/parts/hero-mesh";
import { waitDrive } from "@cpc/design/parts/mesh-canvas";
import { Rise } from "@cpc/design/parts/rise";
import { GetCard, type GotRow } from "./get-card";
import { GradeBar } from "./grade-bar";
import { Sheet } from "./sheet";
import { StageLines } from "./stage-lines";
import { PlayerSheet } from "./player-sheet";
import { TeamSheet } from "./team-sheet";
import { TeamsRow } from "./teams-row";
import { ModeSwitch } from "./mode-switch";
import { TradeFinder } from "./trade-finder";
import { TradeOnStage, type StageSide } from "./trade-on-stage";
import { Button } from "@cpc/design/ui/button";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { useRequest } from "./use-request";
import { stageLines, type StageTrade } from "../lib/stage-lines";
import type { AnalyzeResponse, FindResponse, FinderTrade } from "../lib/analyze-types";
import { finderRead } from "../lib/finder-read";
import type { AnalyzerMode } from "../lib/mode";
import { ApiError, type ApiTarget, postAnalyze, toErrorLine, type Team } from "../lib/api";
import {
  analyzeRequest,
  dropStaleGets,
  EMPTY_SIDES,
  everySideTrades,
  type Get,
  haloLevel,
  MAX_SIDES,
  SIDE_TITLES,
  type Sides,
  teamOf,
} from "../lib/trade";
import { enterExit } from "@cpc/design/lib/motion";
import { countEvent } from "@cpc/design/lib/usage";

const TIMEOUT_MS = 60_000;

type GradeState =
  | { status: "idle" }
  | { status: "grading" }
  | { status: "done"; doc: AnalyzeResponse }
  | { status: "error"; message: string };

type TradeFormProps = {
  teams: Team[];
  target: ApiTarget;
  finderOn: boolean;
  passphrase: string;
  onUnauthorized: () => void;
  onRostersStale?: () => void;
  prefill?: Sides | null;
  children?: (parts: FormParts) => ReactNode;
  mode?: AnalyzerMode;
  onModeChange?: (mode: AnalyzerMode, how?: "push") => void;
  eyebrow?: ReactNode;
};

type FormParts = { hero: ReactNode; form: ReactNode; result: ReactNode };

const stackParts = ({ hero, form, result }: FormParts) => (
  <>
    {hero}
    {form}
    {result}
  </>
);

type TradeToGrade = { sides: Sides; season: number };

type OpenSheet =
  { kind: "team"; slot: number } | { kind: "add" } | { kind: "players"; side: number } | null;

function GradingHero({
  trade,
  stage,
  eyebrow,
  toggle,
}: {
  trade: StageTrade;
  stage: StageSide[];
  eyebrow: ReactNode;
  toggle?: ReactNode;
}) {
  const [lines] = useState(() => stageLines(trade));
  const [drive] = useState(() => waitDrive(performance.now()));
  return (
    <Hero
      label="Grading the Trade"
      art={<HeroMesh drive={drive} />}
      level={2}
      eyebrow={eyebrow}
      toggle={toggle}
      title="Grading the Trade"
      meta="This can take up to a minute."
      feature={
        <div aria-busy="true">
          <div aria-hidden="true" className="gap-sp-5 flex flex-col">
            <StageLines lines={lines} />
            <TradeOnStage sides={stage} show="tokens" rise />
          </div>
        </div>
      }
    />
  );
}

function TitleHero({
  stage,
  eyebrow,
  toggle,
}: {
  stage: StageSide[];
  eyebrow: ReactNode;
  toggle?: ReactNode;
}) {
  const hasPlayer = stage.some((side) => side.players.length > 0);
  return (
    <Hero
      label="Trade Analyzer"
      art={<HeroMesh />}
      eyebrow={eyebrow}
      toggle={toggle}
      title="Trade Analyzer"
      meta={<Rise step={1}>Who gets what?</Rise>}
      feature={hasPlayer ? <TradeOnStage sides={stage} show="count" /> : undefined}
    />
  );
}

export function TradeForm({
  teams,
  target,
  finderOn,
  passphrase,
  onUnauthorized,
  onRostersStale,
  prefill = null,
  children = stackParts,
  mode = "grade",
  onModeChange,
  eyebrow = "Trade Analyzer",
}: TradeFormProps) {
  const [sides, setSides] = useState<Sides>(EMPTY_SIDES);
  const nextSideId = useRef(EMPTY_SIDES.length);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [grade, setGrade] = useState<GradeState>({ status: "idle" });
  const [finding, setFinding] = useState(false);
  const shownMode = useRef(mode);
  useEffect(() => {
    shownMode.current = mode;
  }, [mode]);
  const [editing, setEditing] = useState(false);
  const savedSides = useRef<Sides>(sides);
  const request = useRequest();
  const resultRef = useRef<HTMLDivElement>(null);
  const scrollToResult = useRef(false);
  const off = useMotionOff();
  const [fromCard, setFromCard] = useState(false);
  const openedOffer = useRef<string | null>(null);
  const finderRef = useRef<HTMLDivElement>(null);
  const [finderKept, setFinderKept] = useState(false);

  useEffect(() => {
    if (prefill) setSides(prefill);
  }, [prefill]);

  useEffect(() => {
    if (grade.status !== "done" || !scrollToResult.current) return;
    scrollToResult.current = false;
    resultRef.current?.scrollIntoView({ behavior: off ? "auto" : "smooth", block: "start" });
  }, [grade.status, off]);

  useEffect(() => {
    if (!(finderOn && mode === "find") || openedOffer.current === null) return;
    const offer = openedOffer.current;
    openedOffer.current = null;
    const card = [
      ...(finderRef.current?.querySelectorAll<HTMLElement>("[data-offer-id]") ?? []),
    ].find((el) => el.dataset.offerId === offer);
    card?.scrollIntoView({ behavior: off ? "auto" : "smooth", block: "start" });
  }, [finderOn, mode, off]);

  function edit() {
    savedSides.current = sides;
    setEditing(true);
  }

  function cancelEdit() {
    setSides(dropStaleGets(savedSides.current, teams));
    setSheet(null);
    setEditing(false);
  }

  const [seenTeams, setSeenTeams] = useState(teams);
  if (teams !== seenTeams) {
    setSeenTeams(teams);
    const fresh = dropStaleGets(sides, teams);
    if (fresh !== sides) setSides(fresh);
  }

  const asker = sides[0].rosterId;
  const myTeam = teamOf(teams, asker);
  const ready = teams.length > 0 && everySideTrades(sides);
  const grading = grade.status === "grading";
  const findMode = finderOn && mode === "find";
  if (findMode && !finderKept) setFinderKept(true);
  const formHidden = grading || grade.status === "done" || findMode;
  const locked = grading || teams.length === 0;
  const teamSheet = teamSheetOf(sheet);
  const taken = sides.flatMap((side, i) =>
    side.rosterId === null || teamSheet?.slot === i ? [] : [side.rosterId],
  );

  function changeTrade(update: (current: Sides) => Sides) {
    request.drop();
    setSides(update);
    if (!editing) {
      setGrade({ status: "idle" });
      setFromCard(false);
    }
  }

  function pickTeam(index: number, rosterId: number) {
    changeTrade((current) => {
      const id = current[index].id;
      return current.map((side, i) => ({
        ...side,
        rosterId: i === index ? rosterId : side.rosterId,
        gets: side.gets.filter((get) => get.fromSide !== id),
      }));
    });
  }

  function addSide(rosterId: number) {
    const id = nextSideId.current++;
    changeTrade((current) => [...current, { id, rosterId, gets: [] }]);
  }

  function teamSheetOf(open: OpenSheet) {
    if (open?.kind === "team") {
      const index = open.slot;
      return {
        title: `Pick ${SIDE_TITLES[index]}`,
        slot: index,
        pick: (rosterId: number) => pickTeam(index, rosterId),
      };
    }
    if (open?.kind === "add") {
      return {
        title: `Pick ${SIDE_TITLES[sides.length] ?? "a Team"}`,
        slot: null,
        pick: (rosterId: number) => {
          if (sides.length < MAX_SIDES) addSide(rosterId);
        },
      };
    }
    return null;
  }

  function removeSide(id: number) {
    changeTrade((current) =>
      current
        .filter((side) => side.id !== id)
        .map((side) => ({ ...side, gets: side.gets.filter((get) => get.fromSide !== id) })),
    );
  }

  function toggleGet(index: number, get: Get) {
    changeTrade((current) =>
      current.map((side, i) => {
        if (i !== index) return side;
        const has = side.gets.some(
          (g) => g.playerId === get.playerId && g.fromSide === get.fromSide,
        );
        return {
          ...side,
          gets: has ? side.gets.filter((g) => g.playerId !== get.playerId) : [...side.gets, get],
        };
      }),
    );
  }

  function removeGet(index: number, playerId: string) {
    changeTrade((current) =>
      current.map((side, i) =>
        i === index ? { ...side, gets: side.gets.filter((g) => g.playerId !== playerId) } : side,
      ),
    );
  }

  function openTrade(trade: FinderTrade, find: FindResponse) {
    const partner = trade.sides.find((side) => side.roster_id !== asker);
    const own = trade.sides.find((side) => side.roster_id === asker);
    if (asker === null || !own || !partner) return;
    const [mine, theirs] = sides;
    const toGets = (side: { gives: { player_id: string }[] }, fromSide: number) =>
      side.gives.map((p) => ({ playerId: p.player_id, fromSide }));
    const next: Sides = [
      { id: mine.id, rosterId: asker, gets: toGets(partner, theirs.id) },
      { id: theirs.id, rosterId: partner.roster_id, gets: toGets(own, mine.id) },
    ];
    setSides(next);
    onModeChange?.("grade", "push");
    openedOffer.current = trade.offer_id;
    setFromCard(true);
    const read = finderRead(trade, find);
    if (read !== null) {
      request.drop();
      setEditing(false);
      setSheet(null);
      scrollToResult.current = true;
      setGrade({ status: "done", doc: read });
      return;
    }
    submit({ sides: next, season: find.season });
  }

  async function submit(trade?: TradeToGrade) {
    const toGrade = trade ?? { sides, season: target.season };
    const body = analyzeRequest(toGrade.sides, toGrade.season);
    if (body === null || !everySideTrades(toGrade.sides)) return;
    const run = request.start();
    const { controller } = run;
    scrollToResult.current = trade !== undefined;
    if (trade === undefined) setFromCard(false);
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);
    setGrade({ status: "grading" });
    setEditing(false);
    setSheet(null);
    countEvent("analyze-grade");
    try {
      const doc = await postAnalyze(target, passphrase, body, controller.signal);
      if (run.isCurrent()) setGrade({ status: "done", doc });
    } catch (error) {
      if (!run.isCurrent()) return;
      if (error instanceof ApiError && error.status === 401) onUnauthorized();
      else
        setGrade({ status: "error", ...toErrorLine(error, timedOut, "The grade took too long.") });
      if (error instanceof ApiError && error.status === 422) onRostersStale?.();
    } finally {
      clearTimeout(timer);
    }
  }

  function rowsOf(index: number): GotRow[] {
    return sides[index].gets.flatMap((get) => {
      const from = teamOf(teams, sides.find((side) => side.id === get.fromSide)?.rosterId ?? null);
      const player = from?.players.find((p) => p.player_id === get.playerId);
      return from && player ? [{ player, from }] : [];
    });
  }

  function sourcesOf(index: number) {
    return sides.flatMap((side, i) => {
      const team = teamOf(teams, side.rosterId);
      return i !== index && team ? [{ sideId: side.id, team }] : [];
    });
  }

  function elsewhereOf(index: number): Map<string, string> {
    return new Map(
      sides.flatMap((side, i) =>
        i === index
          ? []
          : side.gets.map(
              (get) =>
                [get.playerId, teamOf(teams, side.rosterId)?.team ?? SIDE_TITLES[i]] as const,
            ),
      ),
    );
  }

  const playerSide = sheet?.kind === "players" ? sheet.side : null;

  const stack = (
    <section aria-label="Who gets what" className="mt-sp-5 gap-sp-4 flex flex-col">
      <TeamsRow
        slots={sides.map((side, index) => ({
          id: side.id,
          title: SIDE_TITLES[index],
          team: teamOf(teams, side.rosterId),
        }))}
        onPickSlot={(slot) => setSheet({ kind: "team", slot })}
        onAdd={() => setSheet({ kind: "add" })}
        locked={locked}
      />
      {
        // WARNING: Framer Motion popLayout needs this positioned parent, or a removed card flies to the wrong place as it leaves.
      }
      <div className="gap-sp-3 tablet:grid tablet:grid-cols-2 tablet:items-start relative flex flex-col">
        <AnimatePresence initial={false} mode="popLayout">
          {sides.map((side, index) => (
            <motion.div key={side.id} layout={!off} className="min-w-0" {...enterExit(off)}>
              <GetCard
                title={SIDE_TITLES[index]}
                team={teamOf(teams, side.rosterId)}
                rows={rowsOf(index)}
                canAdd={side.rosterId !== null && sourcesOf(index).length > 0}
                onAdd={() => setSheet({ kind: "players", side: index })}
                onRemovePlayer={(playerId) => removeGet(index, playerId)}
                onRemove={index >= 2 ? () => removeSide(side.id) : undefined}
                locked={locked}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <p className="text-lead text-mute m-0">Each team gives and gets at least one player.</p>
      {grade.status === "error" && (
        <div role="group" aria-label="The grade failed">
          <Card edge className="gap-sp-3 flex flex-col">
            <div className="gap-sp-2 flex items-start">
              <CircleAlertIcon
                aria-hidden="true"
                className="mt-sp-0 size-sp-5 text-accent-ink flex-none"
              />
              <ErrorLine>{grade.message}</ErrorLine>
            </div>
            <Button
              className="press h-touch rounded-card px-sp-4 text-lead w-full font-bold"
              onClick={() => submit()}
            >
              Try Again
            </Button>
          </Card>
        </div>
      )}
    </section>
  );

  const pickers = (
    <>
      <TeamSheet
        open={teamSheet !== null}
        title={teamSheet?.title ?? ""}
        teams={teams}
        taken={taken}
        onPick={(rosterId) => {
          teamSheet?.pick(rosterId);
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <PlayerSheet
        key={playerSide === null ? "closed" : sides[playerSide]?.id}
        open={playerSide !== null && sides[playerSide] !== undefined}
        title={playerSide === null ? "" : SIDE_TITLES[playerSide]}
        sources={playerSide === null ? [] : sourcesOf(playerSide)}
        gets={playerSide === null ? [] : (sides[playerSide]?.gets ?? [])}
        elsewhere={playerSide === null ? new Map() : elsewhereOf(playerSide)}
        onToggle={(get) => playerSide !== null && toggleGet(playerSide, get)}
        onClose={() => setSheet(null)}
      />
    </>
  );

  const gradeBar = (
    <GradeBar
      ready={ready}
      grading={grading}
      level={haloLevel(sides)}
      onGrade={() => submit()}
      inEditSheet={editing}
    />
  );
  const form = (
    <>
      <div>
        <div hidden={formHidden}>{!editing && stack}</div>
        {grade.status !== "done" && !findMode && gradeBar}
      </div>
      <div hidden={formHidden}>{!editing && pickers}</div>
      <Sheet
        open={editing}
        title="Edit the trade"
        onClose={cancelEdit}
        footer={
          <div className="gap-sp-3 flex items-center">
            <Button
              variant="plain"
              type="button"
              onClick={cancelEdit}
              className="press min-h-touch min-w-touch rounded-pill px-sp-2 text-meta text-accent-ink focus-visible:outline-accent flex cursor-pointer items-center justify-center font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Cancel
            </Button>
            {gradeBar}
          </div>
        }
      >
        {editing && stack}
        {editing && pickers}
      </Sheet>
    </>
  );

  const avatars = new Map(teams.map((team) => [team.roster_id, team.avatar]));

  const result = grade.status === "done" && !findMode && (
    <div ref={resultRef}>
      {fromCard && (
        <Button
          variant="plain"
          pending
          onClick={() => window.history.back()}
          pendingAnnouncement=""
          className="press mt-sp-4 min-h-touch gap-sp-2 rounded-pill px-sp-2 text-meta text-accent-ink focus-visible:outline-accent flex cursor-pointer items-center font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-sp-4" />
          Back to trade ideas
        </Button>
      )}
      <AnalyzeResult doc={grade.doc} avatars={avatars} onEdit={edit} />
    </div>
  );

  const sideViews = sides.map((side, index) => ({
    side,
    index,
    team: teamOf(teams, side.rosterId),
    rows: rowsOf(index),
  }));

  const stage: StageSide[] = sideViews.flatMap(({ side, team, rows }) => {
    if (!team) return [];
    const players = rows.map(({ player }) => ({
      id: player.player_id,
      name: player.name,
      headshot: player.headshot,
    }));
    return [{ id: side.id, team: team.team, avatar: team.avatar, players }];
  });

  const toggle = finderOn ? (
    <ModeSwitch
      value={mode}
      from={shownMode.current}
      onChange={(next) => onModeChange?.(next)}
      disabled={grading || finding}
    />
  ) : undefined;

  const gradeHero = findMode ? null : grading ? (
    <GradingHero
      trade={sideViews.map(({ index, team, rows }) => ({
        team: team?.team ?? SIDE_TITLES[index],
        manager: team?.manager ?? SIDE_TITLES[index],
        gets: rows.map((row) => ({ name: row.player.name, position: row.player.position })),
      }))}
      stage={stage}
      eyebrow={eyebrow}
      toggle={toggle}
    />
  ) : formHidden ? null : (
    <TitleHero stage={stage} eyebrow={eyebrow} toggle={toggle} />
  );

  const hero = (
    <>
      {finderKept && (
        <div ref={finderRef} hidden={!findMode}>
          <TradeFinder
            key={myTeam?.roster_id ?? "none"}
            teams={teams}
            target={target}
            asker={myTeam?.roster_id ?? null}
            onAsker={(rosterId) => pickTeam(0, rosterId)}
            passphrase={passphrase}
            onUnauthorized={onUnauthorized}
            onRostersStale={onRostersStale}
            onOpen={openTrade}
            onFindingChange={setFinding}
            eyebrow={eyebrow}
            toggle={toggle}
          />
        </div>
      )}
      {gradeHero}
    </>
  );

  return children({ hero, form, result });
}
