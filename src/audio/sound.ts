// Sound and music, made in the browser with the Web Audio API: no audio files
// to download or license. Everything is synthesised from oscillators and
// filtered noise. The game tells this module what the scene is (season, time of
// day, fires, rain, work going on) about once a second, and asks for one-shot
// sounds when something happens. Browsers only allow audio after the player
// has touched the page, so nothing plays until unlock() is called from a gesture.

import { BARS, BAND_PARTS, notesOf, type BandPart, type Season, type Tune } from "@/game";

export type Sfx = "place" | "complete" | "coin" | "chime" | "error" | "click" | "chop" | "hammer" | "thunder" | "fanfare" | "horn" | "firework" | "gazette" | "bells";

export interface Scene {
  season: Season;
  /** 0 at night .. 1 at noon. */
  sun: number;
  /** Buildings on fire. */
  fires: number;
  /** 0..1: none, drizzle, downpour. */
  rain: number;
  /** Woodcutters at work, construction sites, for the work sounds. */
  woodcutters: number;
  sites: number;
  /** Staffed workshops (sawmill, smithy, weaver...), for the clink of metalwork. */
  workshops?: number;
  /** A festival is on: a crowd murmurs and cheers. */
  festival?: boolean;
  /** Time of day, 0..1 (daylight.ts): dawn is just after 0. */
  phase?: number;
  /** The hour on the town clock, if it goes and may strike. */
  hour?: number;
  /** What the town band last gave, while the green still hums with it: played again softly now and then. */
  band?: { tune: Tune; plan: number[]; parts: BandPart[] };
}
/** A tune being played: how many half beats in it is, and a way to stop it. */
export interface Playing { at: () => number; stop: () => void }

/** Which music plays: the generated seasonal tune, or a recorded track (public/music, credited in the README). */
export type Track = "composed" | "castle";
export const TRACKS: Record<Track, { name: string; url?: string }> = {
  castle: { name: "Medieval Castle Loop", url: "/music/medieval-castle-loop.mp3" },
  composed: { name: "Seasonal tune (changes with the seasons)" },
};
export interface AudioSettings {
  music: boolean; sound: boolean;
  /** Master volume, then each part's own, all 0..1. */
  volume: number; musicVolume: number; soundVolume: number; ambience: number;
  track: Track;
}

const SETTINGS_KEY = "edenbridge.audio.v1";
const DEFAULTS: AudioSettings = { music: true, sound: true, volume: 0.7, musicVolume: 0.7, soundVolume: 0.8, ambience: 0.7, track: "castle" };

/** Pentatonic scales per season, as semitones above the root, and each season's root (MIDI). */
const SCALES: Record<Season, { root: number; steps: number[]; tempo: number; chords: number[][] }> = {
  // Bright major pentatonic, lively.
  spring: { root: 60, steps: [0, 2, 4, 7, 9], tempo: 0.42, chords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]] },
  // Warm, a step higher, unhurried.
  summer: { root: 62, steps: [0, 2, 4, 7, 9], tempo: 0.5, chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]] },
  // Minor pentatonic, wistful.
  autumn: { root: 57, steps: [0, 3, 5, 7, 10], tempo: 0.55, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]] },
  // Sparse and slow.
  winter: { root: 52, steps: [0, 3, 5, 7, 10], tempo: 0.75, chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-2, 2, 5]] },
};

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

class Engine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  musicBus!: GainNode;
  sfxBus!: GainNode;
  ambBus!: GainNode;
  bandBus!: GainNode;
  playing: Playing | null = null;
  /** When the band on the green may next be heard, in audio time. */
  encore = 40;
  echo!: DelayNode;
  noise!: AudioBuffer;
  settings: AudioSettings = DEFAULTS;
  scene: Scene = { season: "spring", sun: 1, fires: 0, rain: 0, woodcutters: 0, sites: 0 };
  /** Continuous layers: their gains are steered toward the scene. */
  loops: Partial<Record<"wind" | "rain" | "fire" | "crickets" | "crowd", { gain: GainNode; stop: () => void }>> = {};
  nextNote = 0;
  bar = 0;
  beat = 0;
  timer: ReturnType<typeof setInterval> | null = null;
  /** The recorded track, once loaded, and what is playing it. */
  recorded: { track: Track; buffer: AudioBuffer | null; source: AudioBufferSourceNode | null; loading: boolean } | null = null;

  constructor() {
    if (typeof window === "undefined") return;
    try {
      this.settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") };
    } catch {
      this.settings = DEFAULTS;
    }
  }

  /** Create the audio graph. Must be called from a user gesture (a tap or key press). */
  unlock() {
    if (typeof window === "undefined") return;
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.ambBus = ctx.createGain();
    this.bandBus = ctx.createGain();
    // A soft echo gives the music and chimes some space.
    this.echo = ctx.createDelay(1);
    this.echo.delayTime.value = 0.36;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2400;
    this.echo.connect(tone).connect(fb).connect(this.echo);
    tone.connect(this.master);
    for (const bus of [this.musicBus, this.sfxBus, this.ambBus, this.bandBus]) bus.connect(this.master);
    // Two seconds of white noise, reused by every noisy sound.
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.applySettings();
    this.loops.wind = this.noiseLoop("bandpass", 420, 0.6, 0.07);
    this.loops.rain = this.noiseLoop("highpass", 1800, 0.4, 0.05);
    this.loops.fire = this.crackleLoop();
    this.loops.crickets = this.cricketLoop();
    // A festival crowd: low murmuring noise, silent until there is a festival.
    this.loops.crowd = this.noiseLoop("bandpass", 650, 1.4, 0.06);
    this.loops.crowd.gain.gain.value = 0;
    this.nextNote = ctx.currentTime + 0.5;
    this.timer = setInterval(() => this.tick(), 120);
  }

  /** Fall silent when the town leaves the page; the next unlock() starts again. */
  hush() {
    if (this.ctx?.state === "running") void this.ctx.suspend();
  }

  get ready() {
    return !!this.ctx && this.ctx.state === "running";
  }

  setSettings(s: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...s };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Storage full or blocked: the setting lasts for this visit.
    }
    this.applySettings();
  }

  private applySettings() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, { music, sound, volume, musicVolume, soundVolume, ambience, track } = this.settings;
    this.master.gain.setTargetAtTime(volume, t, 0.1);
    // A recording is mixed louder than the soft generated tune.
    this.musicBus.gain.setTargetAtTime(music ? (TRACKS[track]?.url ? 0.55 : 0.32) * musicVolume : 0, t, 0.3);
    this.sfxBus.gain.setTargetAtTime(sound ? 0.8 * soundVolume : 0, t, 0.05);
    this.ambBus.gain.setTargetAtTime(sound ? 0.6 * ambience : 0, t, 0.3);
    this.bandBus.gain.setTargetAtTime(sound ? 0.9 * soundVolume : 0, t, 0.05);
    // The band and the background tune are in different keys: one at a time.
    if (this.playing) this.musicBus.gain.setTargetAtTime(0, t, 0.25);
    this.syncTrack();
  }

  /** Start, stop or swap the recorded track to match the settings. */
  private syncTrack() {
    const ctx = this.ctx;
    if (!ctx) return;
    const want = this.settings.music ? TRACKS[this.settings.track]?.url : undefined;
    const r = this.recorded;
    if (r && (!want || r.track !== this.settings.track)) {
      r.source?.stop();
      this.recorded = null;
    }
    if (!want || this.recorded) return;
    const rec: NonNullable<Engine["recorded"]> = { track: this.settings.track, buffer: null, source: null, loading: true };
    this.recorded = rec;
    fetch(want)
      .then((res) => res.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        if (this.recorded !== rec) return; // changed while loading
        rec.buffer = buffer;
        rec.loading = false;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.connect(this.musicBus);
        src.start();
        rec.source = src;
      })
      .catch(() => {
        // Could not load: fall back to the generated tune.
        if (this.recorded === rec) { this.recorded = null; this.settings = { ...this.settings, track: "composed" }; }
      });
  }

  setScene(s: Scene) {
    this.scene = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime, winter = s.season === "winter";
    // Wind is always there, stronger in winter and in storms.
    this.loops.wind?.gain.gain.setTargetAtTime(0.05 + (winter ? 0.08 : 0) + s.rain * 0.12, t, 1.5);
    this.loops.rain?.gain.gain.setTargetAtTime(s.rain * 0.22, t, 1.5);
    this.loops.fire?.gain.gain.setTargetAtTime(Math.min(1, s.fires * 0.5) * 0.5, t, 0.8);
    // Crickets on summer and spring nights.
    const crickets = !winter && s.season !== "autumn" ? Math.max(0, 0.4 - s.sun) * 0.25 * (1 - s.rain) : 0;
    this.loops.crickets?.gain.gain.setTargetAtTime(crickets, t, 2);
    this.loops.crowd?.gain.gain.setTargetAtTime(s.festival ? 0.12 : 0, t, 1.5);
  }

  // ------------------------------------------------------------ building blocks

  private noiseLoop(type: BiquadFilterType, freq: number, q: number, level: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    // A slow wobble so the wind gusts.
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 0.09;
    depth.gain.value = freq * 0.4;
    lfo.connect(depth).connect(f.frequency);
    const gain = ctx.createGain();
    gain.gain.value = level * 0;
    src.connect(f).connect(gain).connect(this.ambBus);
    src.start();
    lfo.start();
    return { gain, stop: () => { src.stop(); lfo.stop(); } };
  }

  private crackleLoop() {
    // Fire: brown-ish rumble plus random pops (scheduled in tick()).
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 500;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(f).connect(gain).connect(this.ambBus);
    src.start();
    return { gain, stop: () => src.stop() };
  }

  private cricketLoop() {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 4400;
    // Chirps: a fast tremolo, gated by a slower pulse.
    const trem = ctx.createOscillator(), tremDepth = ctx.createGain();
    trem.frequency.value = 32;
    tremDepth.gain.value = 0.5;
    const gate = ctx.createGain();
    gate.gain.value = 0.5;
    trem.connect(tremDepth).connect(gate.gain);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 4400;
    bp.Q.value = 8;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    osc.connect(gate).connect(bp).connect(gain).connect(this.ambBus);
    osc.start();
    trem.start();
    return { gain, stop: () => { osc.stop(); trem.stop(); } };
  }

  /** A plucked or bell-like note. */
  private note(freq: number, at: number, dur: number, level: number, bus: AudioNode, type: OscillatorType = "triangle", bright = 2200, echo = 0.35) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(bright, at);
    f.frequency.exponentialRampToValueAtTime(Math.max(200, bright / 4), at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(f).connect(g).connect(bus);
    if (echo > 0) {
      const e = ctx.createGain();
      e.gain.value = echo;
      g.connect(e).connect(this.echo);
    }
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  /** A short burst of filtered noise: chops, knocks, pops, thunder. */
  private burst(at: number, dur: number, level: number, type: BiquadFilterType, freq: number, bus: AudioNode, q = 1) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(at, Math.random() * 1.5);
    src.stop(at + dur + 0.05);
  }

  // ------------------------------------------------------------------- the band

  /** A note that is held: bowed or blown. */
  private hold(freq: number, at: number, dur: number, level: number, bus: AudioNode, type: OscillatorType, bright: number, rise: number, wobble = 0) {
    const ctx = this.ctx!, osc = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    f.type = "lowpass";
    f.frequency.value = bright;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(level, at + rise);
    g.gain.setValueAtTime(level, Math.max(at + rise, at + dur - 0.05));
    g.gain.linearRampToValueAtTime(0.0001, at + dur + 0.04);
    if (wobble) {
      const lfo = ctx.createOscillator(), deep = ctx.createGain();
      lfo.frequency.value = 5.2;
      deep.gain.setValueAtTime(0, at);
      deep.gain.linearRampToValueAtTime(freq * wobble, at + Math.min(dur, 0.35));
      lfo.connect(deep).connect(osc.frequency);
      lfo.start(at);
      lfo.stop(at + dur + 0.1);
    }
    osc.connect(f).connect(g).connect(bus);
    osc.start(at);
    osc.stop(at + dur + 0.1);
  }

  private bandNote(part: BandPart, n: number, at: number, dur: number, loud: number, bus: AudioNode) {
    const f = midi(n);
    switch (part) {
      case "flute": this.hold(f, at, dur, 0.11 * loud, bus, "sine", 6000, 0.035, 0.006); this.hold(f * 2, at, dur, 0.018 * loud, bus, "sine", 6000, 0.03); break;
      case "fiddle": this.hold(f, at, dur, 0.05 * loud, bus, "sawtooth", 1900, 0.05, 0.005); break;
      case "lute": this.note(f, at, 0.6, 0.12 * loud, bus, "triangle", 2600, 0); break;
      case "bass": this.hold(f, at, dur, 0.2 * loud, bus, "triangle", 420, 0.02); break;
      case "bells": this.note(f, at, 1.5, 0.045 * loud, bus, "sine", 9000, 0); this.note(f * 2.76, at, 0.7, 0.014 * loud, bus, "sine", 9000, 0); break;
      case "drum":
        if (n > 1) { this.burst(at, 0.07, 0.16 * loud, "bandpass", 1700, bus, 0.8); break; }
        this.note(92, at, 0.2, 0.4 * loud, bus, "sine", 600, 0);
        this.burst(at, 0.03, 0.12 * loud, "lowpass", 500, bus);
    }
  }

  /**
   * Play a tune once. The plan is asked for afresh before every bar, so it can be
   * changed while it plays. With the sound off it still keeps time, for the page.
   */
  playTune(tune: Tune, planNow: () => number[], parts: BandPart[], level = 1): Playing {
    this.playing?.stop();
    const heard = this.ready, ctx = this.ctx, slot = tune.ms / 1000, clock = () => (heard ? ctx!.currentTime : performance.now() / 1000), start = clock() + 0.12, end = BARS * tune.slots;
    const bus = heard ? ctx!.createGain() : null;
    if (bus) { bus.gain.value = level; bus.connect(this.bandBus); }
    let bar = 0;
    const step = () => {
      if (bus) while (bar < BARS && start + bar * tune.slots * slot < clock() + 0.3) {
        const plan = planNow(), from = start + bar * tune.slots * slot;
        for (const p of parts) if (plan[BAND_PARTS.indexOf(p)] & (1 << bar)) for (const x of notesOf(tune, p, bar)) this.bandNote(p, x.n, from + x.at * slot, x.len * slot * 0.95, x.loud, bus);
        bar++;
      }
      if (clock() > start + end * slot + 1.6) me.stop();
    };
    const id = setInterval(step, 90), me: Playing = {
      at: () => (clock() - start) / slot,
      stop: () => {
        clearInterval(id);
        if (bus) { bus.gain.setTargetAtTime(0, ctx!.currentTime, 0.06); setTimeout(() => bus.disconnect(), 500); }
        if (this.playing === me) { this.playing = null; this.applySettings(); }
      },
    };
    this.playing = me;
    if (heard) this.applySettings();
    step();
    return me;
  }

  // ------------------------------------------------------------------ the music

  /** Schedule music and ambient events a little ahead of time. */
  private tick() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime, s = this.scene;
    const sc = SCALES[s.season];
    const night = s.sun < 0.15;
    const beatLen = sc.tempo * (night ? 1.25 : 1);
    while (this.nextNote < now + 0.4) {
      const at = this.nextNote;
      if (this.settings.music && !TRACKS[this.settings.track]?.url) this.playBeat(at, sc, night);
      this.nextNote += beatLen;
      this.beat++;
      if (this.beat % 8 === 0) this.bar++;
    }
    if (!this.settings.sound) return;
    // The band, still at it on the green by day.
    if (s.band && s.sun > 0.2 && s.rain < 0.3 && !this.playing && now > this.encore) { this.encore = now + 150 + Math.random() * 90; const { tune, plan, parts } = s.band; this.playTune(tune, () => plan, parts, 0.3); }
    // The town clock: every third hour from six in the morning until nine at night, far off.
    const hour = s.hour === undefined ? null : Math.floor(s.hour);
    if (hour !== null && this.struck !== null && hour !== this.struck && hour % 3 === 0 && hour >= 6 && hour <= 21) this.strike((hour + 11) % 12 + 1, now);
    this.struck = hour;
    // Birds by day (not in winter or rain).
    // A dawn chorus: many more birds in the first part of the morning.
    const dawn = s.phase !== undefined && s.phase > 0.01 && s.phase < 0.16;
    if (s.sun > 0.3 && s.season !== "winter" && s.rain < 0.3 && Math.random() < (dawn ? 0.22 : 0.06)) this.bird(now + Math.random() * 0.3);
    // An owl now and then at night.
    if (s.sun < 0.1 && s.rain < 0.3 && Math.random() < 0.004) this.owl(now + Math.random() * 0.3);
    // Metalwork from the workshops by day.
    if (s.sun > 0.15 && (s.workshops ?? 0) > 0 && Math.random() < Math.min(0.06, 0.012 * (s.workshops ?? 0))) this.clink(now + Math.random() * 0.2);
    // Cheers from the festival crowd, and fireworks once the light goes.
    if (s.festival && Math.random() < 0.012) this.cheer(now + Math.random() * 0.2);
    if (s.festival && s.sun < 0.5 && Math.random() < 0.02) this.play("firework", 0.5 + Math.random() * 0.5);
    // Work: axe chops from the woods, hammering at sites. Far off and quiet.
    if (s.sun > 0.15 && s.woodcutters > 0 && Math.random() < Math.min(0.08, 0.015 * s.woodcutters)) this.play("chop", 0.35);
    if (s.sites > 0 && Math.random() < 0.05 * Math.min(2, s.sites)) this.play("hammer", 0.3);
    // Pops in a fire.
    if (s.fires > 0 && Math.random() < 0.5) this.burst(now + Math.random() * 0.1, 0.04, 0.25, "bandpass", 1800 + Math.random() * 2000, this.ambBus, 2);
    // Thunder in a downpour.
    if (s.rain > 0.8 && Math.random() < 0.004) this.play("thunder");
  }

  private playBeat(at: number, sc: (typeof SCALES)[Season], night: boolean) {
    const chord = sc.chords[this.bar % sc.chords.length];
    const b = this.beat % 8;
    // A low chord at the start of each bar.
    if (b === 0) {
      for (const n of chord) this.note(midi(sc.root - 12 + n), at, sc.tempo * 7, 0.05, this.musicBus, "sine", 900, 0.2);
      this.note(midi(sc.root - 24 + chord[0]), at, sc.tempo * 6, 0.07, this.musicBus, "sine", 400, 0);
    }
    // A wandering melody, sparser at night and in winter.
    const density = night ? 0.25 : sc.tempo > 0.6 ? 0.35 : 0.55;
    if (Math.random() < density) {
      const degree = Math.floor(Math.random() * sc.steps.length);
      const octave = Math.random() < 0.3 ? 12 : 0;
      this.note(midi(sc.root + sc.steps[degree] + octave), at, sc.tempo * 2.5, 0.07, this.musicBus, "triangle", 2600, 0.4);
    }
  }

  private struck: number | null = null;
  /** So many strokes of the tower bell. */
  strike(times: number, from?: number) {
    if (!this.ctx || !this.settings.sound) return;
    const at = from ?? this.ctx.currentTime;
    for (let i = 0; i < times; i++) for (const [m, d, l] of [[0.5, 3.2, 0.05], [1, 2.6, 0.045], [1.19, 1.8, 0.022], [2.01, 1.1, 0.014]] as const) this.note(262 * m, at + 0.05 + i * 1.15, d, l, this.ambBus, "sine", 5000, 0.35);
  }

  /** Two soft falling hoots. */
  private owl(at: number) {
    for (const [dt, f] of [[0, 420], [0.45, 380]] as const) {
      this.note(f, at + dt, 0.35, 0.03, this.ambBus, "sine", 900, 0.15);
    }
  }

  /** A hammer on an anvil, far off: a ringing high note on a short knock. */
  private clink(at: number) {
    const f = 1900 + Math.random() * 500;
    this.note(f, at, 0.25, 0.018, this.ambBus, "triangle", 5000, 0.1);
    this.note(f * 2.7, at, 0.12, 0.008, this.ambBus, "sine", 8000, 0);
    this.burst(at, 0.02, 0.06, "bandpass", 3000, this.ambBus, 3);
  }

  /** A short rising cheer from the crowd. */
  private cheer(at: number) {
    for (let i = 0; i < 3; i++) this.burst(at + i * 0.12, 0.35, 0.05, "bandpass", 900 + i * 250 + Math.random() * 200, this.ambBus, 1.5);
  }

  private bird(at: number) {
    const ctx = this.ctx!;
    const base = 2600 + Math.random() * 1800, n = 1 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const t0 = at + i * (0.09 + Math.random() * 0.05);
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, t0);
      osc.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), t0 + 0.05);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, t0 + 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.025, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
      osc.connect(g).connect(this.ambBus);
      osc.start(t0);
      osc.stop(t0 + 0.1);
    }
  }

  // ----------------------------------------------------------------- one-shots

  play(sfx: Sfx, level = 1) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.settings.sound) return;
    const t = ctx.currentTime + 0.01, bus = this.sfxBus;
    switch (sfx) {
      case "click":
        this.note(1200, t, 0.05, 0.05 * level, bus, "sine", 3000, 0);
        break;
      case "place":
        // A wooden thunk.
        this.burst(t, 0.12, 0.5 * level, "lowpass", 380, bus);
        this.note(140, t, 0.15, 0.2 * level, bus, "sine", 600, 0);
        break;
      case "complete":
        // A small bell: two bright partials.
        for (const [m, d] of [[1, 1.6], [2.76, 0.9], [5.4, 0.5]] as const) this.note(880 * m, t, d, 0.06 * level / m, bus, "sine", 6000, 0.4);
        break;
      case "chime":
        [0, 4, 7, 12].forEach((n, i) => this.note(midi(72 + n), t + i * 0.07, 0.6, 0.06 * level, bus, "triangle", 4000, 0.4));
        break;
      case "fanfare":
        [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => this.note(midi(67 + n), t + i * 0.11, i === 6 ? 1.2 : 0.3, 0.08 * level, bus, "sawtooth", 2400, 0.3));
        break;
      case "coin":
        this.note(1975, t, 0.09, 0.06 * level, bus, "square", 5000, 0);
        this.note(2637, t + 0.07, 0.35, 0.06 * level, bus, "square", 5000, 0.2);
        break;
      case "error":
        this.note(220, t, 0.18, 0.08 * level, bus, "square", 900, 0);
        this.note(185, t + 0.1, 0.22, 0.08 * level, bus, "square", 900, 0);
        break;
      case "chop":
        this.burst(t, 0.07, 0.35 * level, "bandpass", 900 + Math.random() * 300, this.ambBus, 3);
        break;
      case "hammer":
        this.burst(t, 0.05, 0.3 * level, "bandpass", 2200 + Math.random() * 600, this.ambBus, 6);
        break;
      case "thunder":
        this.burst(t, 2.8, 0.8 * level, "lowpass", 160, this.ambBus);
        this.burst(t + 0.15, 1.6, 0.5 * level, "lowpass", 320, this.ambBus);
        break;
      case "horn": {
        // A bandit camp's horn from the hills: two long, low blasts sliding up a fifth.
        for (const [at, dur] of [[0, 0.9], [1.05, 1.5]] as const) {
          const osc = ctx.createOscillator();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(98, t + at);
          osc.frequency.exponentialRampToValueAtTime(147, t + at + 0.25);
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 700;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t + at);
          g.gain.exponentialRampToValueAtTime(0.09 * level, t + at + 0.12);
          g.gain.setValueAtTime(0.09 * level, t + at + dur - 0.3);
          g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
          osc.connect(lp).connect(g).connect(bus);
          osc.start(t + at);
          osc.stop(t + at + dur + 0.05);
        }
        break;
      }
      case "firework": {
        // A whistle going up, a bang, then crackle.
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(900, t);
        osc.frequency.exponentialRampToValueAtTime(2400, t + 0.7);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.02 * level, t + 0.1);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        osc.connect(g).connect(this.ambBus);
        osc.start(t);
        osc.stop(t + 0.75);
        this.burst(t + 0.75, 0.6, 0.35 * level, "lowpass", 500, this.ambBus);
        for (let i = 0; i < 8; i++) this.burst(t + 0.85 + Math.random() * 0.6, 0.03, 0.08 * level, "highpass", 3000, this.ambBus, 2);
        break;
      }
      case "bells":
        // Sleigh bells: quick jingles of high, slightly detuned notes.
        for (let i = 0; i < 9; i++) {
          const at = t + i * 0.07 + (i > 4 ? 0.15 : 0);
          this.note(2637 + (i % 3) * 180, at, 0.18, 0.025 * level, bus, "sine", 9000, 0.2);
          this.note(3520 + (i % 2) * 230, at + 0.01, 0.12, 0.015 * level, bus, "triangle", 9000, 0);
        }
        break;
      case "gazette":
        // Pages turning, then the crier's little bell.
        for (let i = 0; i < 3; i++) this.burst(t + i * 0.13, 0.12, 0.12 * level, "bandpass", 2500 + i * 400, bus, 0.8);
        this.note(1568, t + 0.45, 0.5, 0.05 * level, bus, "sine", 6000, 0.3);
        this.note(2093, t + 0.6, 0.7, 0.04 * level, bus, "sine", 6000, 0.3);
        break;
    }
  }
}

/** The one sound engine for the page. */
export const sound = new Engine();
