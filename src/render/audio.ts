import { sound as k } from "../config/balance";

// A user gesture creates the audio graph. Footsteps are optional on browsers without Ogg support.
export function cityAudio() {
  let ctx: AudioContext | undefined,
    enabled = false,
    master: GainNode,
    street: GainNode,
    rain: GainNode,
    wind: GainNode,
    engine: GainNode;
  let next = 0,
    stepAt = 0,
    foot: AudioBuffer | undefined;
  function start(a: AudioContext) {
    void fetch(import.meta.env.BASE_URL + "footstep00.ogg")
      .then((r) => r.arrayBuffer())
      .then((b) => a.decodeAudioData(b))
      .then((b) => {
        foot = b;
      })
      .catch(() => {});
    master = a.createGain();
    master.gain.value = 0;
    master.connect(a.destination);
    const buffer = a.createBuffer(
      1,
      a.sampleRate * k.loopSeconds,
      a.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    function band(frequency: number, q: number) {
      const noise = a.createBufferSource(),
        filter = a.createBiquadFilter(),
        gain = a.createGain();
      noise.buffer = buffer;
      noise.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = frequency;
      filter.Q.value = q;
      gain.gain.value = 0;
      noise.connect(filter).connect(gain).connect(master);
      noise.start();
      return gain;
    }
    wind = band(430, 0.8);
    rain = band(3100, 0.55);
    street = band(190, 1.4);
    const motor = a.createOscillator(),
      mod = a.createOscillator(),
      depth = a.createGain();
    motor.frequency.value = 65;
    mod.frequency.value = 0.23;
    depth.gain.value = 6;
    mod.connect(depth).connect(motor.frequency);
    mod.start();
    engine = a.createGain();
    engine.gain.value = 0;
    motor.connect(engine).connect(master);
    motor.start();
  }
  function horn(a: AudioContext) {
    for (const hz of [349, 440]) {
      const o = a.createOscillator(),
        gain = a.createGain(),
        t = a.currentTime;
      o.type = "triangle";
      o.frequency.value = hz;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.018, t + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.37);
      o.connect(gain).connect(street);
      o.start();
      o.stop(t + 0.4);
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else if (enabled) void ctx.resume();
  });
  return {
    get enabled() {
      return enabled;
    },
    async toggle() {
      if (!ctx) {
        ctx = new AudioContext();
        start(ctx);
      }
      enabled = !enabled;
      if (enabled) await ctx.resume();
      master.gain.setTargetAtTime(
        enabled ? k.volume : 0,
        ctx.currentTime,
        0.04,
      );
      if (!enabled) await ctx.suspend();
      return enabled;
    },
    frame(distance: number, wet: boolean, busy: number, paused: boolean) {
      if (!enabled || !ctx || ctx.state !== "running") return;
      const a = ctx,
        t = a.currentTime,
        near = Math.min(1, k.near / Math.max(1, distance)),
        cars = Math.min(1, busy / k.busy);
      const set = (g: GainNode, n: number) =>
        g.gain.setTargetAtTime(paused ? 0 : n, t, 0.18);
      set(wind, 0.024 * (1 - near) + 0.009);
      set(rain, wet ? 0.12 : 0);
      set(street, near * cars * 0.4);
      set(engine, near * cars * 0.018);
      if (!paused && near > 0.72 && busy && foot && t > stepAt) {
        const sample = a.createBufferSource(),
          gain = a.createGain();
        sample.buffer = foot;
        sample.playbackRate.value = 0.85 + Math.random() * 0.28;
        gain.gain.value = 0.24;
        sample.connect(gain).connect(street);
        sample.start();
        stepAt = t + 0.43 + Math.random() * 0.13;
      }
      if (!paused && near > 0.45 && busy && t > next) {
        horn(a);
        next = t + k.interval * (1 + Math.random());
      }
    },
  };
}
