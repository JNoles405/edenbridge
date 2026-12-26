"use client";

// First-time hints: the first time a panel opens, a short note says what it is
// for. Each is shown once per browser (edenbridge.hints.v1), and Settings can
// show them all again.

import { useEffect, useRef, useState } from "react";
import { FEATURES, featureNews, opened, type GameState } from "@/game";

import { Rich } from "./glyph";
const KEY = "edenbridge.hints.v1";

export const HINTS: Record<string, { title: string; text: string }> = {
  orders: { title: "Orders", text: "Merchants want goods for a good price. Fill an order when you have the goods; a new one comes after a while. Decline the ones you can't meet." },
  stores: { title: "Stores", text: "Everything the town holds. The bar shows how full each store is, and the words say when it fills up or runs out. Press a building's name to go to it, or to start building one. A star keeps a good in the top bar." },
  mood: { title: "Mood", text: "Mood is the town's happiness. High mood speeds up every workplace; low mood slows them and can end in strikes. Each line shows what helps or hurts." },
  research: { title: "Research", text: "Four branches of ideas. Each finished study is a lasting bonus. Some need others first, and a few make you choose. A university lets two run at once." },
  chronicle: { title: "Chronicle", text: "The town's history: fires, festivals, caravans, choices. Nothing to do here, just a record." },
  bridges: { title: "Trade", text: "Build a bridge to a neighbour and goods flow every hour. Neighbours also send requests: deliver them for coins and friendship. Fine goods are sold here too." },
  honours: { title: "Honours", text: "Titles and achievements. Each one pays coins and reputation once, and reputation raises what traders pay." },
  neighbours: { title: "Friends", text: "Other players' towns. Visit them, lend a hand each day, join a guild, ask for goods, hold a fair or trade." },
  inspect: { title: "Buildings", text: "This panel shows what a building makes and needs. Workplaces need workers: use + and − to staff them. Upgrade for more output." },
  world: { title: "The wide world", text: "Every player's town has a spot on this continent. Tap a town to visit or trade; tap a numbered circle to zoom into a crowd." },
};

const read = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
};

export const resetHints = () => localStorage.removeItem(KEY);

/** Shows the hint for `id` once, the first time it is passed. */
export function FirstHint({ id }: { id: string | null }) {
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!id || !HINTS[id] || read().includes(id)) return;
    localStorage.setItem(KEY, JSON.stringify([...read(), id]));
    const t = setTimeout(() => setShown(id), 0);
    return () => clearTimeout(t);
  }, [id]);
  // A hint belongs to its panel: it goes when the panel closes.
  if (!shown || shown !== id) return null;
  const h = HINTS[shown];
  return (
    <div className={`pointer-events-auto absolute left-1/2 top-12 z-30 w-[min(22rem,92vw)] -translate-x-1/2 ${shown === "inspect" ? "sm:top-32" : "sm:left-auto sm:right-3 sm:top-20 sm:translate-x-0"} rounded-xl border border-amber-200/40 bg-slate-950/95 p-3 text-sm text-stone-200 shadow-2xl`}>
      {/* On a desktop it stands clear of the panel it is about, and of the messages at the top. */}
      <div className="font-semibold text-amber-100"><Rich>💡 </Rich>{h.title}</div>
      <p className="mt-1 text-xs text-stone-300">{h.text}</p>
      <button onClick={() => setShown(null)} className="mt-2 w-full rounded-lg btn-main py-1 text-xs font-semibold">Got it</button>
    </div>
  );
}

/** Says what a new button is for when it comes in (game/opening.ts). */
export function Openings({ state, townhall, onNews }: { state: GameState; townhall: number; onNews: (text: string) => void }) {
  const list = FEATURES.filter((f) => opened(state, townhall, f)).join(), town = `${state.seed}:${state.challenge?.startedAt ?? "home"}`;
  const before = useRef<{ town: string; list: string } | null>(null), say = useRef(onNews);
  useEffect(() => { say.current = onNews; });
  useEffect(() => {
    const was = before.current;
    before.current = { town, list };
    if (!was || was.town !== town) return;
    const news = FEATURES.filter((f) => list.split(",").includes(f) && !was.list.split(",").includes(f));
    if (!news.length) return;
    // After the word on the goal that brought it.
    const id = setTimeout(() => say.current(news.map(featureNews).join(" · ")), 2600);
    return () => clearTimeout(id);
  }, [list, town]);
  return null;
}
