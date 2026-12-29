import { clamp, dice } from "../core.ts";

export const LIMIT = 14;
const RATE = 16000;
const random = dice(981);
const air = new AudioBuffer({ length: RATE, sampleRate: RATE });
const samples = air.getChannelData(0);
for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;

// A little pull, the skin closing over the meal and two pockets of air escaping.
const drop = new AudioBuffer({ length: RATE * .24, sampleRate: RATE });
const wet = drop.getChannelData(0);
for (let i = 0; i < wet.length; i++) {
  const t = i / RATE, h = Math.max(0, t - .019), p = 2 * Math.PI * (176 * h + 3.9 * (1 - Math.exp(-h / .011)));
  const skin = Math.min(1, h / .003, (.24 - t) / .02) * Math.exp(-h / .049);
  const pull = t < .019 ? t / .019 : Math.exp(-h / .009);
  wet[i] = skin * (.8 * Math.sin(p) + .26 * Math.sin(2 * p)) + pull * (.16 * Math.sin(6.28 * t * (540 - 7500 * t)) + .064 * samples[i]!);
}
for (const [at, f] of [[.019, 656], [.065, 388], [.113, 568]] as const) {
  const start = Math.round(RATE * at);
  for (let i = start; i < wet.length; i++) {
    const t = (i - start) / RATE;
    wet[i] += .38 * Math.min(1, t / .0015, (wet.length - i) / 160) * Math.exp(-f * t / 9) * Math.sin(6.28 * f * t * (1 + 6 * t));
  }
}

type Part = "pull" | "snap" | "belly";

interface Voice {
  part?: Part;
  source: AudioScheduledSourceNode;
  amp: GainNode;
  at: number;
  peak: number;
  level: number;
  decay: number;
  end: number;
}

export function voices(ctx: BaseAudioContext) {
  const ceiling = ctx.createWaveShaper(), sea = ctx.createBiquadFilter();
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => .69 * Math.tanh((i - 512) / 305));
  sea.frequency.value = 3650;
  sea.Q.value = -3;
  sea.connect(ceiling).connect(ctx.destination);
  const round = ctx.createPeriodicWave(new Float32Array(5), Float32Array.of(0, 1, .31, .12, .04));
  const active: Voice[] = [];
  let most = 0, mostMeals = 0;

  function release(voice: Voice, time: number, fade = .009) {
    const at = Math.max(time, voice.at);
    voice.amp.gain.cancelAndHoldAtTime(at).linearRampToValueAtTime(0, at + fade);
    voice.end = at + fade + .001;
    voice.source.stop(voice.end);
  }

  function place<S extends AudioScheduledSourceNode>(source: S, node: AudioNode, at: number, x: number, level: number, attack: number, decay: number, part?: Part) {
    const peak = at + attack, end = peak + 5 * decay;
    // Each phase of a meal has one seat. Fade its previous occupant in the
    // scheduling lead, so even a wall of fish leaves the newest snap clear.
    if (part) {
      const i = active.findIndex(v => v.part === part);
      if (i >= 0) {
        release(active[i]!, at - .003, .002);
        active.splice(i, 1);
      }
    }
    if (active.length === LIMIT) {
      let least = Infinity, index = 0;
      for (let i = 0; i < active.length; i++) {
        const v = active[i]!, left = v.level * Math.exp(Math.min(0, (v.peak - at) / v.decay));
        if (v.part) continue;
        if (left < least) least = left, index = i;
      }
      if (least > level && part !== "snap") return;
      release(active[index]!, at - .003, .002);
      active.splice(index, 1);
    }
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, at).linearRampToValueAtTime(level, peak)
      .exponentialRampToValueAtTime(level * .00674, end).linearRampToValueAtTime(0, end + .005);
    const pan = ctx.createStereoPanner();
    pan.pan.value = clamp(x, -.96, .96);
    node.connect(amp).connect(pan).connect(sea);
    source.start(at);
    source.stop(end + .006);
    const voice = { source, amp, pan, at, peak, level, decay, part, end: end + .006 };
    active.push(voice);
    most = Math.max(most, active.length);
    if (part) {
      let count = 0;
      for (const v of active) if (v.part) count++;
      mostMeals = Math.max(mostMeals, count);
    }
    return voice;
  }

  function tone(at: number, x: number, hz: number, level: number, attack: number, decay: number, from = hz, glide = .018, range?: number) {
    const osc = new OscillatorNode(ctx, { periodicWave: round, frequency: from });
    if (from !== hz) osc.frequency.setTargetAtTime(hz, at, glide);
    const volume = range === undefined ? undefined : new GainNode(ctx, { gain: range });
    const voice = place(osc, volume ? osc.connect(volume) : osc, at, x, level, attack, decay);
    if (voice) return Object.assign(voice, { volume });
  }

  function noise(at: number, x: number, from: number, to: number, level: number, attack: number, decay: number, part?: Part) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    source.buffer = air;
    source.loop = true;
    source.playbackRate.value = .74 + .55 * random();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(from, at).exponentialRampToValueAtTime(to, at + attack + decay);
    filter.Q.value = 1.1;
    source.connect(filter);
    return place(source, filter, at, x, level, attack, decay, part);
  }

  function hit(at: number, x: number, rate: number, level: number, buffer: AudioBuffer, attack: number, decay: number, part?: Part) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const voice = place(source, source, at, x, level, attack, decay / rate, part);
    if (voice) voice.end = Math.min(voice.end, at + buffer.duration / rate);
  }

  function plop(at: number, x: number, rate: number, level: number) {
    hit(at, x, rate, level, drop, .012, .116);
  }

  function clear(at: number) {
    for (const voice of active) {
      voice.source.stop(at);
      voice.amp.disconnect();
    }
    active.length = 0;
    sea.frequency.cancelScheduledValues(at).setValueAtTime(3650, at);
  }
  return {
    tone, noise, hit, plop, release, clear,
    get mostMeals() { return mostMeals; },
    get most() { return most; },
    fade(at: number) {
      for (const voice of active) release(voice, at, .105);
    },
    trim(at: number) {
      for (let i = active.length - 1; i >= 0; i--) if (active[i]!.end <= at) active.splice(i, 1);
    },
    inside(at: number, dull: boolean) {
      sea.frequency.cancelScheduledValues(at).setTargetAtTime(dull ? 455 : 3650, at, dull ? .048 : .012);
    },
  };
}
