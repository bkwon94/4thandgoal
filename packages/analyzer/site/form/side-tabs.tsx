/**
 * The switcher of the sides of a trade: one tab per team, with a pill that slides to the open tab, and one panel per tab.
 * The same switcher holds a 2-team and a 3-team trade at every width, so each trade size reads with one pattern.
 */
"use client";

import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@cpc/design/ui/tabs";
import { useState, type ReactNode } from "react";
import { cn } from "@cpc/design/lib/utils";

/* One tab: its key, the team name on the tab, and the panel it opens. */
export type SideTab = { key: string | number; label: string; panel: ReactNode };

/* The first tab opens first, so a caller puts the tab of the asker first.
   The ui-sdk Tabs give the roving focus and the arrow keys, which wrap at each end, as the tab pattern of the ARIA guide says.
   The tabs share the bar in equal columns. A long team name wraps to two lines in its column, so a 3-team trade fits the phone width with no scroll.
   The pill is the indicator of the tabs. It slides with the brand ease-out in 250 ms, and the label color turns in step.
   Reduced motion and the first placement move both at once.
   Each panel stays in the page and a closed panel is hidden, so a screen reader finds every side. */
export function SideTabs({ label, tabs }: { label: string; tabs: SideTab[] }) {
  const [open, setOpen] = useState(String(tabs[0]?.key));
  const count = tabs.length;

  return (
    <Tabs
      value={open}
      onValueChange={(next) => next !== null && setOpen(next)}
      className="gap-sp-4 flex flex-col"
    >
      <TabsList
        aria-label={label}
        className="rounded-pill border-rule bg-card p-sp-1 relative grid border"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {/* The pill sits first, so each tab paints over it. It is decorative, because aria-selected names the open tab.
            It stays hidden until the tabs measure the open tab. */}
        <TabsIndicator
          aria-hidden="true"
          className="rounded-pill bg-accent pointer-events-none absolute top-(--active-tab-top) left-(--active-tab-left) h-(--active-tab-height) w-(--active-tab-width) transition-[left,width] duration-250 ease-out not-data-visible:invisible data-[activation-direction=none]:transition-none motion-reduce:transition-none"
        />
        {tabs.map((tab) => {
          const selected = String(tab.key) === open;
          return (
            <TabsTab
              key={tab.key}
              value={String(tab.key)}
              className={cn(
                "press min-h-touch rounded-pill px-sp-2 py-sp-1 text-meta relative min-w-0 cursor-pointer leading-tight font-bold text-balance break-words transition-[color,transform] duration-250 ease-out motion-reduce:transition-none",
                "focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2",
                selected ? "text-on-dark" : "text-ink hover-fine:text-accent-ink",
              )}
            >
              <span className="line-clamp-2">{tab.label}</span>
            </TabsTab>
          );
        })}
      </TabsList>
      {tabs.map((tab) => (
        <TabsPanel
          key={tab.key}
          value={String(tab.key)}
          keepMounted
          className="focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {tab.panel}
        </TabsPanel>
      ))}
    </Tabs>
  );
}
