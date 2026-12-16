"use client";

import { motion } from "framer-motion";
import { forwardRef, useId } from "react";
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  DicesIcon,
  ListOrderedIcon,
  type LucideIcon,
  NewspaperIcon,
  UsersIcon,
} from "lucide-react";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@cpc/design/ui/collapsible";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import type { SitePage } from "@/app/site-pages";
import { ALL_PAGES, type SiteAnswerPage } from "./ask-api";
import { QuestionBubble, Surface } from "./miss-card";
import { FAST, QUICK, fadeIn, staggerOf } from "./motion";

const nameOf = (page: SitePage) => (page.key === "week" ? page.label : `the ${page.label}`);
export const cardLead = (page: SitePage) => {
  const name = nameOf(page);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} has its own page.`;
};
export const NONE_LEAD = "The site has no page for that. Here is what it has.";

type PageGroups = { tools: SitePage[]; reads: SitePage[] };

function groupsOf(pages: SitePage[]): PageGroups {
  return { tools: pages.filter((page) => page.tool), reads: pages.filter((page) => !page.tool) };
}

function listLead({ tools, reads }: PageGroups): string {
  return `The site has ${tools.length} ${tools.length === 1 ? "tool" : "tools"} and ${reads.length} ${reads.length === 1 ? "page" : "pages"} to read.`;
}

const ICONS: Record<string, LucideIcon> = {
  week: NewspaperIcon,
  rankings: ListOrderedIcon,
  managers: UsersIcon,
  analyzer: ArrowLeftRightIcon,
  midseason: BookOpenIcon,
  sim: DicesIcon,
};

function PageIcon({ page, className }: { page: SitePage; className: string }) {
  const Icon = ICONS[page.key] ?? BookOpenIcon;
  return <Icon aria-hidden className={className} strokeWidth={2} />;
}

const TOOL_TINT = "bg-accent-wash-chosen text-accent-ink";
const READ_ICON_BOX = "bg-raised text-ink-2";
const TOOL_BUTTON = `${TOOL_TINT} transition-[background-color,transform] duration-150 ease-out hover-fine:bg-accent-wash-hover`;
const READ_BUTTON =
  "border border-rule bg-page text-ink transition-[background-color,transform] duration-150 ease-out hover-fine:bg-raised";

function rowIn(off: boolean, index: number) {
  const transition = fadeIn(FAST, staggerOf(index));
  return off
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition }
    : {
        initial: { opacity: 0, y: 8, filter: "blur(2px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        transition,
      };
}

function PageRow({ page, index }: { page: SitePage; index: number }) {
  const off = useMotionOff();
  return (
    <motion.li {...rowIn(off, index)} className="border-rule border-b last:border-b-0">
      <a
        href={page.href}
        className="press group -mx-sp-2 min-h-row-touch gap-x-sp-3 rounded-tile px-sp-2 py-sp-2 text-ink hover-fine:bg-raised grid grid-cols-[auto_minmax(0,1fr)_auto] items-center no-underline transition-[background-color,transform] duration-150 ease-out"
      >
        <span
          className={`grid size-9 place-items-center rounded-[10px] ${page.tool ? TOOL_TINT : READ_ICON_BOX}`}
        >
          <PageIcon page={page} className="size-[18px]" />
        </span>
        <span className="gap-sp-0 flex min-w-0 flex-col">
          <span className="text-body leading-tight font-semibold">{page.label}</span>
          <span className="text-meta leading-body text-mute">{page.blurb}</span>
        </span>
        <ChevronRightIcon
          aria-hidden
          className="size-sp-4 text-mute group-hover:translate-x-sp-0 transition-transform duration-150 ease-out motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
        />
      </a>
    </motion.li>
  );
}

export function PageRows({ pages }: { pages: SitePage[] }) {
  return (
    <ul aria-label="Pages" className="m-0 flex list-none flex-col p-0">
      {pages.map((page, index) => (
        <PageRow key={page.key} page={page} index={index} />
      ))}
    </ul>
  );
}

const TOOL_TILE =
  "border border-transparent bg-accent-wash text-ink transition-[background-color,transform] duration-150 ease-out hover-fine:bg-accent-wash-hover dark:border-rule";
const READ_TILE =
  "door-sheen border border-door-hair bg-card text-ink transition-[background-color,transform] duration-150 ease-out hover-fine:bg-raised";

function tileIn(off: boolean, index: number) {
  const transition = fadeIn(FAST, QUICK / 2 + staggerOf(index));
  return off
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition }
    : {
        initial: { opacity: 0, scale: 0.96 },
        animate: { opacity: 1, scale: 1 },
        transition,
        style: { transformOrigin: "top left" },
      };
}

function PageTile({ page, index }: { page: SitePage; index: number }) {
  const off = useMotionOff();
  return (
    <motion.li {...tileIn(off, index)} className="flex">
      <a
        href={page.href}
        className={`press group gap-sp-3 rounded-card p-sp-4 flex w-full flex-col justify-between no-underline ${page.tool ? `min-h-[156px] ${TOOL_TILE}` : `min-h-[132px] ${READ_TILE}`}`}
      >
        <span className="flex items-start justify-between">
          <span
            className={`grid size-10 place-items-center rounded-full ${page.tool ? TOOL_TINT : READ_ICON_BOX}`}
          >
            <PageIcon page={page} className="size-sp-5" />
          </span>
          <ArrowUpRightIcon
            aria-hidden
            className="size-sp-4 text-mute group-hover:translate-x-sp-0 group-hover:-translate-y-sp-0 transition-transform duration-150 ease-out motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
          />
        </span>
        <span className="gap-sp-1 flex flex-col">
          <span className={`leading-tight font-bold ${page.tool ? "text-lead" : "text-body"}`}>
            {page.label}
          </span>
          <span className="text-meta leading-body text-ink-2">{page.blurb}</span>
        </span>
      </a>
    </motion.li>
  );
}

function TileGroup({
  label,
  pages,
  from,
  wide,
}: {
  label: string;
  pages: SitePage[];
  from: number;
  wide: boolean;
}) {
  const id = useId();
  if (pages.length === 0) return null;
  return (
    <div className="gap-sp-2 flex flex-col">
      <span id={id} className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
        {label}
      </span>
      <ul
        aria-labelledby={id}
        className={`gap-sp-2 m-0 grid list-none grid-cols-2 p-0 ${wide ? "tablet:grid-cols-3" : ""}`}
      >
        {pages.map((page, index) => (
          <PageTile key={page.key} page={page} index={from + index} />
        ))}
      </ul>
    </div>
  );
}

function Launcher({ pages }: { pages: SitePage[] }) {
  const groups = groupsOf(pages);
  const { tools, reads } = groups;
  return (
    <div className="gap-sp-4 flex flex-col">
      <motion.p
        className="text-body leading-body text-ink m-0 font-semibold"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={fadeIn(FAST)}
      >
        {listLead(groups)}
      </motion.p>
      <TileGroup label="Tools" pages={tools} from={0} wide={false} />
      <TileGroup label="Pages to read" pages={reads} from={tools.length} wide />
    </div>
  );
}

function PageCard({ page, others }: { page: SitePage; others: SitePage[] }) {
  return (
    <>
      <p className="text-body text-ink m-0 leading-tight font-semibold">{cardLead(page)}</p>
      <div className="gap-sp-3 flex flex-col">
        <span className="gap-sp-3 flex items-center">
          <span
            className={`rounded-tile grid size-12 flex-none place-items-center ${page.tool ? TOOL_TINT : READ_ICON_BOX}`}
          >
            <PageIcon page={page} className="size-sp-6" />
          </span>
          <span className="text-stat text-ink min-w-0 leading-tight font-bold tracking-tight">
            {page.label}
          </span>
        </span>
        <p className="text-body leading-body text-ink-2 m-0">{page.blurb}</p>
        <a
          href={page.href}
          className={`press min-h-touch gap-sp-2 rounded-pill px-sp-4 text-body flex items-center justify-center leading-tight font-semibold no-underline ${page.tool ? TOOL_BUTTON : READ_BUTTON}`}
        >
          Open {nameOf(page)}
          <ArrowRightIcon aria-hidden className="size-sp-4" strokeWidth={2.25} />
        </a>
      </div>
      {others.length > 0 && (
        <Collapsible className="border-rule pt-sp-1 flex flex-col border-t">
          <CollapsibleTrigger className="group -mx-sp-2 min-h-touch rounded-tile px-sp-2 text-body text-ink-2 hover-fine:bg-raised flex items-center justify-between leading-tight font-semibold transition-colors duration-150 ease-out">
            All pages · {others.length}
            <ChevronDownIcon
              aria-hidden
              className="size-sp-4 transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-open:-scale-y-100 motion-reduce:transition-none"
            />
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div className="pt-sp-2">
              <PageRows pages={others} />
            </div>
          </CollapsiblePanel>
        </Collapsible>
      )}
    </>
  );
}

export const SiteAnswer = forwardRef<
  HTMLElement,
  { question: string; page: SiteAnswerPage; pages: SitePage[] }
>(function SiteAnswer({ question, page, pages }, ref) {
  const target = pages.find((candidate) => candidate.key === page);
  return (
    <article
      ref={ref}
      aria-label={question}
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <QuestionBubble question={question} />
      {page === ALL_PAGES ? (
        <Launcher pages={pages} />
      ) : (
        <Surface>
          {target ? (
            <PageCard page={target} others={pages.filter((other) => other !== target)} />
          ) : (
            <>
              <p className="text-body text-ink m-0 leading-tight font-semibold">{NONE_LEAD}</p>
              <PageRows pages={pages} />
            </>
          )}
        </Surface>
      )}
    </article>
  );
});
