"use client";

import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@cpc/design/ui/tabs";
import { useState, type ReactNode } from "react";
import { cn } from "@cpc/design/lib/utils";

export type SideTab = { key: string | number; label: string; panel: ReactNode };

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
