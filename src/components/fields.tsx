"use client";

// A farm's field, in its info panel: what grows there, how the ground is, what
// follows what, and who keeps the crows off. And the notice about it.

import { useState } from "react";
import {
  CROW_LOSS, FIELDS_TOWNHALL, FIELD_CROPS, CROP_LIST, GUARDS, canAfford, cropAfter, cropOf, crowLoss, crowsOn, fieldsWait, grownAt, planYield, ploughsIn, ripeFields, seasonAt, sheaves, soilWord,
  type Analysis, type Building, type FieldCrop, type FieldGuard, type GameState,
} from "@/game";
import { Mark, Rich } from "./glyph";
import { Cost, fmtTime } from "./ui";

const FIRST: FieldCrop[] = ["wheat", "bean", "clover"];
const pct = (v: number) => `${v >= 1 ? "+" : "−"}${Math.abs(Math.round((v - 1) * 100))}%`;

export function FieldsCard({ state, analysis, now, onCut, onChoose }: { state: GameState; analysis: Analysis; now: number; onCut: () => void; onChoose: (id: number) => void }) {
  const ripe = ripeFields(state, now), farm = fieldsWait(state, analysis.townhallLevel), sum = ripe.reduce((n, b) => n + sheaves(state, analysis, b, now), 0);
  if (!ripe.length && !farm) return null;
  return (
    <div className="pointer-events-auto w-full rounded-xl border border-amber-300/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
      <div className="text-sm font-semibold text-stone-100"><Mark e="🌾" /> {ripe.length ? (ripe.length === 1 ? "A field is ripe" : `${ripe.length} fields are ripe`) : "Choose what your farms sow"}</div>
      <p className="mt-1 text-xs text-stone-300">
        {ripe.length && !sum ? "The farm is idle, so nothing extra comes of it: it needs a road and workers. Cut it to sow the next crop." : ripe.length ? `Bring the harvest in yourself for ${sum} grain on top. Left alone, the farm hands cut it before the hour is out, with nothing extra.`
          : "Wheat after wheat wears the ground out. Turn it with beans and clover, and a farm grows more every year."}
      </p>
      <button onClick={() => (ripe.length ? onCut() : onChoose(farm!.id))} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">{ripe.length ? "Bring it in" : "Open a farm's field"}</button>
    </div>
  );
}

export function FieldView({ state, analysis, building, now, onPlant, onGuard, onCut }: {
  state: GameState; analysis: Analysis; building: Building; now: number;
  onPlant: (plan: FieldCrop[], all: boolean) => void; onGuard: (g: FieldGuard) => void; onCut: () => void;
}) {
  const f = building.field, [draft, setDraft] = useState<FieldCrop[] | null>(null), [all, setAll] = useState(!f);
  if (analysis.townhallLevel < FIELDS_TOWNHALL) return null;
  const farms = state.buildings.filter((b) => b.type === "farm" && b.level >= 1).length, winter = seasonAt(state, now).season === "winter";
  const plan = draft ?? f?.plan ?? FIRST, changed = !f || plan.join() !== f.plan.join(), will = planYield(plan);
  const ripe = !!f && now >= f.ripe, grown = f ? grownAt(state, f, now) : 0, crows = !!f && crowsOn(state, f, now);
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex justify-between gap-2"><span><Rich>🌾 The field</Rich></span>{f && <span className="text-xs text-stone-400">Soil: <b className={f.soil >= 55 ? "text-emerald-300" : "text-amber-300"}>{soilWord(f.soil).toLowerCase()}</b></span>}</div>
      {f && (
        <>
          <div className="mt-1.5 flex justify-between gap-2 text-xs"><span className="text-stone-200">{FIELD_CROPS[cropOf(f)].name}, then {FIELD_CROPS[cropAfter(f)].name.toLowerCase()}</span><span className="tabular-nums text-stone-400">{ripe ? "Ripe" : winter ? "Asleep under the snow" : `Ripe in ${fmtTime((f.ripe - now) / 1000)}`}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-amber-400/90" style={{ width: `${grown * 100}%` }} /></div>
          {crows && crowLoss(f) > 0 && <p className="mt-1.5 text-xs text-amber-300">Crows are at it: −{Math.round(crowLoss(f) * 100)}% until it is cut.</p>}
          {ripe && <button onClick={onCut} className="mt-2 w-full rounded-lg btn-main py-2 text-xs font-semibold">Bring in the harvest · +{sheaves(state, analysis, building, now)} grain</button>}
        </>
      )}
      <div className="mt-2 text-xs text-stone-400">{f ? "Sown in turn, round and round" : "Sow in turn, round and round"}</div>
      <div className="mt-1 grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((i) => plan[i] ? (
          <button key={i} onClick={() => { const n = [...plan]; n[i] = CROP_LIST[(CROP_LIST.indexOf(plan[i]) + 1) % CROP_LIST.length]; setDraft(n); }} aria-label={`Place ${i + 1}: ${FIELD_CROPS[plan[i]].name}. Press to change`}
            className={`rounded-lg px-1 py-1.5 text-center text-xs ${f && !changed && f.at === i ? "chosen" : "bg-black/25 text-stone-200 hover:bg-veil/10"}`}><Mark e={FIELD_CROPS[plan[i]].icon} /> {FIELD_CROPS[plan[i]].name}</button>
        ) : <button key={i} disabled={i !== plan.length} onClick={() => setDraft([...plan, "clover"])} className="rounded-lg border border-dashed border-stone-500/40 px-1 py-1.5 text-center text-xs text-stone-400 disabled:opacity-40">Add</button>)}
      </div>
      <p className="mt-1.5 text-xs text-stone-300">
        In time: <b className={will.grain >= 1 ? "text-emerald-300" : "text-rose-300"}>{pct(will.grain)} grain</b>, {soilWord(will.soil).toLowerCase()} soil.{" "}
        <span className="text-stone-400">{will.soil < 55 ? "Wheat tires the ground, and so does the same crop again. Clover and beans mend it." : "The ground stays good."}</span>
      </p>
      {plan.length > 1 && <button onClick={() => setDraft(plan.slice(0, -1))} className="mt-1 text-xs text-stone-400 underline underline-offset-2">Take the last one out</button>}
      {(changed || (all && farms > 1 && draft)) && (
        <>
          {farms > 1 && <label className="mt-1.5 flex items-center gap-2 text-xs text-stone-300"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> On all {farms} farms</label>}
          <button onClick={() => { onPlant(plan, all && farms > 1); setDraft(null); }} className="mt-1.5 w-full rounded-lg btn-main py-2 text-xs font-semibold">{f ? "Change what is sown" : "Sow it"}</button>
          {f && ploughsIn(state, f, plan, now) && <p className="mt-1 text-xs text-amber-300">The {FIELD_CROPS[cropOf(f)].name.toLowerCase()} standing now would be ploughed in.</p>}
        </>
      )}
      {f && (f.guard ? (
        <p className="mt-2 text-xs text-stone-300"><Mark e={GUARDS[f.guard].icon} /> {GUARDS[f.guard].name}: {GUARDS[f.guard].text.toLowerCase()}.</p>
      ) : <p className="mt-2 text-xs text-stone-300">Crows take {CROW_LOSS * 100}% of a crop as it ripens. Who keeps them off?</p>)}
      {f && f.guard !== "dog" && (
        <div className="mt-1.5 grid gap-1.5">
          {(Object.keys(GUARDS) as FieldGuard[]).filter((g) => g !== f.guard).map((g) => (
            <button key={g} disabled={!canAfford(state.resources, GUARDS[g].cost)} onClick={() => onGuard(g)} title={GUARDS[g].text} className="flex flex-wrap items-center justify-between gap-x-2 rounded-lg btn-plain px-2 py-1.5 text-xs disabled:opacity-40">
              <span><Mark e={GUARDS[g].icon} /> {GUARDS[g].name}</span><Cost cost={GUARDS[g].cost} have={state.resources} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
