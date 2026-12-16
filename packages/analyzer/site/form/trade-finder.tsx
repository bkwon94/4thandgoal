"use client";

import { motion } from "framer-motion";
import { ChevronDown, RotateCcw, Users } from "lucide-react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AsOfLine, NoChartLine } from "./analyze-result";
import { BulletRows } from "./bullet-rows";
import { Ledger, ledgerOf, NearIdeas } from "./ledger";
import { ErrorLine } from "@cpc/design/parts/error-line";
import { Hero } from "@cpc/design/parts/hero";
import { HeroMesh } from "@cpc/design/parts/hero-mesh";
import { waitDrive } from "@cpc/design/parts/mesh-canvas";
import { Sheet } from "./sheet";
import { StageLines } from "./stage-lines";
import { TradeBlock } from "./trade-block";
import { Button } from "@cpc/design/ui/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@cpc/design/ui/collapsible";
import { Toggle } from "@cpc/design/ui/toggle-group";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@cpc/design/ui/segmented-control";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { EASE_OUT, SMOOTH_OUT } from "@cpc/design/lib/motion";
import { cn } from "@cpc/design/lib/utils";
import { Avatar } from "@cpc/league/avatar";
import { AVATAR_FALLBACK } from "@cpc/league/images";
import { useRequest } from "./use-request";
import type { FindResponse, FinderTrade, Lean } from "../lib/analyze-types";
import {
  ApiError,
  type ApiTarget,
  type FindRequest,
  type ShortlistTrade,
  streamFind,
  toErrorLine,
  type Team,
} from "../lib/api";

const TIMEOUT_MS = 180_000;

const FIND_STEPS = 5;

const STEP_HOLD_MS = 1500;
const WEIGH_MS = 3000;
const WEIGH_FIT = 42;

const MAX_PICKS = 5;
const MAX_NEAR = 3;

const AIMS = ["Any", "RB", "WR", "TE", "QB"] as const;
type Aim = (typeof AIMS)[number];

type FindState =
  | { status: "idle" }
  | {
      status: "finding";
      lines: string[];
      read: number[];
      trades: FinderTrade[];
      most: number;
      shortlist: ShortlistTrade[];
    }
  | { status: "done"; doc: FindResponse }
  | { status: "error"; message: string };

type TradeFinderProps = {
  teams: Team[];
  target: ApiTarget;
  asker: number | null;
  onAsker: (rosterId: number) => void;
  passphrase: string;
  onUnauthorized: () => void;
  onRostersStale?: () => void;
  onOpen: (trade: FinderTrade, doc: FindResponse) => void;
  onFindingChange?: (finding: boolean) => void;
  eyebrow?: ReactNode;
  toggle?: ReactNode;
  locked?: boolean;
};

export function findBody(
  season: number,
  asker: number,
  partner: number | null,
  aim: Aim,
  tradeBlock: string[] = [],
): FindRequest {
  return {
    season,
    asker,
    ...(partner === null ? {} : { partner }),
    ...(aim === "Any" ? {} : { limit: { aim_position: aim } }),
    ...(tradeBlock.length === 0 ? {} : { trade_block: tradeBlock }),
  };
}

function TeamChoice({
  label,
  listName,
  teams,
  value,
  every,
  onChange,
  disabled,
}: {
  label: string;
  listName: string;
  teams: Team[];
  value: number | null;
  every?: string;
  onChange: (rosterId: number | null) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const picked = teams.find((team) => team.roster_id === value) ?? null;
  const name = picked ? picked.team : (every ?? "Pick a team");
  function pick(rosterId: number | null) {
    onChange(rosterId);
    setOpen(false);
  }
  return (
    <>
      <Button
        variant="plain"
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="press min-h-touch gap-sp-3 rounded-card bg-chip-dark px-sp-3 py-sp-2 text-on-dark focus-visible:outline-accent flex w-full cursor-pointer items-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {picked ? (
          <Avatar src={picked.avatar ?? AVATAR_FALLBACK} />
        ) : (
          <span
            aria-hidden="true"
            className="size-avatar bg-on-dark text-band grid flex-none place-items-center rounded-full"
          >
            <Users className="size-sp-4" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-label tracking-caps text-on-dark-muted font-bold uppercase">
            {label}
          </span>
          <b className="text-row truncate leading-tight font-bold">{name}</b>
        </span>
        <span aria-hidden="true" className="text-meta text-accent-text font-bold">
          Change
        </span>
      </Button>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        <ul aria-label={listName} className="gap-sp-1 m-0 flex list-none flex-col p-0">
          {every !== undefined && (
            <li>
              <TeamRow
                lit={value === null}
                onClick={() => pick(null)}
                name={every}
                meta={`The search looks at all ${teams.length}`}
              />
            </li>
          )}
          {teams.map((team) => (
            <li key={team.roster_id}>
              <TeamRow
                lit={value === team.roster_id}
                onClick={() => pick(team.roster_id)}
                name={team.team}
                meta={team.manager}
                avatar={team.avatar ?? AVATAR_FALLBACK}
              />
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

function TeamRow({
  lit,
  onClick,
  name,
  meta,
  avatar,
}: {
  lit: boolean;
  onClick: () => void;
  name: string;
  meta: string;
  avatar?: string;
}) {
  return (
    <Toggle
      pressed={lit}
      onPressedChange={onClick}
      className="press min-h-touch gap-sp-3 rounded-card px-sp-3 py-sp-1 text-ink hover-fine:bg-card focus-visible:outline-accent data-pressed:bg-card flex w-full cursor-pointer items-center text-left focus-visible:outline-2"
    >
      {avatar ? (
        <Avatar src={avatar} />
      ) : (
        <span
          aria-hidden="true"
          className="size-avatar bg-ink text-page grid flex-none place-items-center rounded-full"
        >
          <Users className="size-sp-4" />
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <b className="text-row truncate leading-tight font-bold">{name}</b>
        <span className="text-meta text-mute">{meta}</span>
      </span>
    </Toggle>
  );
}

function PositionChips({
  value,
  onChange,
  disabled,
}: {
  value: Aim;
  onChange: (aim: Aim) => void;
  disabled: boolean;
}) {
  return (
    <SegmentedControl<Aim>
      aria-label="Position"
      tone="dark"
      value={value}
      onValueChange={(next) => next !== null && onChange(next)}
      disabled={disabled}
    >
      <SegmentedControlIndicator />
      {AIMS.map((aim) => (
        <SegmentedControlItem key={aim} value={aim}>
          {aim}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

function firstLine(partner: number | null, partners: number): string {
  return partner === null && partners > 1 ? `Reading ${partners} teams` : "Reading their roster";
}

function waitLine(step: number, line: string): string {
  return `${Math.min(step, FIND_STEPS)} of ${FIND_STEPS} · ${line}`;
}

export function weighLine(trade: ShortlistTrade): string {
  const line = (key: "name" | "last") =>
    `Weighing ${trade.gives.map((p) => p[key]).join(", ")} for ${trade.gets.map((p) => p[key]).join(", ")}`;
  const full = line("name");
  return full.length <= WEIGH_FIT ? full : line("last");
}

function useWaitLine(lines: string[], weighs: string[], landed: boolean): string {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(-1);
  useEffect(() => {
    const hold = setTimeout(() => setHeld(index), STEP_HOLD_MS);
    return () => clearTimeout(hold);
  }, [index]);
  useLayoutEffect(() => {
    if (held === index && index < lines.length - 1) setIndex(index + 1);
  }, [held, index, lines.length]);
  const line = lines[Math.min(index, lines.length - 1)];
  const weighing =
    !landed &&
    weighs.length > 0 &&
    index === lines.length - 1 &&
    line.startsWith(waitLine(FIND_STEPS, ""));
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!weighing) return;
    const next = setTimeout(() => setTurn(turn + 1), turn === 0 ? STEP_HOLD_MS : WEIGH_MS);
    return () => clearTimeout(next);
  }, [weighing, turn]);
  return weighing && turn > 0 ? weighs[(turn - 1) % weighs.length] : line;
}

function TeamsRead({ teams, read }: { teams: Team[]; read: number[] }) {
  return (
    <ul aria-hidden="true" className="gap-sp-1 m-0 flex list-none flex-wrap p-0">
      {teams.map((team) => {
        const lit = read.includes(team.roster_id);
        return (
          <li
            key={team.roster_id}
            data-team-read={team.roster_id}
            data-lit={lit}
            className={cn(
              "ring-band rounded-full ring-2 transition-[opacity,scale] duration-250 ease-[var(--ease-out)] motion-reduce:transition-none",
              lit ? "scale-100 opacity-100" : "scale-[0.92] opacity-30",
            )}
          >
            <Avatar src={team.avatar ?? AVATAR_FALLBACK} />
          </li>
        );
      })}
    </ul>
  );
}

function FindWaitHero({
  eyebrow,
  toggle,
  lines,
  weighs,
  landed,
  teams,
  read,
}: {
  eyebrow?: ReactNode;
  toggle?: ReactNode;
  lines: string[];
  weighs: string[];
  landed: boolean;
  teams: Team[];
  read: number[];
}) {
  const [drive] = useState(() => waitDrive(performance.now()));
  const line = useWaitLine(lines, weighs, landed);
  return (
    <Hero
      label="Finding Trades"
      art={<HeroMesh drive={drive} />}
      level={2}
      eyebrow={eyebrow}
      toggle={toggle}
      title="Finding Trades"
      meta="Who has a trade for you?"
      feature={
        <div aria-busy="true">
          <p role="status" className="sr-only">
            {line}
          </p>
          <div aria-hidden="true" className="gap-sp-5 flex flex-col">
            <StageLines lines={[line]} />
            <TeamsRead teams={teams} read={read} />
          </div>
        </div>
      }
    />
  );
}

function LeanWord({ lean }: { lean: Lean }) {
  const yes = lean === "Send it" || lean === "Lean yes";
  return (
    <h3
      className={cn(
        "text-score m-0 leading-tight font-black tracking-tight",
        yes ? "text-accent-ink" : "text-ink",
      )}
    >
      {lean}
    </h3>
  );
}

function FoldedBullets({ trade, idBase }: { trade: FinderTrade; idBase: string }) {
  return (
    <Collapsible className="flex flex-col">
      <CollapsibleTrigger className="press group -mx-sp-2 min-h-touch gap-sp-1 rounded-pill px-sp-2 text-meta text-ink focus-visible:outline-accent flex w-fit cursor-pointer items-center font-bold focus-visible:outline-2">
        Why it works · {trade.bullets.length}
        <ChevronDown
          aria-hidden="true"
          style={{ transitionTimingFunction: `cubic-bezier(${SMOOTH_OUT.join(",")})` }}
          className="size-sp-4 transition-transform duration-250 group-data-open:-scale-y-100 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="pt-sp-2 pb-sp-1">
          <BulletRows bullets={trade.bullets} idBase={idBase} />
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

function FinderCard({
  trade,
  asker,
  index,
  count,
  delay,
  onOpen,
  disabled,
}: {
  trade: FinderTrade;
  asker: number;
  index: number;
  count: number;
  delay: number;
  onOpen: () => void;
  disabled: boolean;
}) {
  const off = useMotionOff();
  const { partner } = ledgerOf(trade, asker);
  return (
    <motion.article
      aria-label={`Trade ${index + 1} of ${count}`}
      initial={off ? false : { opacity: 0, y: 12, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, ease: EASE_OUT, delay }}
      className="gap-sp-3 rounded-card border-rule bg-page p-sp-4 flex flex-col border"
    >
      <div className="gap-sp-3 flex items-baseline justify-between">
        {trade.lean !== null ? (
          <LeanWord lean={trade.lean} />
        ) : (
          <h3 className="text-meta text-accent-ink m-0 font-mono leading-tight font-bold tracking-wide uppercase">
            Trade {index + 1} of {count}
          </h3>
        )}
        <span className="text-meta text-mute min-w-0 truncate">With {partner}</span>
      </div>
      {trade.case !== null && (
        <p className="max-w-measure text-body leading-body text-ink-2 m-0 line-clamp-3 text-pretty">
          {trade.case}
        </p>
      )}
      <Ledger offer={trade} asker={asker} />
      {trade.bullets.length > 0 && <FoldedBullets trade={trade} idBase={`pick-${index + 1}`} />}
      {trade.fact_lines.length > 0 && (
        <ul
          aria-label="Facts"
          className="max-w-measure gap-sp-2 text-meta text-ink-2 m-0 flex list-none flex-col p-0"
        >
          {trade.fact_lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <Button
        className="press h-touch rounded-card px-sp-4 text-lead w-full font-bold"
        disabled={disabled}
        onClick={onOpen}
      >
        See the Full Result
      </Button>
    </motion.article>
  );
}

function NearFold({ doc, after }: { doc: FindResponse; after: number }) {
  const off = useMotionOff();
  if (doc.near.length === 0) return null;
  return (
    <motion.div
      initial={off ? false : { opacity: 0, y: 12, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, ease: EASE_OUT, delay: after * STAGGER_S }}
    >
      <NearIdeas near={doc.near.slice(0, MAX_NEAR)} asker={doc.trade_pair.asker.roster_id} />
    </motion.div>
  );
}

const STAGGER_S = 0.08;

function MoreLine({ left }: { left: number }) {
  const off = useMotionOff();
  const text = `Writing ${left} more ${left === 1 ? "trade" : "trades"}`;
  return (
    <motion.p
      layout={off ? false : "position"}
      aria-live="polite"
      initial={off ? false : { opacity: 0, y: 12, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="min-h-touch text-row m-0 grid items-center font-bold"
    >
      <motion.span
        key={text}
        className={cn(
          "col-start-1 row-start-1",
          off
            ? "text-mute"
            : "shimmer-sweep [background-image:linear-gradient(90deg,var(--color-mute)_0%,var(--color-mute)_40%,var(--color-ink)_50%,var(--color-mute)_60%,var(--color-mute)_100%)] [background-size:400%_100%] bg-clip-text text-transparent",
        )}
        initial={off ? false : { opacity: 0, filter: "blur(2px)" }}
        animate={off ? undefined : { opacity: 1, filter: "blur(0px)" }}
        transition={{
          opacity: { duration: 0.15, ease: "easeInOut" },
          filter: { duration: 0.15, ease: "easeInOut" },
        }}
      >
        {text}
      </motion.span>
    </motion.p>
  );
}

function FinderResult({
  trades: streamed,
  most,
  asker,
  doc,
  onOpen,
  disabled,
}: {
  trades: FinderTrade[];
  most: number;
  asker: number;
  doc: FindResponse | null;
  onOpen: (trade: FinderTrade, doc: FindResponse) => void;
  disabled: boolean;
}) {
  const all = doc === null ? streamed : doc.trades;
  const trades = doc?.fallback ? all : all.slice(0, MAX_PICKS);
  const shown = useRef(0);
  const before = Math.min(shown.current, trades.length);
  useEffect(() => {
    shown.current = trades.length;
  });
  const off = useMotionOff();
  const list = useRef<HTMLOListElement>(null);
  const landed = trades.length > 0;
  const streaming = doc === null;
  useEffect(() => {
    if (!landed || !streaming) return;
    const card = list.current?.firstElementChild;
    if (!card || card.getBoundingClientRect().bottom <= window.innerHeight) return;
    card.scrollIntoView?.({ behavior: off ? "auto" : "smooth", block: "start" });
  }, [landed, streaming, off]);
  const left = doc === null ? Math.min(most, MAX_PICKS) - trades.length : 0;
  const count = doc === null ? Math.max(Math.min(most, MAX_PICKS), trades.length) : trades.length;
  if (doc === null && trades.length === 0) return null;
  return (
    <div className="gap-sp-4 pt-sp-5 flex flex-col">
      {doc !== null && doc.empty !== null && <p className="text-lead m-0 font-bold">{doc.empty}</p>}
      {doc !== null && doc.fallback && doc.trades.length > 0 && (
        <p className="text-lead text-ink-2 m-0">
          The picks did not come through. These are the trades the search kept, with their facts.
        </p>
      )}
      {trades.length > 0 && (
        <ol
          ref={list}
          aria-label="Trade ideas"
          className="gap-sp-4 m-0 flex list-none flex-col p-0"
        >
          {trades.map((trade, i) => (
            <li key={trade.offer_id} data-offer-id={trade.offer_id} className="scroll-mt-sp-4">
              <FinderCard
                trade={trade}
                asker={asker}
                index={i}
                count={count}
                delay={Math.max(0, i - before) * STAGGER_S}
                onOpen={() => doc !== null && onOpen(trade, doc)}
                disabled={disabled || doc === null}
              />
            </li>
          ))}
        </ol>
      )}
      {left > 0 && <MoreLine left={left} />}
      {doc !== null && (
        <>
          <NearFold doc={doc} after={Math.max(0, trades.length - before)} />
          <div className="pb-sp-5">
            <NoChartLine asOf={doc.as_of} />
            <AsOfLine doc={doc} />
          </div>
        </>
      )}
    </div>
  );
}

export function TradeFinder({
  teams,
  target,
  asker,
  onAsker,
  passphrase,
  onUnauthorized,
  onRostersStale,
  onOpen,
  onFindingChange,
  eyebrow,
  toggle,
  locked = false,
}: TradeFinderProps) {
  const [partner, setPartner] = useState<number | null>(null);
  const [aim, setAim] = useState<Aim>("Any");
  const [find, setFind] = useState<FindState>({ status: "idle" });
  const [block, setBlock] = useState<{ asker: number | null; blockIds: string[] }>({
    asker,
    blockIds: [],
  });
  if (block.asker !== asker) setBlock({ asker, blockIds: [] });
  const { blockIds } = block;
  const request = useRequest();

  const partners = teams.filter((team) => team.roster_id !== asker);
  const finding = find.status === "finding";
  const off = locked || finding;

  useEffect(() => {
    onFindingChange?.(finding);
  }, [finding, onFindingChange]);

  function pickPartner(rosterId: number | null) {
    request.drop();
    setPartner(rosterId);
    setFind({ status: "idle" });
  }

  function pickAim(next: Aim) {
    request.drop();
    setAim(next);
    setFind({ status: "idle" });
  }

  function changeBlock(next: string[]) {
    request.drop();
    setBlock({ asker, blockIds: next });
    setFind({ status: "idle" });
  }

  async function submit() {
    if (asker === null) return;
    const run = request.start();
    const { controller } = run;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);
    setFind({
      status: "finding",
      lines: [waitLine(1, firstLine(partner, partners.length))],
      read: [],
      trades: [],
      most: MAX_PICKS,
      shortlist: [],
    });
    let step = 0;
    const events = {
      onStep: (line: string, live: boolean) => {
        if (!live || !run.isCurrent()) return;
        step += 1;
        const next = waitLine(step, line);
        setFind((now) =>
          now.status === "finding" && now.lines[now.lines.length - 1] !== next
            ? { ...now, lines: [...now.lines, next] }
            : now,
        );
      },
      onTeam: (rosterId: number) => {
        if (!run.isCurrent()) return;
        setFind((now) =>
          now.status === "finding" && !now.read.includes(rosterId)
            ? { ...now, read: [...now.read, rosterId] }
            : now,
        );
      },
      onShortlist: (shortlist: ShortlistTrade[]) => {
        if (!run.isCurrent()) return;
        setFind((now) => (now.status === "finding" ? { ...now, shortlist } : now));
      },
      onTrade: (_index: number, most: number, trade: FinderTrade) => {
        if (!run.isCurrent()) return;
        setFind((now) =>
          now.status === "finding" && !now.trades.some((kept) => kept.offer_id === trade.offer_id)
            ? { ...now, trades: [...now.trades, trade], most }
            : now,
        );
      },
      onTradesCount: (count: number) => {
        if (!run.isCurrent()) return;
        setFind((now) => (now.status === "finding" ? { ...now, most: count } : now));
      },
      onTradesDone: () => {
        if (!run.isCurrent()) return;
        setFind((now) => (now.status === "finding" ? { ...now, most: now.trades.length } : now));
      },
    };
    try {
      const doc = await streamFind(
        target,
        passphrase,
        findBody(target.season, asker, partner, aim, blockIds),
        events,
        controller.signal,
      );
      if (run.isCurrent()) setFind({ status: "done", doc });
    } catch (error) {
      if (!run.isCurrent()) return;
      if (error instanceof ApiError && error.status === 401) onUnauthorized();
      else
        setFind({ status: "error", ...toErrorLine(error, timedOut, "The search took too long.") });
      if (error instanceof ApiError && error.status === 422) onRostersStale?.();
    } finally {
      clearTimeout(timer);
    }
  }

  const pickers = (
    <div className="gap-sp-3 flex flex-col">
      <TeamChoice
        label="Your team"
        listName="Teams"
        teams={teams}
        value={asker}
        onChange={(rosterId) => rosterId !== null && onAsker(rosterId)}
        disabled={off || teams.length === 0}
      />
      {asker !== null && (
        <TradeBlock
          players={teams.find((team) => team.roster_id === asker)?.players ?? []}
          blockIds={blockIds}
          onBlockChange={changeBlock}
          disabled={off}
        />
      )}
      <TeamChoice
        label="Trade with"
        listName="Partners"
        teams={partners}
        value={partner}
        every="Every team"
        onChange={pickPartner}
        disabled={off || asker === null}
      />
      <PositionChips value={aim} onChange={pickAim} disabled={off} />
      {find.status === "error" && (
        <div className="rounded-card bg-page px-sp-3 py-sp-2">
          <ErrorLine>{find.message}</ErrorLine>
        </div>
      )}
    </div>
  );

  const action =
    find.status === "error" ? (
      <Button
        variant="plain"
        pending
        onClick={submit}
        disabled={locked || asker === null}
        pendingAnnouncement=""
        className="press h-touch gap-sp-2 rounded-card bg-accent px-sp-4 text-lead text-on-dark focus-visible:outline-on-dark flex w-full cursor-pointer items-center justify-center font-bold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 data-pending:opacity-80"
      >
        <RotateCcw aria-hidden="true" className="size-sp-4" />
        Try Again
      </Button>
    ) : (
      <Button
        variant="plain"
        pending
        onClick={submit}
        disabled={locked || asker === null}
        pendingAnnouncement=""
        className="press h-touch rounded-card bg-accent px-sp-4 text-lead text-on-dark focus-visible:outline-on-dark flex w-full cursor-pointer items-center justify-center font-bold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 data-pending:opacity-80"
      >
        Find a Trade
      </Button>
    );

  const result =
    find.status === "done"
      ? { trades: [], most: 0, asker: find.doc.trade_pair.asker.roster_id, doc: find.doc }
      : find.status === "finding" && asker !== null
        ? { trades: find.trades, most: find.most, asker, doc: null }
        : null;

  const searched =
    partner === null ? partners : partners.filter((team) => team.roster_id === partner);

  return (
    <section aria-label="Trade Ideas" className="flex flex-col">
      {find.status === "finding" ? (
        <FindWaitHero
          eyebrow={eyebrow}
          toggle={toggle}
          lines={find.lines}
          weighs={find.shortlist.map(weighLine)}
          landed={find.trades.length > 0}
          teams={searched}
          read={find.read}
        />
      ) : (
        <Hero
          label="Trade Ideas"
          art={<HeroMesh />}
          eyebrow={eyebrow}
          toggle={toggle}
          title="Trade Ideas"
          meta="Who has a trade for you?"
          feature={pickers}
          action={action}
        />
      )}
      {result !== null && <FinderResult {...result} onOpen={onOpen} disabled={locked} />}
    </section>
  );
}
