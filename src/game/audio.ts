// Procedural Web Audio engine for Bazaar Ride (zero external audio files).
export class BazaarAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineLfo: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private ambienceGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private muted = false;
  private initialized = false;

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.45;
      this.master.connect(this.ctx.destination);

      // Authentic 2-stroke / CNG auto-rickshaw engine purr
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 180;
      this.engineFilter.Q.value = 2.0;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 46;

      this.engineSub = this.ctx.createOscillator();
      this.engineSub.type = 'triangle';
      this.engineSub.frequency.value = 23;

      this.engineLfo = this.ctx.createOscillator();
      this.engineLfo.type = 'sine';
      this.engineLfo.frequency.value = 14;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.04;

      this.engineOsc.connect(this.engineFilter);
      this.engineSub.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineLfo.connect(lfoGain);
      lfoGain.connect(this.engineGain.gain);
      this.engineGain.connect(this.master);

      this.engineOsc.start();
      this.engineSub.start();
      this.engineLfo.start();

      // Subtle warm Mumbai street ambience (filtered pink-ish noise bed)
      const bufSize = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.25;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const ambFilter = this.ctx.createBiquadFilter();
      ambFilter.type = 'bandpass';
      ambFilter.frequency.value = 420;
      ambFilter.Q.value = 0.6;

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.14;

      noise.connect(ambFilter);
      ambFilter.connect(this.ambienceGain);
      this.ambienceGain.connect(this.master);
      noise.start();

      // Gentle steady rain hiss bed (faded in smoothly only during RAIN look!)
      const rainNoise = this.ctx.createBufferSource();
      rainNoise.buffer = buf;
      rainNoise.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1350;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.0;
      rainNoise.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.master);
      rainNoise.start();

      this.initialized = true;
    } catch {
      // Audio unavailable in headless / restricted environments
    }
  }

  setRainLevel(level: number) {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.24, this.ctx.currentTime, 0.25);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  updateEngine(speedRatio: number, throttle: boolean, active: boolean) {
    if (!this.ctx || !this.engineOsc || !this.engineSub || !this.engineFilter || !this.engineGain || !this.engineLfo) {
      return;
    }
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.4, speedRatio));
    const targetFreq = 44 + clamped * 68 + (throttle ? 10 : 0);
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.engineSub.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);
    this.engineLfo.frequency.setTargetAtTime(11 + clamped * 22, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(160 + clamped * 440 + (throttle ? 110 : 0), now, 0.08);
    const vol = active ? 0.11 + clamped * 0.11 + (throttle ? 0.04 : 0) : 0.035;
    this.engineGain.gain.setTargetAtTime(vol, now, 0.1);
    if (this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(active ? 0.16 : 0.11, now, 0.2);
    }
  }

  playHorn() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    // Cheerful iconic twin-beep Mumbai auto horn
    const playTone = (start: number, dur: number, f1: number, f2: number) => {
      if (!this.ctx || !this.master) return;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.24, start + 0.015);
      g.gain.setValueAtTime(0.21, start + dur - 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 820;
      filter.Q.value = 1.4;

      const o1 = this.ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(f1, start);
      const o2 = this.ctx.createOscillator();
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(f2, start);

      o1.connect(filter);
      o2.connect(filter);
      filter.connect(g);
      g.connect(this.master);

      o1.start(start);
      o2.start(start);
      o1.stop(start + dur + 0.02);
      o2.stop(start + dur + 0.02);
    };
    playTone(now, 0.12, 415, 520);
    playTone(now + 0.16, 0.17, 415, 520);
  }

  playPigeonFlutter() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 0.7;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / this.ctx.sampleRate;
      const flutter = Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 15), 2);
      data[i] = (Math.random() * 2 - 1) * flutter * Math.sin((t / dur) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + dur);
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.value = 0.22;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playCowMoo() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(125, now);
    o.frequency.linearRampToValueAtTime(148, now + 0.22);
    o.frequency.linearRampToValueAtTime(102, now + 0.78);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, now);
    filter.Q.value = 3.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.12);
    g.gain.setValueAtTime(0.18, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    o.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.9);
  }

  playBump(strength = 0.6) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(135, now);
    o.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32 * Math.min(1, strength), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.2);
  }

  playFinishChime() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const t = now + i * 0.1;
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.7);
    });
  }

  dispose() {
    try {
      this.engineOsc?.stop();
      this.engineSub?.stop();
      this.engineLfo?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
  }
}
