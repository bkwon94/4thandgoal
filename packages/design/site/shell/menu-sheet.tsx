"use client";

import {
  ArrowLeftRightIcon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  DicesIcon,
  HouseIcon,
  MenuIcon,
  TrophyIcon,
  UsersIcon,
  WalletIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "../ui/collapsible";
import {
  Sheet,
  SheetBackdrop,
  SheetContent,
  SheetGrip,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { weekChipLabel, type Destination, type NavItem, type NavKind, type WeekLink } from "./nav";

type SheetKind = Exclude<NavKind, "midseason">;

const CloseMenuSheet = createContext<((then: () => void) => void) | null>(null);

export function useCloseMenuSheet() {
  return useContext(CloseMenuSheet);
}

const ICONS: Record<Exclude<NavKind, "midseason">, LucideIcon> = {
  home: HouseIcon,
  week: CalendarDaysIcon,
  rankings: TrophyIcon,
  managers: UsersIcon,
  analyzer: ArrowLeftRightIcon,
  waiver: WalletIcon,
  sim: DicesIcon,
};

const DESKTOP = "(min-width: 64rem)";

const NOTES: Record<SheetKind, string> = {
  home: "Ask about your team",
  week: "Scores and recaps",
  rankings: "The league, ranked",
  managers: "Grades and records",
  analyzer: "Check a trade",
  waiver: "Adds worth a claim",
  sim: "Your path to the playoffs",
};

type MenuSheetProps = {
  items: NavItem[];
  weeks: WeekLink[];
  seasons?: Destination[];
  current?: string;
  pageHref?: string;
  foot?: ReactNode;
};

export function MenuSheet({
  items: all,
  weeks,
  seasons = [],
  current,
  pageHref,
  foot,
}: MenuSheetProps) {
  const items = all.filter(
    (item): item is NavItem & { kind: SheetKind } => item.kind !== "midseason",
  );
  const [open, setOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const afterClose = useRef<(() => void) | null>(null);
  const closeThen = (then: () => void) => {
    afterClose.current = then;
    setOpen(false);
  };
  const closed = (isOpen: boolean) => {
    const then = afterClose.current;
    if (isOpen || !then) return;
    afterClose.current = null;
    then();
  };

  // WARNING: A ui-sdk Drawer modal hidden by CSS still makes the page inert, so the sheet closes at the desktop breakpoint.
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia(DESKTOP);
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  // WARNING: The ui-sdk Drawer springs a top sheet to each new height and jumps the top edge, so each later resize finishes that spring.
  useEffect(() => {
    const el = sheet.current;
    if (!open || !el) return;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      if (el.hasAttribute("data-dragging")) return;
      for (const motion of el.getAnimations()) {
        const frames = (motion.effect as KeyframeEffect | null)?.getKeyframes() ?? [];
        if (frames.some((frame) => "translate" in frame)) motion.finish();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  const band = () => {
    const header = button.current?.closest("header");
    return header ? [header] : [];
  };

  const week = items.find((item) => item.kind === "week");
  // WARNING: The ui-sdk Drawer reads a tap on a dim inside the persistent band as a band tap, so the dim mounts in the body.
  const past = weeks.slice(1);
  return (
    <Sheet
      side="top"
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={closed}
      persistentElements={band}
      container={typeof document === "undefined" ? undefined : document.body}
    >
      <SheetTrigger
        ref={button}
        aria-expanded={open}
        aria-label={open ? "Close the menu" : "Open the menu"}
        className="press -mr-sp-3 size-touch text-ink hover-fine:text-accent-ink desktop:hidden flex flex-none items-center justify-center [@media(scripting:none)]:hidden"
      >
        <span aria-hidden data-open={open || undefined} className="menu-icon">
          <MenuIcon className="size-sp-5" />
          <XIcon className="size-sp-5" />
        </span>
      </SheetTrigger>
      <SheetBackdrop data-testid="menu-scrim" data-menu-sheet="" className="desktop:hidden" />
      <SheetContent ref={sheet} data-menu-sheet="" className="desktop:hidden flex w-full flex-col">
        <SheetTitle className="sr-only">Pages</SheetTitle>
        <nav aria-label="Pages">
          <ul className="max-w-band gap-sp-1 px-gutter pt-sp-2 pb-sp-1 m-0 mx-auto flex list-none flex-col">
            {items.map((item) => {
              const Icon = ICONS[item.kind];
              const here = item.href === current;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={here ? "page" : undefined}
                    className="press min-h-dock gap-sp-3 rounded-tile px-sp-2 text-ink hover-fine:bg-raised aria-[current=page]:bg-raised flex items-center no-underline"
                  >
                    <span
                      aria-hidden
                      className="size-touch rounded-tile bg-raised text-ink-2 flex flex-none items-center justify-center"
                    >
                      <Icon className="size-sp-5" />
                    </span>
                    <span className="flex min-w-0 flex-auto flex-col">
                      <span className="text-body truncate leading-tight font-semibold">
                        {item.label}
                      </span>
                      <span className="text-meta text-mute truncate leading-tight">
                        {item.note ?? NOTES[item.kind]}
                      </span>
                    </span>
                    {here && (
                      <CheckIcon
                        aria-hidden
                        data-check=""
                        className="size-sp-5 text-accent-ink flex-none"
                        strokeWidth={2.5}
                      />
                    )}
                  </a>
                  {item === week && (past.length > 0 || seasons.length > 0) && (
                    // oxlint-disable-next-line design/no-arbitrary-value -- the rows line up under the label, past the 44 px icon and one step
                    <div className="pl-[calc(var(--spacing-touch)+var(--spacing-sp-5))]">
                      {past.length > 0 && (
                        <PastWeeks
                          weeks={past}
                          pageHref={pageHref}
                          open={pastOpen}
                          onToggle={() => setPastOpen((was) => !was)}
                        />
                      )}
                      {seasons.length > 0 && <PastSeasons seasons={seasons} pageHref={pageHref} />}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        {foot && (
          <CloseMenuSheet.Provider value={closeThen}>
            <div className="max-w-band px-gutter pb-sp-1 mx-auto w-full">{foot}</div>
          </CloseMenuSheet.Provider>
        )}
        <SheetGrip className="mb-sp-2" />
      </SheetContent>
    </Sheet>
  );
}

type PastWeeksProps = { weeks: WeekLink[]; pageHref?: string; open: boolean; onToggle: () => void };

function PastWeeks({ weeks, pageHref, open, onToggle }: PastWeeksProps) {
  return (
    <Collapsible open={open} onOpenChange={onToggle}>
      <CollapsibleTrigger className="press min-h-touch gap-sp-1 text-meta text-ink-2 hover-fine:text-ink flex items-center font-semibold">
        Past weeks
        <ChevronDownIcon
          aria-hidden
          data-open={open || undefined}
          className="menu-chevron size-sp-4"
        />
      </CollapsibleTrigger>
      <CollapsiblePanel grow>
        <ul aria-label="Past weeks" className="gap-sp-2 pb-sp-2 m-0 flex list-none flex-wrap p-0">
          {weeks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                aria-current={link.href === pageHref ? "page" : undefined}
                className="press min-h-touch min-w-touch rounded-pill border-rule bg-card px-sp-4 text-meta tracking-caps text-ink aria-[current=page]:border-accent flex items-center justify-center border font-mono font-bold no-underline"
              >
                {weekChipLabel(link.number)}
              </a>
            </li>
          ))}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}

type PastSeasonsProps = { seasons: Destination[]; pageHref?: string };

function PastSeasons({ seasons, pageHref }: PastSeasonsProps) {
  return (
    <ul aria-label="Past seasons" className="m-0 list-none p-0">
      {seasons.map((season) => (
        <li key={season.href}>
          <a
            href={season.href}
            aria-current={season.href === pageHref ? "page" : undefined}
            className="press min-h-touch gap-sp-1 text-meta text-ink-2 hover-fine:text-ink aria-[current=page]:text-ink flex items-center font-semibold no-underline"
          >
            {season.label}
            <ChevronRightIcon aria-hidden className="size-sp-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}
