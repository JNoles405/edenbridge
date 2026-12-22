"use client";

// Settings: music and sound (kept by the sound engine), and display choices
// (kept here). Both are stored in this browser only.

import { useRef, useState } from "react";
import { resetHints } from "./hints";
import { askToNotify, notifySupported } from "./notify";
import { DEFAULT_PINS, NAME_MAX, nameProblem, type GameState, type Resource } from "@/game";
import { readSaveFile } from "@/server/cities";
import { decodeSave, encodeSave } from "./transfer";
import { TRACKS, sound, type AudioSettings, type Track } from "@/audio/sound";

export interface Prefs {
  /** Rain, snow and storm overlays on the map. */
  weatherFx: boolean;
  /** Villagers walking and working on the map. */
  villagers: boolean;
  /** Notifications while the game is open in the background (notify.ts). */
  notify: boolean;
  /** Interface text scale: the root font size, so every rem-sized thing grows. */
  textSize: number;
  /** Blue/orange instead of green/red on the map, with a cross on bad spots. */
  colourBlind: boolean;
  /** The notice cards beside the map (advisor, visitors, events…) folded away to one button. */
  cardsHidden: boolean;
  /** The build bar folded away (desktop). */
  buildHidden: boolean;
  /** Goods shown in the desktop top bar, beside the coins. */
  pins: Resource[];
}
const PREFS_KEY = "edenbridge.prefs.v1";
export const DEFAULT_PREFS: Prefs = { weatherFx: true, villagers: true, notify: false, textSize: 1, colourBlind: false, cardsHidden: false, buildHidden: false, pins: DEFAULT_PINS };
export const TEXT_SIZES = [[1, "Normal"], [1.15, "Large"], [1.3, "Larger"]] as const;

export function loadPrefs(): Prefs {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") };
  } catch {
    return DEFAULT_PREFS;
  }
}
export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // Storage blocked: the choice lasts for this visit.
  }
}

function Slider({ label, value, disabled, onChange }: { label: string; value: number; disabled?: boolean; onChange: (v: number) => void }) {
  return (
    <label className={`flex items-center gap-3 text-sm ${disabled ? "opacity-40" : ""}`}>
      <span className="w-24 shrink-0 text-stone-300">{label}</span>
      <input type="range" min={0} max={100} value={Math.round(value * 100)} disabled={disabled} aria-label={label}
        onChange={(e) => onChange(+e.target.value / 100)} className="min-w-0 flex-1 accent-amber-400" />
      <span className="w-9 text-right text-xs tabular-nums text-stone-400">{Math.round(value * 100)}%</span>
    </label>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm hover:bg-white/10">
      <span className="text-stone-200">{label}</span>
      <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-amber-400" : "bg-white/20"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/** A file name for a save: the town's title and the date. */
export const saveFileName = (now: number) => `edenbridge-${new Date(now).toISOString().slice(0, 10)}.json`;

/** Download the town as a save file. */
export function downloadSave(state: GameState, now = Date.now()) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = saveFileName(now);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SettingsPanel({ prefs, onPrefs, onClose, state, onLoad, flash, onRename }: {
  prefs: Prefs; onPrefs: (p: Prefs) => void; onClose: () => void; onRename: (name: string) => void;
  state: GameState; onLoad: (s: GameState) => void; flash: (m: string, good?: boolean) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(state.name ?? "");
  const nameErr = name.trim() ? nameProblem(name) : null;
  const download = () => {
    downloadSave(state);
    flash("💾 Save file downloaded", true);
  };
  const loadText = (text: string, from: string) => {
    const r = readSaveFile(text, Date.now());
    if (!r.ok) return flash(`Could not load that ${from}: ${r.error}`);
    if (!confirm(`Load this city (${r.state.buildings.length} buildings)? Your current city will be replaced.`)) return;
    onLoad(r.state);
    flash(`📂 City loaded from the ${from}`, true);
    onClose();
  };
  const load = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    if (file.current) file.current.value = "";
    loadText(text, "file");
  };
  // Transfer codes (transfer.ts): the town as one line of text, for phones where files are awkward.
  const [code, setCode] = useState<string | null>(null);
  const [paste, setPaste] = useState<string | null>(null);
  const copyCode = async () => {
    const c = await encodeSave(JSON.stringify(state));
    try {
      await navigator.clipboard.writeText(c);
      flash(`📋 Transfer code copied (${c.length.toLocaleString("en")} characters). Paste it on the other device.`, true);
      setCode(null);
    } catch {
      setCode(c); // No clipboard access: show it to copy by hand.
    }
  };
  const loadCode = async () => {
    const r = await decodeSave(paste ?? "");
    if (!r.ok) return flash(r.error);
    loadText(r.json, "code");
  };
  const [audio, setAudio] = useState<AudioSettings>(sound.settings);
  const [note, setNote] = useState<string | null>(null);
  const set = (s: Partial<AudioSettings>) => {
    sound.unlock();
    sound.setSettings(s);
    setAudio(sound.settings);
  };
  const pref = (p: Partial<Prefs>) => onPrefs({ ...prefs, ...p });
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/95 p-4 text-stone-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="font-display text-2xl text-amber-100">Settings</h2>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-100" aria-label="Close">✕</button>
        </div>

        <h3 className="mt-3 text-sm font-semibold text-stone-100">Town name</h3>
        <form className="mt-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!nameErr && name.trim()) onRename(name); }}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Edenbridge"
            className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-1.5 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-300/60" />
          <button disabled={!!nameErr || !name.trim() || name.trim() === state.name} className="rounded-xl bg-amber-400/90 px-3 text-sm font-semibold text-slate-950 hover:bg-amber-300 disabled:bg-white/10 disabled:text-stone-500">Save</button>
        </form>
        {nameErr && <p className="mt-1 text-[11px] text-rose-300">{nameErr}</p>}
        <p className="mt-1 text-[11px] text-stone-500">Shown in the top bar, on the world map and to visitors.</p>
        <h3 className="mt-4 text-sm font-semibold text-stone-100">Sound</h3>
        <div className="mt-2 space-y-2">
          <Slider label="Master" value={audio.volume} onChange={(v) => set({ volume: v })} />
          <Toggle label="🎵 Music" on={audio.music} onChange={(v) => set({ music: v })} />
          <Slider label="Music" value={audio.musicVolume} disabled={!audio.music} onChange={(v) => set({ musicVolume: v })} />
          <label className={`flex items-center gap-3 text-sm ${audio.music ? "" : "opacity-40"}`}>
            <span className="w-24 shrink-0 text-stone-300">Track</span>
            <select value={audio.track} disabled={!audio.music} onChange={(e) => set({ track: e.target.value as Track })}
              className="min-w-0 flex-1 rounded-lg bg-white/10 px-2 py-1 text-stone-100">
              {(Object.keys(TRACKS) as Track[]).map((t) => <option key={t} value={t}>{TRACKS[t].name}</option>)}
            </select>
          </label>
          <Toggle label="🔊 Sounds" on={audio.sound} onChange={(v) => set({ sound: v })} />
          <Slider label="Effects" value={audio.soundVolume} disabled={!audio.sound} onChange={(v) => set({ soundVolume: v })} />
          <Slider label="Ambience" value={audio.ambience} disabled={!audio.sound} onChange={(v) => set({ ambience: v })} />
        </div>

        <h3 className="mt-4 text-sm font-semibold text-stone-100">Display</h3>
        <div className="mt-2 space-y-2">
          <Toggle label="🌧️ Weather on the map" on={prefs.weatherFx} onChange={(v) => pref({ weatherFx: v })} />
          <Toggle label="🧑‍🌾 Villagers on the map" on={prefs.villagers} onChange={(v) => pref({ villagers: v })} />
          <Toggle label="👁️ Colour-blind friendly map colours" on={prefs.colourBlind} onChange={(v) => pref({ colourBlind: v })} />
          <div className="flex items-center justify-between gap-2 text-sm text-stone-200">
            <span>🔠 Text size</span>
            <div className="flex gap-1">
              {TEXT_SIZES.map(([v, l]) => (
                <button key={v} onClick={() => pref({ textSize: v })} aria-pressed={prefs.textSize === v}
                  className={`rounded-lg px-2 py-1 text-xs ${prefs.textSize === v ? "bg-amber-300/30 text-amber-100" : "bg-white/5 text-stone-300 hover:bg-white/10"}`}>{l}</button>
              ))}
            </div>
          </div>
          <p className="text-xs text-stone-500">Shortcuts: Ctrl+Z undo · C copy the selected building · R roads · L buy land · E explore · Esc stop · ? list them</p>
        </div>
        <h3 className="mt-4 text-sm font-semibold text-stone-100">Notifications</h3>
        <div className="mt-2 space-y-2">
          {notifySupported() ? (
            <Toggle label="🔔 Tell me when things happen" on={prefs.notify} onChange={async (v) => {
              if (!v) return pref({ notify: false });
              const ok = await askToNotify();
              pref({ notify: ok });
              if (!ok) setNote("Notifications are blocked for this site. Allow them in the browser's site settings, then try again.");
            }} />
          ) : <p className="text-[11px] text-stone-400">This browser cannot show notifications. On an iPhone, add Edenbridge to the home screen first.</p>}
          {note && <p className="text-[11px] text-amber-200">{note}</p>}
          <p className="text-[11px] text-stone-400">Buildings finished, studies done, an expedition home, bandits, fire, strikes and omens, while Edenbridge is open in the background. They stop once it is closed.</p>
        </div>
        <h3 className="mt-4 text-sm font-semibold text-stone-100">Save file</h3>
        <p className="mt-1 text-[11px] text-stone-400">Keep a copy of your city, or move it to another browser or device.</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button onClick={download} className="rounded-xl bg-white/10 py-2 text-sm hover:bg-white/20">💾 Download</button>
          <button onClick={() => file.current?.click()} className="rounded-xl bg-white/10 py-2 text-sm hover:bg-white/20">📂 Load a file</button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => void load(e.target.files?.[0])} />
          <button onClick={() => void copyCode()} className="rounded-xl bg-white/10 py-2 text-sm hover:bg-white/20">📋 Copy as text</button>
          <button onClick={() => setPaste((p) => (p === null ? "" : null))} className="rounded-xl bg-white/10 py-2 text-sm hover:bg-white/20">📥 Paste a code</button>
        </div>
        <p className="mt-1 text-[11px] text-stone-500">A transfer code is the whole town as text: send it to yourself and paste it on your phone.</p>
        {code !== null && (
          <textarea readOnly value={code} onFocus={(e) => e.currentTarget.select()} aria-label="Transfer code"
            className="mt-2 h-20 w-full resize-none rounded-lg bg-black/40 p-2 font-mono text-[10px] text-stone-200" />
        )}
        {paste !== null && (
          <div className="mt-2 space-y-1.5">
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste the code (it starts EDEN1.)" aria-label="Paste a transfer code"
              className="h-20 w-full resize-none rounded-lg bg-black/40 p-2 font-mono text-[10px] text-stone-200 placeholder:text-stone-500" />
            <button onClick={() => void loadCode()} disabled={!paste.trim()} className="w-full rounded-xl bg-emerald-500/90 py-1.5 text-sm font-semibold text-white hover:bg-emerald-400 disabled:bg-white/10 disabled:text-stone-500">Load this town</button>
          </div>
        )}
        <button onClick={() => { resetHints(); flash("💡 Hints will show again", true); }} className="mt-3 w-full rounded-xl bg-white/5 py-1.5 text-xs text-stone-300 hover:bg-white/10">💡 Show the first-time hints again</button>
        <p className="mt-3 text-[11px] text-stone-500">Settings are kept in this browser.</p>
      </div>
    </div>
  );
}
