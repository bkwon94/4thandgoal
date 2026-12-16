"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type PublishedTeam = { rosterId: number; names: string[]; avatarUrl: string | null };

type LiveTeam = { name: string; avatarUrl: string | null };
type LiveTeams = Record<string, LiveTeam>;

const SLEEPER = "https://api.sleeper.app/v1/league";
const AVATAR_THUMB = "https://sleepercdn.com/avatars/thumbs/";
const CACHE_MS = 5 * 60 * 1000;
const WAIT_MS = 3000;
const LOCAL_AVATAR = /\/\d{4}\/week-\d{2}\/avatars\/(\d+)\.\w+$/;

type RawRoster = { roster_id: number; owner_id: string | null };
type RawUser = {
  user_id: string;
  display_name: string;
  avatar?: string | null;
  metadata?: { team_name?: string | null; avatar?: string | null } | null;
};

const cacheKey = (leagueId: string) => `live-names:${leagueId}`;

function cached(leagueId: string): LiveTeams | null {
  try {
    const raw = sessionStorage.getItem(cacheKey(leagueId));
    if (!raw) return null;
    const entry = JSON.parse(raw) as { at: number; teams: LiveTeams };
    return Date.now() - entry.at < CACHE_MS ? entry.teams : null;
  } catch {
    return null;
  }
}

function liveTeam(user: RawUser): LiveTeam {
  const name = (user.metadata?.team_name || user.display_name).trim();
  const avatarUrl = user.metadata?.avatar || (user.avatar ? AVATAR_THUMB + user.avatar : null);
  return { name, avatarUrl };
}

async function fetchLive(leagueId: string, waitMs: number): Promise<LiveTeams | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), waitMs);
  try {
    const get = async <T,>(path: string): Promise<T> => {
      const answer = await fetch(`${SLEEPER}/${leagueId}/${path}`, { signal: controller.signal });
      if (!answer.ok) throw new Error(`Sleeper ${path} answered ${answer.status}`);
      return (await answer.json()) as T;
    };
    const [rosters, users] = await Promise.all([
      get<RawRoster[]>("rosters"),
      get<RawUser[]>("users"),
    ]);
    const byId = new Map(users.map((user) => [user.user_id, user]));
    const teams: LiveTeams = {};
    for (const roster of rosters) {
      const user = roster.owner_id ? byId.get(roster.owner_id) : undefined;
      if (user) teams[String(roster.roster_id)] = liveTeam(user);
    }
    sessionStorage.setItem(cacheKey(leagueId), JSON.stringify({ at: Date.now(), teams }));
    return teams;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function nameSwaps(teams: PublishedTeam[], live: LiveTeams): [string, string][] {
  const liveNames = new Set(Object.values(live).map((team) => team.name));
  const swaps: [string, string][] = [];
  for (const team of teams) {
    const now = live[String(team.rosterId)]?.name;
    if (!now) continue;
    for (const old of new Set(team.names)) {
      if (old && old !== now && !liveNames.has(old)) swaps.push([old, now]);
    }
  }
  return swaps.sort((a, b) => b[0].length - a[0].length);
}

function avatarSwaps(
  teams: PublishedTeam[],
  live: LiveTeams,
): Map<number, { from: string | null; to: string }> {
  const swaps = new Map<number, { from: string | null; to: string }>();
  for (const team of teams) {
    const to = live[String(team.rosterId)]?.avatarUrl;
    if (to && to !== team.avatarUrl) swaps.set(team.rosterId, { from: team.avatarUrl, to });
  }
  return swaps;
}

let shown: { teams: PublishedTeam[]; live: LiveTeams } | null = null;
const watchers = new Set<() => void>();

function show(next: typeof shown) {
  shown = next;
  for (const watcher of watchers) watcher();
}

function watch(watcher: () => void): () => void {
  watchers.add(watcher);
  return () => watchers.delete(watcher);
}

export function useLiveName(rosterId: number, published: string): string {
  const now = useSyncExternalStore(
    watch,
    () => liveNameOf(rosterId, published),
    () => null,
  );
  return now ?? published;
}

function liveNameOf(rosterId: number, published: string): string | null {
  const team = shown?.teams.find((each) => each.rosterId === rosterId);
  if (!team?.names.includes(published)) return null;
  return shown?.live[String(rosterId)]?.name || null;
}

const written = new WeakMap<Node, string>();

function swapWhole(text: string, old: string, now: string): string {
  if (!text.includes(old)) return text;
  const escaped = old.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(
    new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "gu"),
    () => now,
  );
}

function swapText(root: Node, swaps: [string, string][]) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? "";
    if (written.get(node) === text) continue;
    const parent = node.parentElement?.tagName;
    if (parent === "SCRIPT" || parent === "STYLE") continue;
    let next = text;
    for (const [old, now] of swaps) next = swapWhole(next, old, now);
    if (next !== text) {
      written.set(node, next);
      node.nodeValue = next;
    }
  }
}

function rosterOf(
  img: HTMLImageElement,
  avatars: Map<number, { from: string | null; to: string }>,
): number | null {
  const src = img.getAttribute("src") ?? "";
  const local = LOCAL_AVATAR.exec(new URL(src, window.location.href).pathname);
  if (local) return Number(local[1]);
  for (const [rosterId, { from }] of avatars) if (from && src === from) return rosterId;
  return null;
}

function swapAvatars(
  root: ParentNode,
  avatars: Map<number, { from: string | null; to: string }>,
  loaded: Set<number>,
) {
  for (const img of root.querySelectorAll<HTMLImageElement>("img:not([data-live-avatar])")) {
    const rosterId = rosterOf(img, avatars);
    const swap = rosterId === null ? undefined : avatars.get(rosterId);
    if (swap && loaded.has(rosterId!) && img.getAttribute("src") !== swap.to)
      img.setAttribute("src", swap.to);
  }
}

export function LiveNames({
  leagueId,
  teams,
  on = true,
  waitMs = WAIT_MS,
}: {
  leagueId: string;
  teams: PublishedTeam[];
  on?: boolean;
  waitMs?: number;
}) {
  const [live, setLive] = useState<LiveTeams | null>(null);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    if (!on || teams.length === 0) return;
    let current = true;
    const hit = cached(leagueId);
    if (hit) setLive(hit);
    else void fetchLive(leagueId, waitMs).then((answer) => current && answer && setLive(answer));
    return () => {
      current = false;
    };
  }, [leagueId, teams, on, waitMs]);

  const avatars = live
    ? avatarSwaps(teams, live)
    : new Map<number, { from: string | null; to: string }>();

  useEffect(() => {
    if (!on || !live) return;
    show({ teams, live });
    return () => show(null);
  }, [teams, live, on]);

  useEffect(() => {
    if (!on || !live) return;
    const swaps = nameSwaps(teams, live);
    const apply = () => {
      if (swaps.length > 0) swapText(document.body, swaps);
      if (loaded.size > 0) swapAvatars(document.body, avatarSwaps(teams, live), loaded);
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["src"],
    });
    return () => observer.disconnect();
  }, [teams, live, on, loaded]);

  if (!on) return null;
  return (
    <>
      {[...avatars].map(([rosterId, { to }]) => (
        <img
          key={rosterId}
          src={to}
          alt=""
          hidden
          aria-hidden="true"
          data-live-avatar=""
          onLoad={() => setLoaded((done) => new Set(done).add(rosterId))}
        />
      ))}
    </>
  );
}
