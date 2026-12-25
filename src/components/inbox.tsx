"use client";

// The notices: the three that matter most stand open, and the rest wait as one
// line each (game/inbox.ts decides the order).

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { INBOX_OPEN, INBOX_OPEN_LOW, type InboxId, type InboxItem } from "@/game";
import { Mark } from "./glyph";
import { Unfolded } from "./ui";

const LOW = "(max-width: 639px), (max-height: 899px)";
const watch = (f: () => void) => { const m = window.matchMedia(LOW); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
const useLow = () => useSyncExternalStore(watch, () => window.matchMedia(LOW).matches, () => false);

export type InboxCards = Record<InboxId, ReactNode>;

export function Inbox({ items, cards, foot }: { items: InboxItem[]; cards: InboxCards; foot?: ReactNode }) {
  const [open, setOpen] = useState<InboxId | null>(null);
  const n = useLow() ? INBOX_OPEN_LOW : INBOX_OPEN, top = items.slice(0, n), rest = items.slice(n);
  return (
    <>
      {top.map((i) => <div key={i.id} className="empty:hidden">{cards[i.id]}</div>)}
      {rest.length > 0 && (
        <aside aria-label="More notices" className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card p-1 shadow-xl backdrop-blur-md sm:w-72">
          {rest.map((i) => {
            const on = open === i.id;
            return (
              <div key={i.id}>
                <button onClick={() => setOpen(on ? null : i.id)} aria-expanded={on}
                  className={`flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-xs hover:bg-veil/10 ${on ? "bg-veil/10 text-white" : "text-stone-200"}`}>
                  <span aria-hidden className="grid w-5 place-items-center"><Mark e={i.icon} size={18} /></span>
                  <span className="min-w-0 flex-1 truncate">{i.title}</span>
                  {i.ask && <span className="size-2 shrink-0 rounded-full bg-amber-400" title="Waiting for you" />}
                  <span aria-hidden className="text-stone-500">{on ? "▾" : "▸"}</span>
                </button>
                {on && <Unfolded.Provider value><div className="py-1">{cards[i.id]}</div></Unfolded.Provider>}
              </div>
            );
          })}
        </aside>
      )}
      {foot}
    </>
  );
}
