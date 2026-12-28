import { synth, type Cue, type Site } from "./synthesis";
import { score, themes, type Theme } from "./score";
import type { Levels } from "./preferences";
export const limits = { effects: 16, music: 12, ambient: 1 };
type Bus = keyof typeof limits;
type Voice = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  priority: number;
  bus: Bus;
};
export class Mixer {
  private master: GainNode;
  private music: GainNode;
  private effects: GainNode;
  private ambient: GainNode;
  private limiter: DynamicsCompressorNode;
  private voices = new Set<Voice>();
  private buffers = new Map<Cue | Site, AudioBuffer>();
  private theme?: Theme;
  private site?: Site;
  private index = 0;
  private next = 0;
  private timer?: number;
  constructor(private ctx: AudioContext) {
    this.master = ctx.createGain();
    this.music = ctx.createGain();
    this.effects = ctx.createGain();
    this.ambient = ctx.createGain();
    this.master.gain.value =
      this.music.gain.value =
      this.effects.gain.value =
        0;
    this.ambient.gain.value = 0.55;
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -12;
    this.limiter.knee.value = 6;
    this.limiter.ratio.value = 12;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.15;
    this.ambient.connect(this.effects);
    this.effects.connect(this.master);
    this.music.connect(this.master);
    this.master.connect(this.limiter);
    this.limiter.connect(ctx.destination);
  }
  levels(v: Levels) {
    for (const bus of ["master", "music", "effects"] as const)
      this[bus].gain.setTargetAtTime(
        bus === "master" && v.mute ? 0 : v[bus] / 100,
        this.ctx.currentTime,
        0.012,
      );
  }
  private release(v: Voice) {
    if (!this.voices.delete(v)) return;
    v.source.onended = null;
    try {
      v.source.stop();
    } catch {
      /* Already ended. */
    }
    v.source.disconnect();
    v.gain.disconnect();
  }
  private clear(bus?: Bus) {
    for (const v of this.voices) if (!bus || v.bus === bus) this.release(v);
  }
  private start(
    key: Cue | Site,
    bus: Bus,
    priority: number,
    level: number,
    pitch: number,
    time: number,
  ) {
    let count = 0,
      low: Voice | undefined;
    for (const v of this.voices)
      if (v.bus === bus) {
        count++;
        if (!low || low.priority > v.priority) low = v;
      }
    if (count >= limits[bus] && low) {
      if (low.priority >= priority) return false;
      this.release(low);
    }
    let buffer = this.buffers.get(key);
    if (!buffer) {
      buffer = synth(this.ctx, key);
      this.buffers.set(key, buffer);
    }
    const source = this.ctx.createBufferSource(),
      gain = this.ctx.createGain();
    const v = { source, gain, priority, bus };
    this.voices.add(v);
    try {
      source.buffer = buffer;
      source.loop = bus === "ambient";
      source.playbackRate.value = 2 ** (pitch / 12);
      gain.gain.value = level;
      source.connect(gain);
      gain.connect(this[bus]);
      source.onended = () => this.release(v);
      source.start(time);
      return true;
    } catch (error) {
      this.release(v);
      throw error;
    }
  }
  play(key: Cue, priority: number, level = 1, pitch = 0) {
    return this.start(
      key,
      "effects",
      priority,
      level,
      pitch,
      this.ctx.currentTime,
    );
  }
  private schedule = () => {
    if (!this.theme) return;
    const now = this.ctx.currentTime;
    if (this.next < now) this.next = now + 0.008;
    while (this.next < now + 0.12) {
      score(this.theme, this.index++, (key, pitch) =>
        this.start(key, "music", 1, 1, pitch, this.next),
      );
      this.next += 15 / themes[this.theme][0];
    }
  };
  set(theme?: Theme, site?: Site) {
    if (this.site !== site) {
      this.clear("ambient");
      this.site = site;
      if (site) this.start(site, "ambient", 1, 1, 0, this.ctx.currentTime);
    }
    if (theme === this.theme) return;
    window.clearInterval(this.timer);
    this.clear("music");
    this.theme = theme;
    if (theme) {
      this.index = 0;
      this.next = this.ctx.currentTime + 0.01;
      this.schedule();
      this.timer = window.setInterval(() => {
        try {
          this.schedule();
        } catch {
          this.stop();
        }
      }, 60);
    }
  }
  stop() {
    this.set();
    this.clear();
  }
  dispose() {
    this.stop();
    this.buffers.clear();
    for (const n of [
      this.effects,
      this.ambient,
      this.music,
      this.master,
      this.limiter,
    ])
      n.disconnect();
  }
}
