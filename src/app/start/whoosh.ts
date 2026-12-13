// A soft whoosh as an onboarding step moves on, made with Web Audio, so there's no sound file to download.
// Filtered noise sweeps up then down and pans the way the step slides.
let ctx: AudioContext | undefined;
let noise: AudioBuffer | undefined;
let playing = 0;
const DUR = 0.42;

export function whoosh(forward = true) {
  try {
    // iPhones mute Web Audio while the ring switch is on silent; a "playback" session plays through it, like a video.
    // shortcut: playback can pause another app's music during the whoosh; drop these two lines if that matters more.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    ctx ??= new AudioContext();
    void ctx.resume(); // also wakes it after an iPhone interruption or our own suspend below
    if (!noise) {
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * DUR), ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime;
    const band = new BiquadFilterNode(ctx, { type: "bandpass", Q: 1.2 });
    band.frequency.setValueAtTime(350, t);
    band.frequency.exponentialRampToValueAtTime(2600, t + DUR * 0.55);
    band.frequency.exponentialRampToValueAtTime(900, t + DUR);
    const gain = new GainNode(ctx);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(1.5, t + DUR * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + DUR);
    const pan = new StereoPannerNode(ctx, { pan: forward ? -0.6 : 0.6 });
    pan.pan.linearRampToValueAtTime(forward ? 0.6 : -0.6, t + DUR);
    const src = new AudioBufferSourceNode(ctx, { buffer: noise });
    src.connect(band).connect(gain).connect(pan).connect(ctx.destination);
    src.onended = () => {
      if (--playing === 0 && session) void ctx?.suspend(); // quiet again: let other apps' audio come back
    };
    playing++;
    src.start(t);
    src.stop(t + DUR);
  } catch {
    // No audio here (old browser or blocked): the step still moves.
  }
}
