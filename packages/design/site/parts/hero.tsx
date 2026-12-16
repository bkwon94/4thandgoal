/**
 * The hero: the one loud surface of a page, with the grid texture, the brand glow, and the four corner brackets.
 * It sits on the band color in both themes, so the hero stays dark in light. The page fills the seven hero slots.
 * Use it when: a page needs its one loud top surface.
 * Do not use it when: the page has no hero. Use `WeekLine`.
 */
import type { ReactNode } from "react";
import { cn } from "../lib/utils";
import { HeroSceneCanvas } from "./hero-scene";
import type { HeroScene } from "./scene-math";

type HeroSlots = {
  eyebrow?: ReactNode;
  toggle?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  feature?: ReactNode;
  stats?: ReactNode;
  action?: ReactNode;
  level?: 1 | 2;
  scene?: HeroScene;
  children?: never;
};

type HeroProps = HeroSlots & {
  label: string;
  className?: string;
  art?: ReactNode;
};

const BRACKETS = [
  "top-sp-3 left-sp-3 border-t-2 border-l-2",
  "top-sp-3 right-sp-3 border-t-2 border-r-2",
  "bottom-sp-3 left-sp-3 border-b-2 border-l-2",
  "bottom-sp-3 right-sp-3 border-b-2 border-r-2",
];

const EYEBROW =
  "w-fit font-mono text-meta leading-tight font-bold tracking-wide text-accent-text uppercase";
const TITLE =
  "m-0 w-fit font-sans text-headline leading-tight font-light tracking-tight text-balance break-words";
const META = "w-fit max-w-measure tablet:max-w-[24rem] text-lead leading-body text-on-dark-2";

function Slots({
  eyebrow,
  toggle,
  title,
  meta,
  feature,
  stats,
  action,
  level = 1,
  scene,
}: HeroSlots) {
  const Heading = level === 1 ? "h1" : "h2";
  const eyebrowSlot = eyebrow !== undefined && (
    <div data-hero-slot="eyebrow" className={EYEBROW}>
      {eyebrow}
    </div>
  );
  return (
    <div className="gap-sp-6 tablet:grid tablet:grid-cols-[minmax(0,1fr)_fit-content(40%)] tablet:gap-x-sp-6 flex flex-col">
      {toggle !== undefined && (
        <div className="gap-sp-3 tablet:col-span-2 flex flex-col">
          {eyebrowSlot}
          <div data-hero-slot="toggle">{toggle}</div>
        </div>
      )}
      <div className="gap-sp-2 tablet:col-start-1 flex flex-col">
        {toggle === undefined && eyebrowSlot}
        <Heading data-hero-slot="title" className={TITLE}>
          {title}
        </Heading>
      </div>
      {meta !== undefined && (
        <div
          data-hero-slot="meta"
          className={cn(META, "tablet:col-start-2 tablet:justify-self-end")}
        >
          {meta}
        </div>
      )}
      {scene !== undefined && (
        <div className="tablet:col-span-2">
          <HeroSceneCanvas scene={scene} />
        </div>
      )}
      {feature !== undefined && (
        <div data-hero-slot="feature" className="tablet:col-span-2">
          {feature}
        </div>
      )}
      {(stats !== undefined || action !== undefined) && (
        <div className="gap-sp-6 tablet:col-span-2 tablet:flex-row tablet:items-end tablet:justify-between relative flex flex-col">
          {stats !== undefined && (
            <div
              aria-hidden="true"
              data-hero-rule
              className="-top-sp-3 via-rule-dark tablet:block pointer-events-none absolute inset-x-0 hidden h-px bg-linear-to-r from-transparent to-transparent"
            />
          )}
          {stats !== undefined && (
            <div data-hero-slot="stats" className="gap-sp-2 flex flex-wrap">
              {stats}
            </div>
          )}
          {action !== undefined && (
            <div
              data-hero-slot="action"
              className="gap-sp-2 tablet:grow tablet:justify-end flex flex-wrap items-center"
            >
              {action}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function HeroFrame({
  label,
  className,
  art,
  children,
}: {
  label: string;
  className?: string;
  art?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={cn(
        "rounded-hero border-rule-dark bg-band px-hero-x py-hero-y text-on-dark relative overflow-hidden border",
        className,
      )}
    >
      <div aria-hidden="true">
        <div
          data-hero-art="texture"
          className={cn(
            "pointer-events-none absolute inset-0",
            art === undefined && "hero-texture",
          )}
        >
          {art}
        </div>
        {BRACKETS.map((place) => (
          <span
            key={place}
            data-hero-art="bracket"
            className={`size-bracket border-on-dark-muted pointer-events-none absolute ${place}`}
          />
        ))}
      </div>
      <div data-hero-content className="relative">
        {children}
      </div>
    </section>
  );
}

export function Hero({ label, className, art, ...slots }: HeroProps) {
  return (
    <HeroFrame label={label} className={className} art={art}>
      <Slots {...slots} />
    </HeroFrame>
  );
}
