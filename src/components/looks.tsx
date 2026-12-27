"use client";

// How a building looks: paint for its roof, a banner, something on the doorstep, for it alone, its street or all of
// its kind; and what stands on a plinth, in a basin or on an ornament's tile. See game/looks.ts.

import { useState } from "react";
import {
  BUILDINGS, FLAGS, FORMS, HUES, HUE_IDS, PARTS, SCENARIOS, STEPS, dressPlan, formCost, formOf, raritiesUp, wears,
  type Analysis, type Building, type Dress, type Flag, type GameState, type Hue, type Part, type Scope, type Step,
} from "../game";
import { spriteKey } from "../render/buildings";
import { Rich } from "./glyph";
import { SpriteThumb } from "./thumb";
import { prizesWon } from "./scenarios";

const css = (h: Hue) => { const [H, S, V] = HUES[h].hsv, l = V * (1 - S / 2); return `hsl(${H} ${Math.round((l && l < 1 ? (V - l) / Math.min(l, 1 - l) : 0) * 100)}% ${Math.round(l * 100)}%)`; };
const TAB: Record<Part, string> = { roof: "Roof", flag: "Banner", step: "Doorstep" };
const ring = (on: boolean) => (on ? "chosen" : "tile hover:bg-veil/10");

function Swatches({ value, onPick }: { value?: Hue; onPick: (h: Hue) => void }) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {HUE_IDS.map((h) => (
        <button key={h} onClick={() => onPick(h)} aria-label={HUES[h].name} title={HUES[h].name} aria-pressed={value === h}
          className={`h-8 rounded-lg ${value === h ? "ring-2 ring-amber-300 ring-offset-2 ring-offset-stone-900" : "ring-1 ring-veil/20"}`} style={{ background: css(h) }} />
      ))}
    </div>
  );
}

export function LooksView({ state, analysis, building, onDress }: { state: GameState; analysis: Analysis; building: Building; onDress: (part: Part, want: Dress, scope: Scope) => void }) {
  const parts = PARTS.filter((p) => wears(building.type, p)), worn = building.dress ?? {};
  const [open, setOpen] = useState(false), [tab, setTab] = useState<Part>(parts[0]), [scope, setScope] = useState<Scope>("one");
  const [pick, setPick] = useState<Dress>({ hue: "blue", ...worn });
  if (!open) return <button onClick={() => setOpen(true)} className="mt-2 w-full rounded-xl btn-plain py-2 text-sm font-medium"><Rich>🎨 Change how it looks</Rich></button>;
  const want: Dress = tab === "flag" ? (pick.flag ? { flag: pick.flag, hue: pick.hue } : {}) : pick[tab] ? { [tab]: pick[tab] } : {};
  const plan = dressPlan(state, analysis, building.id, tab, want, scope), short = state.resources.coins < plan.coins;
  const count = (w: Scope) => dressPlan(state, analysis, building.id, tab, want, w).ids.length;
  const key = spriteKey(building), n = plan.ids.length;
  const none = <button onClick={() => setPick({ ...pick, [tab]: undefined })} className={`rounded-lg px-1 py-2 text-[11px] text-stone-200 ${ring(!pick[tab])}`}>{tab === "roof" ? "As built" : "None"}</button>;
  return (
    <div className="mt-3 rounded-xl tile p-3">
      <div className="flex gap-1">
        {parts.map((p) => <button key={p} onClick={() => setTab(p)} aria-pressed={tab === p} className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${tab === p ? "chosen" : "bg-veil/10 text-stone-200"}`}>{TAB[p]}</button>)}
      </div>
      <div className="mt-2 min-h-[9.25rem]">
        {tab === "roof" && (
          <div className="flex items-center gap-3">
            {key && <SpriteThumb id={key} look={pick.roof ? `hue:${pick.roof}` : undefined} w={92} h={104} className="shrink-0" />}
            <div className="flex-1 space-y-2"><Swatches value={pick.roof} onPick={(roof) => setPick({ ...pick, roof })} />
              <div className="grid">{none}</div></div>
          </div>
        )}
        {tab === "flag" && (
          <>
            <div className="grid grid-cols-4 gap-1.5">{none}
              {(Object.keys(FLAGS) as Flag[]).map((f) => (
                <button key={f} onClick={() => setPick({ ...pick, flag: f })} aria-label={FLAGS[f]} title={FLAGS[f]} aria-pressed={pick.flag === f} className={`grid place-items-center rounded-lg py-1 ${ring(pick.flag === f)}`}>
                  <SpriteThumb id={`flag_${f}`} look={`hue:${pick.hue ?? "red"}`} w={44} h={48} /></button>
              ))}
            </div>
            <div className="mt-2"><Swatches value={pick.hue} onPick={(hue) => setPick({ ...pick, hue, flag: pick.flag ?? "pole" })} /></div>
          </>
        )}
        {tab === "step" && (
          <div className="grid grid-cols-3 gap-1.5">{none}
            {(Object.keys(STEPS) as Step[]).map((f) => (
              <button key={f} onClick={() => setPick({ ...pick, step: f })} aria-label={STEPS[f]} title={STEPS[f]} aria-pressed={pick.step === f} className={`grid place-items-center rounded-lg py-1 ${ring(pick.step === f)}`}>
                <SpriteThumb id={`step_${f}`} w={62} h={52} /></button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 text-[11px]">
        {([["one", "Only this"], ["street", "Its street"], ["kind", `Every ${BUILDINGS[building.type].name.toLowerCase()}`]] as [Scope, string][]).map(([w, name]) => (
          <button key={w} onClick={() => setScope(w)} aria-pressed={scope === w} className={`rounded-lg px-1 py-1.5 leading-tight ${scope === w ? "bg-veil/25 text-white" : "tile text-stone-300"}`}>{name}{w !== "one" && <span className="text-stone-400"> · {count(w)}</span>}</button>
        ))}
      </div>
      <button disabled={!n || short} onClick={() => onDress(tab, want, scope)} className="mt-2 w-full rounded-xl btn-main py-2 text-sm font-semibold">
        <Rich>{!n ? "It looks like that already" : short ? `Needs ${plan.coins} coins` : !want[tab] ? `Put ${n === 1 ? "it" : `all ${n}`} back as built` : `${tab === "roof" ? "Paint" : "Put up"}${n > 1 ? ` ${n} buildings` : ""} · 🪙 ${plan.coins}`}</Rich>
      </button>
    </div>
  );
}

export function FormsView({ state, building, onForm }: { state: GameState; building: Building; onForm: (form: string) => void }) {
  const all = FORMS[building.type]!, now = formOf(building)!.id, coins = formCost(building.type), [won] = useState(prizesWon);
  const has = (id: string) => { const q = all[id].rare; if (q) return !!state.sale?.own.includes(q) && (id === now || !raritiesUp(state).includes(q)); const p = all[id].prize, r = all[id].find, c = all[id].cup, k = all[id].kept; if (c) return !!state.cups?.[c]; if (k) return !!state.keepsakes?.[k]; if (r) return !!state.upriver?.found.includes(r); return !p || won.includes(p) || !!state.prizes?.includes(p); };
  return (
    <div className="mt-3 rounded-xl tile p-3">
      <div className="flex items-baseline justify-between text-xs"><span className="font-semibold text-stone-100">{all[now].name}</span><span className="text-stone-400"><Rich>{coins ? `A new one: 🪙 ${coins}` : "Change it as often as you like"}</Rich></span></div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {Object.entries(all).filter(([id, f]) => (!f.find && !f.cup && !f.kept && !f.rare) || has(id)).map(([id, f]) => {
          const ok = has(id), tip = ok ? f.name : `${f.name}: win a star in ${SCENARIOS[f.prize!].name}`;
          return (
            <button key={id} disabled={!ok || id === now || state.resources.coins < coins} onClick={() => onForm(id)} aria-label={tip} title={tip} aria-pressed={id === now} className={`relative grid place-items-center rounded-lg py-1 ${ring(id === now)}`}>
              <SpriteThumb id={f.key === "season" ? "season_spring" : f.key} w={50} h={50} className={ok ? "" : "opacity-35 grayscale"} />
              {!ok && <span className="absolute right-1 top-1 text-xs"><Rich>🔒</Rich></span>}{f.key === "season" && <span className="absolute right-1 top-0.5 text-xs"><Rich>🍂</Rich></span>}
            </button>
          );
        })}
      </div>
      {Object.keys(all).some((id) => all[id].prize && !has(id)) && <p className="mt-2 text-[11px] leading-snug text-stone-400"><Rich>🔒 Won with a star in </Rich>{Object.entries(all).filter(([id, f]) => f.prize && !has(id)).map(([, f]) => SCENARIOS[f.prize!].name).join(", ")}. Open Scenarios from the menu.</p>}
      {Object.keys(all).some((id) => all[id].cup && !has(id)) && <p className="mt-1 text-[11px] leading-snug text-stone-400"><Rich>🏆 Cups are won in the weekend contest: Menu, Contest.</Rich></p>}
      {Object.keys(all).some((id) => all[id].kept && !has(id)) && <p className="mt-1 text-[11px] leading-snug text-stone-400"><Rich>💐 Keepsakes are left by the feasts of the year: Menu, Calendar.</Rich></p>}
      {Object.keys(all).some((id) => all[id].find && !has(id)) && <p className="mt-1 text-[11px] leading-snug text-stone-400"><Rich>⛵ More come home with the river boat: Menu, River boat.</Rich></p>}
    </div>
  );
}
