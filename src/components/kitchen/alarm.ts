"use client";

/** Loud, repeating two-tone alarm made with Web Audio (no sound file needed). */
export class Alarm {
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  /** Must be called from a tap/click, browsers block audio otherwise. */
  unlock() {
    this.ctx ??= new AudioContext();
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  get ready() {
    return this.ctx?.state === "running";
  }

  private beep(freq: number, start: number, duration: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.6, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private ring = () => {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.beep(880, t, 0.18);
    this.beep(1320, t + 0.22, 0.18);
    this.beep(880, t + 0.44, 0.18);
    this.beep(1320, t + 0.66, 0.25);
  };

  start() {
    if (this.timer) return;
    this.ring();
    this.timer = setInterval(this.ring, 2000);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  test() {
    this.ring();
  }
}
