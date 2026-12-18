let ctx: AudioContext | undefined,
  bus: GainNode,
  beat = 0,
  next = 0;
export let muted = false;
export function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  } catch {
    ctx = undefined;
  }
}
export function toggle() {
  muted = !muted;
  if (bus) bus.gain.value = muted ? 0 : 1;
  tone(720);
}
export function tone(
  freq: number,
  len = 0.13,
  volume = 0.045,
  wait = 0,
  end = freq,
  type: OscillatorType = "sine",
) {
  if (!ctx || muted) return;
  const g = ctx.createGain(),
    o = ctx.createOscillator(),
    t = ctx.currentTime + wait;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + len);
}
export function paper(strength = 1) {
  if (!ctx || muted) return;
  const b = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 0.136),
      ctx.sampleRate,
    ),
    a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++)
    a[i] =
      (Math.random() - 0.5) *
      0.15 *
      strength *
      (1 - i / a.length) ** 2 *
      (0.5 + 0.5 * Math.sin(i / 78));
  const n = ctx.createBufferSource(),
    f = ctx.createBiquadFilter();
  n.buffer = b;
  f.type = "bandpass";
  f.frequency.value = 2300;
  n.connect(f).connect(bus);
  n.start();
}
export function song(notes: number[], d = 0.145) {
  notes.forEach((n, i) => tone(n, 0.42, 0.05, i * d));
}
export function music(t: number, soft: boolean) {
  if (!ctx || muted || t < next) return;
  const notes = [
    523, 659, 784, 0, 880, 784, 659, 587, 523, 0, 392, 440, 494, 587, 0, 392,
    440, 523, 659, 784, 880, 0, 988, 880, 784, 659, 587, 0, 523, 0, 0, 392,
  ];
  const n = notes[beat % 32],
    v = soft ? 0.003 : 0.012;
  if (n) tone(n, 0.31, v, 0, n, "triangle");
  if (beat % 4 === 0)
    tone(
      [131, 165, 175, 196, 110, 175, 196, 131][(beat % 32) / 4],
      0.62,
      v * 0.76,
    );
  beat++;
  next = t + 0.267;
}
