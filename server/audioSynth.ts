/**
 * Procedural Studio Audio Synthesizer for RhythmicTunes Express API.
 * Generates genuine, distinct, harmonic 16-bit PCM WAV tracks in memory
 * so every catalog track and uploaded audio preset plays real music with
 * instant HTTP Range seeking and zero broken external audio links.
 */

interface TrackRecipe {
  durationSec: number;
  bpm: number;
  chords: number[][];
  bassline: number[];
  arpPattern: number[];
  padWarmth: number;
  percussion: 'lofi' | 'pulse' | 'soft' | 'jazz';
}

const RECIPES: Record<string, TrackRecipe> = {
  'midnight-echo': {
    durationSec: 28,
    bpm: 82,
    // Dm9 -> Gm9 -> Cmaj9 -> A7sus4
    chords: [
      [293.66, 349.23, 440.0, 523.25, 659.25],
      [196.0, 233.08, 293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0, 493.88, 587.33],
      [220.0, 293.66, 329.63, 392.0, 493.88],
    ],
    bassline: [73.42, 98.0, 65.41, 110.0],
    arpPattern: [0, 2, 3, 4, 2, 1, 3, 2],
    padWarmth: 0.65,
    percussion: 'lofi',
  },
  'velvet-horizon': {
    durationSec: 30,
    bpm: 92,
    // Fm9 -> DbMaj9 -> Bbm9 -> C7b9
    chords: [
      [174.61, 207.65, 261.63, 311.13, 392.0],
      [277.18, 349.23, 415.3, 523.25, 622.25],
      [233.08, 277.18, 349.23, 415.3, 523.25],
      [261.63, 329.63, 392.0, 466.16, 554.37],
    ],
    bassline: [87.31, 69.3, 116.54, 65.41],
    arpPattern: [0, 1, 3, 4, 3, 2, 1, 4],
    padWarmth: 0.72,
    percussion: 'jazz',
  },
  'analog-bloom': {
    durationSec: 26,
    bpm: 108,
    // Am9 -> Fmaj7 -> Cmaj9 -> G6
    chords: [
      [220.0, 261.63, 329.63, 392.0, 493.88],
      [174.61, 220.0, 261.63, 329.63, 392.0],
      [261.63, 329.63, 392.0, 493.88, 587.33],
      [196.0, 246.94, 293.66, 329.63, 440.0],
    ],
    bassline: [110.0, 87.31, 65.41, 98.0],
    arpPattern: [0, 2, 4, 2, 1, 3, 4, 3],
    padWarmth: 0.52,
    percussion: 'pulse',
  },
  'coastal-drift': {
    durationSec: 32,
    bpm: 76,
    // Em9 -> Cmaj7 -> Gmaj9 -> D6
    chords: [
      [164.81, 196.0, 246.94, 293.66, 369.99],
      [261.63, 329.63, 392.0, 493.88, 587.33],
      [196.0, 246.94, 293.66, 369.99, 440.0],
      [293.66, 369.99, 440.0, 493.88, 587.33],
    ],
    bassline: [82.41, 65.41, 98.0, 73.42],
    arpPattern: [0, 1, 2, 4, 3, 2, 1, 0],
    padWarmth: 0.8,
    percussion: 'soft',
  },
  'neon-solstice': {
    durationSec: 28,
    bpm: 116,
    // Cm9 -> AbMaj7 -> EbMaj9 -> Bb6
    chords: [
      [261.63, 311.13, 392.0, 466.16, 587.33],
      [207.65, 261.63, 311.13, 392.0, 466.16],
      [311.13, 392.0, 466.16, 587.33, 698.46],
      [233.08, 293.66, 349.23, 392.0, 523.25],
    ],
    bassline: [65.41, 103.83, 77.78, 116.54],
    arpPattern: [0, 2, 3, 4, 3, 2, 4, 1],
    padWarmth: 0.45,
    percussion: 'pulse',
  },
  'amber-tape': {
    durationSec: 30,
    bpm: 68,
    // Dbmaj9 -> Ebm9 -> Fm7 -> Ebm9
    chords: [
      [277.18, 349.23, 415.3, 523.25, 622.25],
      [311.13, 369.99, 466.16, 554.37, 698.46],
      [174.61, 207.65, 261.63, 311.13, 415.3],
      [311.13, 369.99, 466.16, 554.37, 622.25],
    ],
    bassline: [69.3, 77.78, 87.31, 77.78],
    arpPattern: [0, 3, 2, 4, 1, 2, 3, 0],
    padWarmth: 0.9,
    percussion: 'soft',
  },
  'brass-meridian': {
    durationSec: 26,
    bpm: 104,
    // Gm9 -> C13 -> Fmaj9 -> D7#9
    chords: [
      [196.0, 233.08, 293.66, 349.23, 440.0],
      [261.63, 329.63, 440.0, 466.16, 587.33],
      [174.61, 220.0, 261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0, 523.25, 622.25],
    ],
    bassline: [98.0, 65.41, 87.31, 73.42],
    arpPattern: [0, 2, 4, 3, 1, 3, 2, 4],
    padWarmth: 0.6,
    percussion: 'jazz',
  },
  'paper-satellites': {
    durationSec: 28,
    bpm: 98,
    // Bm9 -> Gmaj7 -> Dmaj9 -> A6
    chords: [
      [246.94, 293.66, 369.99, 440.0, 554.37],
      [196.0, 246.94, 293.66, 369.99, 440.0],
      [293.66, 369.99, 440.0, 554.37, 659.25],
      [220.0, 277.18, 329.63, 369.99, 493.88],
    ],
    bassline: [123.47, 98.0, 73.42, 110.0],
    arpPattern: [0, 1, 3, 2, 4, 3, 1, 2],
    padWarmth: 0.7,
    percussion: 'lofi',
  },
};

const SAMPLE_RATE = 22050;
const audioCache = new Map<string, Buffer>();

export function isValidPresetId(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(RECIPES, id);
}

export function listAudioPresets(): string[] {
  return Object.keys(RECIPES);
}

export function getOrGenerateTrackWav(presetId: string): Buffer {
  const cached = audioCache.get(presetId);
  if (cached) {
    return cached;
  }

  const recipe = RECIPES[presetId] ?? RECIPES['midnight-echo'];
  const totalSamples = Math.floor(recipe.durationSec * SAMPLE_RATE);
  const numChannels = 2;
  const bitsPerSample = 16;
  const byteRate = SAMPLE_RATE * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = totalSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF / WAVE header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const beatDur = 60 / recipe.bpm;
  const barDur = beatDur * 4;
  const halfBeatDur = beatDur / 2;

  // Deterministic lightweight PRNG for gentle vinyl texture & brushed percussion
  let noiseSeed = 1337;
  const nextNoise = () => {
    noiseSeed = (noiseSeed * 16807) % 2147483647;
    return (noiseSeed / 1073741823.5) - 1;
  };

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const barIndex = Math.floor(t / barDur) % recipe.chords.length;
    const barTime = t % barDur;
    const beatIndex = Math.floor(t / beatDur) % 4;
    const beatTime = t % beatDur;
    const stepIndex = Math.floor(t / halfBeatDur) % recipe.arpPattern.length;
    const stepTime = t % halfBeatDur;

    // Overall gentle fade-in (0.8s) and fade-out (1.6s)
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, Math.max(0, (recipe.durationSec - t) / 1.6));
    const masterEnv = fadeIn * fadeOut;

    // 1. Warm Rhodes / Pad chord voice with subtle stereo chorus
    const chord = recipe.chords[barIndex];
    const chordEnv =
      Math.min(1, barTime / 0.14) * Math.exp(-barTime * (0.42 - recipe.padWarmth * 0.18));
    let padL = 0;
    let padR = 0;
    for (let n = 0; n < chord.length; n++) {
      const freq = chord[n];
      const detune = 1 + (n % 2 === 0 ? 0.0022 : -0.0022);
      const tone =
        Math.sin(2 * Math.PI * freq * t) +
        0.22 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-barTime * 1.4);
      const toneDetuned = Math.sin(2 * Math.PI * freq * detune * t);
      padL += tone * 0.65 + toneDetuned * 0.35;
      padR += toneDetuned * 0.65 + tone * 0.35;
    }
    padL = (padL / chord.length) * chordEnv * 0.36;
    padR = (padR / chord.length) * chordEnv * 0.36;

    // 2. Warm sub-bass pulse
    const bassFreq = recipe.bassline[barIndex];
    const bassEnv = Math.min(1, barTime / 0.05) * Math.exp(-barTime * 0.55);
    const bass =
      (Math.sin(2 * Math.PI * bassFreq * t) +
        0.25 * Math.sin(2 * Math.PI * bassFreq * 2 * t)) *
      bassEnv *
      0.28;

    // 3. Melodic plucked arpeggio with stereo ping-pong pan
    const noteIdx = recipe.arpPattern[stepIndex] % chord.length;
    const arpFreq = chord[noteIdx] * 2;
    const arpEnv = Math.min(1, stepTime / 0.012) * Math.exp(-stepTime * 5.8);
    const arpVoice =
      (Math.sin(2 * Math.PI * arpFreq * t) +
        0.18 * Math.sin(2 * Math.PI * arpFreq * 3 * t) * Math.exp(-stepTime * 12)) *
      arpEnv *
      0.16;
    const pan = stepIndex % 2 === 0 ? 0.35 : 0.65;
    const arpL = arpVoice * (1 - pan);
    const arpR = arpVoice * pan;

    // 4. Subtle musical percussion
    let perc = 0;
    if (recipe.percussion !== 'soft') {
      // Soft kick on beats 0 and 2
      if (beatIndex === 0 || (beatIndex === 2 && recipe.percussion === 'pulse')) {
        const kickEnv = Math.exp(-beatTime * 18);
        const kickFreq = 52 + 85 * Math.exp(-beatTime * 32);
        perc += Math.sin(2 * Math.PI * kickFreq * beatTime) * kickEnv * 0.24;
      }
      // Brushed snare/rim on beats 1 and 3
      if ((beatIndex === 1 || beatIndex === 3) && beatTime < 0.09) {
        const snareEnv = Math.exp(-beatTime * 34);
        perc += nextNoise() * snareEnv * (recipe.percussion === 'lofi' ? 0.09 : 0.12);
      }
      // Subtle closed hi-hat on 8th notes
      if (stepTime < 0.03) {
        const hatEnv = Math.exp(-stepTime * 90);
        perc += nextNoise() * hatEnv * 0.035;
      }
    }

    // Soft analog warmth saturation
    const rawL = (padL + bass + arpL + perc) * masterEnv;
    const rawR = (padR + bass + arpR + perc) * masterEnv;
    const outL = Math.tanh(rawL * 1.15);
    const outR = Math.tanh(rawR * 1.15);

    buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(outL * 32767))), offset);
    buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(outR * 32767))), offset + 2);
    offset += 4;
  }

  audioCache.set(presetId, buffer);
  return buffer;
}
