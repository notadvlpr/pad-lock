const FFT_SIZE = 4096;
const ANALYSIS_HOP = 2048; // 50% overlap
const NUM_BINS = 2049;     // FFT_SIZE / 2 + 1
const NUM_FRAMES = 128;
const TABLE_SIZE = NUM_FRAMES * NUM_BINS; // 262,272
const DEFAULT_F0 = 261.625565;

const PARAMS = [
  { id: "markerPos",    label: "Marker Pos",   min: 0.0,    max: 1.0,     init: 0.25,   fmt: (v) => `${(v * 100).toFixed(1)}%` },
  { id: "markerWidth",  label: "Marker Width", min: 0.0,    max: 1.0,     init: 0.15,   fmt: (v) => `${(v * 100).toFixed(1)}%` },
  { id: "spectralTilt", label: "Tilt / Damp",  min: 0.0,    max: 1.0,     init: 0.25,   fmt: (v) => `${(v * 100).toFixed(0)}%` },
  { id: "stereoWidth",  label: "Stereo Width", min: 0.0,    max: 1.0,     init: 0.90,   fmt: (v) => `${(v * 100).toFixed(0)}%` },
  { id: "retuneAmount", label: "Retune",       min: 0.0,    max: 1.0,     init: 1.00,   fmt: (v) => `${(v * 100).toFixed(0)}%` },
  { id: "hfProtect",    label: "HF Protect",   min: 1000.0, max: 16000.0, init: 4500.0, fmt: (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v.toFixed(0)}Hz` },
  { id: "subClean",     label: "Sub Clean",    min: 0.0,    max: 1.0,     init: 0.00,   fmt: (v) => `${(v * 100).toFixed(0)}%` },
  { id: "attack",       label: "Attack",       min: 0.005,  max: 5.0,     init: 0.30,   fmt: (v) => `${v.toFixed(2)}s` },
  { id: "decay",        label: "Decay",        min: 0.01,   max: 5.0,     init: 0.90,   fmt: (v) => `${v.toFixed(2)}s` },
  { id: "sustain",      label: "Sustain",      min: 0.0,    max: 1.0,     init: 0.80,   fmt: (v) => `${(v * 100).toFixed(0)}%` },
  { id: "release",      label: "Release",      min: 0.01,   max: 8.0,     init: 1.40,   fmt: (v) => `${v.toFixed(2)}s` },
  { id: "masterGain",   label: "Master Gain",  min: -48.0,  max: 12.0,    init: -6.0,   fmt: (v) => `${v.toFixed(1)} dB` }
];

const QUANT_MODES = [
  { value: 0, label: "Off" },
  { value: 1, label: "Snap" },
  { value: 2, label: "Delete" }
];

const ROOT_KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const SCALE_OPTIONS = [
  { value: 0, label: "Chromatic" },
  { value: 1, label: "Major" },
  { value: 2, label: "Minor" },
  { value: 3, label: "Dorian" },
  { value: 4, label: "Phrygian" },
  { value: 5, label: "Min Pent" },
  { value: 6, label: "Maj Pent" },
  { value: 7, label: "Sus4/5ths" }
];

const KEYBOARD_NOTES = [
  { note: 48, name: "C3", black: false }, { note: 49, name: "C#", black: true },
  { note: 50, name: "D3", black: false }, { note: 51, name: "D#", black: true },
  { note: 52, name: "E3", black: false }, { note: 53, name: "F3", black: false },
  { note: 54, name: "F#", black: true },  { note: 55, name: "G3", black: false },
  { note: 56, name: "G#", black: true },  { note: 57, name: "A3", black: false },
  { note: 58, name: "A#", black: true },  { note: 59, name: "B3", black: false },
  { note: 60, name: "C4", black: false }, { note: 61, name: "C#", black: true },
  { note: 62, name: "D4", black: false }, { note: 63, name: "D#", black: true },
  { note: 64, name: "E4", black: false }, { note: 65, name: "F4", black: false },
  { note: 66, name: "F#", black: true },  { note: 67, name: "G4", black: false },
  { note: 68, name: "G#", black: true },  { note: 69, name: "A4", black: false },
  { note: 70, name: "A#", black: true },  { note: 71, name: "B4", black: false },
  { note: 72, name: "C5", black: false }
];

const STYLES = `
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: #f3f9ff;
    overflow: hidden;
  }

  .padlock-root {
    --bg-root: #f3f9ff;
    --bg-panel: #ffffff;
    --bg-tint: #e8f3ff;
    --border-blue: #63b5ff;
    --border-soft: #cde6ff;
    --accent: #5cb2ff;
    --accent-deep: #3898f8;
    --accent-warm: #0ea5e9;
    --text-main: #2c68a8;
    --text-dim: #73a6d8;

    position: fixed;
    inset: 0;
    box-sizing: border-box;
    user-select: none;
    -webkit-user-select: none;
    padding: 14px 18px 12px;
    width: 100%;
    height: 100%;
    background: var(--bg-root);
    color: var(--text-main);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    display: flex;
    flex-direction: column;
    gap: 10px;
    overflow: hidden;
  }

  .padlock-root *,
  .padlock-root *::before,
  .padlock-root *::after {
    box-sizing: border-box;
  }

  .pl-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
    padding: 2px 2px 4px;
  }

  .pl-brand {
    display: flex;
    align-items: baseline;
  }

  .pl-brand h1 {
    margin: 0;
    font-size: 27px;
    line-height: 1;
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    letter-spacing: -0.01em;
  }

  .pl-logo-pad {
    display: inline-block;
    font-weight: 700;
    letter-spacing: 0.09em;
    transform: scaleX(1.18);
    transform-origin: left center;
    margin-right: 11px;
    background: linear-gradient(
      90deg,
      rgba(92, 178, 255, 0.04) 0%,
      rgba(92, 178, 255, 0.62) 26%,
      #5cb2ff 50%,
      rgba(92, 178, 255, 0.62) 74%,
      rgba(92, 178, 255, 0.04) 100%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .pl-logo-lock {
    font-weight: 400;
    letter-spacing: 0.01em;
    color: #5cb2ff;
  }

  .pl-drop-zone {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 6px 14px;
    background: #ffffff;
    border: 1.5px solid var(--border-blue);
    border-radius: 7px;
    cursor: pointer;
    font-size: 11px;
    color: var(--accent-deep);
    transition: background 0.15s, box-shadow 0.15s;
  }

  .pl-drop-zone:hover,
  .pl-drop-zone.drag-over {
    background: #e6f3ff;
    box-shadow: 0 2px 10px rgba(92, 178, 255, 0.18);
  }

  .pl-drop-zone .pl-file-name {
    color: var(--text-main);
    font-weight: 600;
    max-width: 190px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pl-display-panel {
    position: relative;
    flex: 1 1 0;
    min-height: 76px;
    background: #ffffff;
    border: 1.5px solid var(--border-blue);
    border-radius: 10px;
    overflow: hidden;
    cursor: ew-resize;
  }

  .pl-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }

  .pl-display-hud {
    position: absolute;
    bottom: 5px;
    left: 10px;
    right: 10px;
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    font-weight: 500;
    color: #1e4e82;
    pointer-events: none;
    text-shadow: 0 1px 2px rgba(255, 255, 255, 0.92);
  }

  .pl-quant-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    flex-shrink: 0;
    padding: 6px 12px;
    background: #ffffff;
    border: 1.5px solid var(--border-soft);
    border-radius: 8px;
  }

  .pl-quant-left {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .pl-quant-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--text-dim);
  }

  .pl-quant-led {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #cfe7ff;
    transition: background 0.15s, box-shadow 0.15s;
  }

  .pl-quant-led.active-snap {
    background: #5cb2ff;
    box-shadow: 0 0 6px rgba(92, 178, 255, 0.8);
  }

  .pl-quant-led.active-delete {
    background: #0284c7;
    box-shadow: 0 0 6px rgba(2, 132, 199, 0.7);
  }

  .pl-mode-group {
    display: inline-flex;
    background: #f3f9ff;
    border: 1.5px solid var(--border-blue);
    border-radius: 6px;
    overflow: hidden;
  }

  .pl-mode-btn {
    appearance: none;
    border: none;
    background: transparent;
    color: var(--text-dim);
    font-size: 10px;
    font-weight: 600;
    padding: 3px 10px;
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }

  .pl-mode-btn:not(:last-child) {
    border-right: 1px solid var(--border-soft);
  }

  .pl-mode-btn:hover {
    color: var(--text-main);
    background: rgba(92, 178, 255, 0.1);
  }

  .pl-mode-btn.active {
    background: #5cb2ff;
    color: #ffffff;
  }

  .pl-mode-btn.active[data-mode="2"] {
    background: #2b8be6;
    color: #ffffff;
  }

  .pl-select-group {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 10px;
    font-weight: 500;
    color: var(--text-dim);
  }

  .pl-select {
    background: #f3f9ff;
    color: var(--text-main);
    border: 1.5px solid var(--border-soft);
    border-radius: 6px;
    padding: 2px 9px;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
    outline: none;
  }

  .pl-select:focus {
    border-color: var(--border-blue);
  }

  .pl-f0-badge {
    font-size: 10px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--accent-deep);
    background: #eef7ff;
    border: 1.5px solid var(--border-soft);
    border-radius: 6px;
    padding: 2px 10px;
  }

  /* 2-Column Rounded-Rect Sliders with Corner-Filling Blue Bar */
  .pl-controls-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    flex-shrink: 0;
    column-gap: 18px;
    row-gap: 7px;
    padding: 2px 0;
  }

  .pl-slider-unit {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .pl-slider-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 4px;
    font-size: 10px;
    line-height: 1.1;
  }

  .pl-slider-label {
    font-weight: 600;
    letter-spacing: 0.03em;
    color: var(--text-dim);
  }

  .pl-slider-value {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--accent-deep);
  }

  .pl-pill-track {
    position: relative;
    width: 100%;
    height: 26px;
    padding: 2px;
    background: #f5faff;
    border: 1.5px solid #66b8ff;
    border-radius: 7px;
    cursor: ew-resize;
    touch-action: none;
    transition: border-color 0.12s, box-shadow 0.12s;
  }

  .pl-pill-track:hover {
    border-color: #3898f8;
    box-shadow: 0 0 0 2px rgba(92, 178, 255, 0.14);
  }

  .pl-pill-inner {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 5px;
    overflow: hidden;
  }

  .pl-pill-fill {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 50%;
    background: #66b8ff;
    border-top-left-radius: 5px;
    border-bottom-left-radius: 5px;
    border-top-right-radius: 9.5px;
    border-bottom-right-radius: 9.5px;
    pointer-events: none;
  }

  .pl-pill-thumb {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 19px;
    height: 19px;
    transform: translate(-50%, -50%);
    background: #f5faff;
    border: 1.5px solid #66b8ff;
    border-radius: 50%;
    pointer-events: none;
  }

  .pl-keyboard-bar {
    display: flex;
    height: 26px;
    background: #ffffff;
    border: 1.5px solid var(--border-soft);
    border-radius: 7px;
    padding: 3px 5px;
    gap: 2px;
    flex-shrink: 0;
  }

  .pl-key {
    flex: 1;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 8px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.08s, color 0.08s;
  }

  .pl-key.white {
    background: #eef6ff;
    color: #3a76b5;
  }

  .pl-key.white.active {
    background: #5cb2ff;
    color: #ffffff;
  }

  .pl-key.black {
    background: #cbe4ff;
    color: #275d96;
  }

  .pl-key.black.active {
    background: #2b8be6;
    color: #ffffff;
  }
`;

function injectStyles() {
  if (document.getElementById("padlock-styles")) return;
  const styleEl = document.createElement("style");
  styleEl.id = "padlock-styles";
  styleEl.textContent = STYLES;
  document.head.appendChild(styleEl);
}

function freqToNoteName(freq) {
  if (!Number.isFinite(freq) || freq <= 0) return "C4";
  const midi = Math.round(69 + 12 * Math.log2(freq / 440.0));
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${ROOT_KEYS[pitchClass]}${octave}`;
}

// ============================================================================
// Offline Radix-2 FFT & Prominence-Based Fundamental Analysis
// ============================================================================
class Radix2FFT {
  constructor(size) {
    this.size = size;
    this.bits = Math.log2(size) | 0;
    this.bitRev = new Uint32Array(size);
    this.cosTable = new Float32Array(size >> 1);
    this.sinTable = new Float32Array(size >> 1);

    for (let i = 0; i < size; i++) {
      let rev = 0;
      let tmp = i;
      for (let b = 0; b < this.bits; b++) {
        rev = (rev << 1) | (tmp & 1);
        tmp >>>= 1;
      }
      this.bitRev[i] = rev;
    }

    for (let i = 0; i < (size >> 1); i++) {
      const angle = (-2.0 * Math.PI * i) / size;
      this.cosTable[i] = Math.cos(angle);
      this.sinTable[i] = Math.sin(angle);
    }
  }

  forward(re, im) {
    const n = this.size;
    for (let i = 0; i < n; i++) {
      const r = this.bitRev[i];
      if (i < r) {
        [re[i], re[r]] = [re[r], re[i]];
        [im[i], im[r]] = [im[r], im[i]];
      }
    }

    for (let halfSize = 1; halfSize < n; halfSize <<= 1) {
      const stepSize = halfSize << 1;
      const tableStep = n / stepSize;

      for (let k = 0; k < n; k += stepSize) {
        let tableIdx = 0;
        for (let j = 0; j < halfSize; j++) {
          const evenIdx = k + j;
          const oddIdx = evenIdx + halfSize;
          const wRe = this.cosTable[tableIdx];
          const wIm = this.sinTable[tableIdx];
          tableIdx += tableStep;

          const tRe = wRe * re[oddIdx] - wIm * im[oddIdx];
          const tIm = wRe * im[oddIdx] + wIm * re[oddIdx];

          re[oddIdx] = re[evenIdx] - tRe;
          im[oddIdx] = im[evenIdx] - tIm;
          re[evenIdx] += tRe;
          im[evenIdx] += tIm;
        }
      }
    }
  }
}

function detectFundamentalProminence(rawFrames, frameRms, peakRms, sampleRate) {
  if (peakRms <= 1e-9 || rawFrames.length === 0) {
    return DEFAULT_F0;
  }

  const rmsThreshold = 0.10 * peakRms;
  const meanMag = new Float64Array(NUM_BINS);
  let activeCount = 0;

  for (let f = 0; f < rawFrames.length; f++) {
    if (frameRms[f] > rmsThreshold) {
      const frame = rawFrames[f];
      for (let k = 0; k < NUM_BINS; k++) {
        meanMag[k] += frame[k];
      }
      activeCount++;
    }
  }

  if (activeCount === 0) {
    return DEFAULT_F0;
  }

  let maxMeanMag = 1e-12;
  for (let k = 0; k < NUM_BINS; k++) {
    meanMag[k] /= activeCount;
    if (meanMag[k] > maxMeanMag) {
      maxMeanMag = meanMag[k];
    }
  }

  const invMaxMean = 1.0 / maxMeanMag;
  for (let k = 0; k < NUM_BINS; k++) {
    meanMag[k] *= invMaxMean;
  }

  const binHz = sampleRate / FFT_SIZE;
  const kMin = Math.max(2, Math.ceil(25.0 / binHz));
  const kMax = Math.min(NUM_BINS - 2, Math.floor(1000.0 / binHz));
  if (kMin >= kMax) {
    return DEFAULT_F0;
  }

  const maxHarmonicBin = Math.min(NUM_BINS - 1, kMax * 4);
  const prominence = new Float64Array(NUM_BINS);
  const neighbors = new Float64Array(16);
  const eps = 1e-4;

  for (let k = 1; k <= maxHarmonicBin; k++) {
    let count = 0;
    const lo = Math.max(1, k - 8);
    const hi = Math.min(NUM_BINS - 1, k + 8);
    for (let j = lo; j <= hi; j++) {
      if (Math.abs(j - k) > 1) {
        neighbors[count++] = meanMag[j];
      }
    }

    for (let i = 1; i < count; i++) {
      const key = neighbors[i];
      let j = i - 1;
      while (j >= 0 && neighbors[j] > key) {
        neighbors[j + 1] = neighbors[j];
        j--;
      }
      neighbors[j + 1] = key;
    }

    const medianFloor = count > 0
      ? (count % 2 === 1
          ? neighbors[count >> 1]
          : 0.5 * (neighbors[(count >> 1) - 1] + neighbors[count >> 1]))
      : 0.0;

    prominence[k] = Math.max(0.0, meanMag[k] / (medianFloor + eps) - 1.0);
  }

  let bestBin = kMin;
  let bestScore = -1.0;

  for (let k = kMin; k <= kMax; k++) {
    let score = 0.0;
    for (let h = 1; h <= 4; h++) {
      const hk = Math.round(h * k);
      if (hk < NUM_BINS) {
        score += (1.0 / h) * prominence[hk] * Math.sqrt(meanMag[hk]);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestBin = k;
    }
  }

  const TONAL_THRESHOLD = 0.45;
  if (bestScore < TONAL_THRESHOLD) {
    return DEFAULT_F0;
  }

  const mPrev = meanMag[bestBin - 1];
  const mCurr = meanMag[bestBin];
  const mNext = meanMag[bestBin + 1];
  const denom = mPrev - 2.0 * mCurr + mNext;
  const delta = Math.abs(denom) > 1e-12
    ? Math.max(-0.5, Math.min(0.5, (0.5 * (mPrev - mNext)) / denom))
    : 0.0;

  const refinedBin = bestBin + delta;
  const detectedF0 = refinedBin * binHz;

  return (detectedF0 >= 20.0 && detectedF0 <= 2000.0) ? detectedF0 : DEFAULT_F0;
}

function analyzeAudioBuffer(audioBuffer) {
  const numChannels = audioBuffer.numberOfChannels;
  const length = audioBuffer.length;
  const sampleRate = audioBuffer.sampleRate;
  const mono = new Float32Array(length);

  for (let ch = 0; ch < numChannels; ch++) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      mono[i] += channelData[i] / numChannels;
    }
  }

  const waveBuckets = 256;
  const waveformPeaks = new Float32Array(waveBuckets);
  const samplesPerBucket = Math.max(1, Math.floor(length / waveBuckets));
  for (let b = 0; b < waveBuckets; b++) {
    let peak = 0;
    const start = b * samplesPerBucket;
    const end = Math.min(length, start + samplesPerBucket);
    for (let i = start; i < end; i++) {
      const a = Math.abs(mono[i]);
      if (a > peak) peak = a;
    }
    waveformPeaks[b] = peak;
  }

  const hann = new Float32Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) {
    hann[i] = 0.5 * (1.0 - Math.cos((2.0 * Math.PI * i) / FFT_SIZE));
  }

  const totalSourceFrames = Math.max(1, Math.floor((Math.max(length, FFT_SIZE) - FFT_SIZE) / ANALYSIS_HOP) + 1);
  const rawFrames = new Array(totalSourceFrames);
  const frameRms = new Float32Array(totalSourceFrames);
  const fft = new Radix2FFT(FFT_SIZE);
  const re = new Float32Array(FFT_SIZE);
  const im = new Float32Array(FFT_SIZE);

  let globalMaxMag = 1e-9;
  let peakRms = 0.0;

  for (let f = 0; f < totalSourceFrames; f++) {
    const offset = f * ANALYSIS_HOP;
    re.fill(0);
    im.fill(0);

    let sumSq = 0.0;
    for (let i = 0; i < FFT_SIZE; i++) {
      const idx = offset + i;
      if (idx < length) {
        const s = mono[idx] * hann[i];
        re[i] = s;
        sumSq += s * s;
      }
    }

    const rms = Math.sqrt(sumSq / FFT_SIZE);
    frameRms[f] = rms;
    if (rms > peakRms) peakRms = rms;

    fft.forward(re, im);

    const mags = new Float32Array(NUM_BINS);
    for (let b = 0; b < NUM_BINS; b++) {
      const mag = Math.hypot(re[b], im[b]);
      mags[b] = mag;
      if (mag > globalMaxMag) globalMaxMag = mag;
    }
    rawFrames[f] = mags;
  }

  const detectedF0 = detectFundamentalProminence(rawFrames, frameRms, peakRms, sampleRate);

  const flattenedTable = new Float32Array(TABLE_SIZE);
  const invMax = 1.0 / globalMaxMag;

  for (let dstF = 0; dstF < NUM_FRAMES; dstF++) {
    const srcPos = totalSourceFrames === 1 ? 0 : (dstF / (NUM_FRAMES - 1)) * (totalSourceFrames - 1);
    const f0 = Math.floor(srcPos);
    const f1 = Math.min(totalSourceFrames - 1, f0 + 1);
    const frac = srcPos - f0;
    const invFrac = 1.0 - frac;

    const frame0 = rawFrames[f0];
    const frame1 = rawFrames[f1];
    const rowOffset = dstF * NUM_BINS;

    for (let b = 0; b < NUM_BINS; b++) {
      flattenedTable[rowOffset + b] = (frame0[b] * invFrac + frame1[b] * frac) * invMax;
    }
  }

  return { flattenedTable, waveformPeaks, detectedF0, sampleRate };
}

// ============================================================================
// Spectrogram Rendering Helpers (Ice & Sky Blue Palette)
// ============================================================================
function heatmapColor(t) {
  if (t < 0.3) {
    const k = t / 0.3;
    return [244 - k * 24, 250 - k * 14, 255 - k * 3];
  } else if (t < 0.7) {
    const k = (t - 0.3) / 0.4;
    return [220 - k * 128, 236 - k * 58, 252 + k * 3];
  }
  const k = (t - 0.7) / 0.3;
  return [92 - k * 64, 178 - k * 62, 255 - k * 25];
}

function createSpectrogramBitmap(table) {
  const offscreen = document.createElement("canvas");
  offscreen.width = NUM_FRAMES;
  offscreen.height = 256;
  const octx = offscreen.getContext("2d");
  const imgData = octx.createImageData(NUM_FRAMES, 256);
  const data = imgData.data;

  for (let x = 0; x < NUM_FRAMES; x++) {
    const rowOffset = x * NUM_BINS;
    for (let y = 0; y < 256; y++) {
      const normY = 1.0 - y / 255;
      const bin = Math.min(NUM_BINS - 1, Math.floor(Math.pow(normY, 2.4) * (NUM_BINS - 1)));
      const mag = table[rowOffset + bin];
      const intensity = Math.min(1.0, Math.pow(mag, 0.38) * 1.45);

      const [r, g, b] = heatmapColor(intensity);
      const pIdx = (y * NUM_FRAMES + x) * 4;
      data[pIdx] = r;
      data[pIdx + 1] = g;
      data[pIdx + 2] = b;
      data[pIdx + 3] = 255;
    }
  }

  octx.putImageData(imgData, 0, 0);
  return offscreen;
}

// ============================================================================
// Main View Entrypoint
// ============================================================================
export default function createPatchView(patchConnection) {
  injectStyles();

  const root = document.createElement("div");
  root.className = "padlock-root";
  root.innerHTML = `
    <header class="pl-header">
      <div class="pl-brand">
        <h1>
          <span class="pl-logo-pad">PAD</span>
          <span class="pl-logo-lock">Lock</span>
        </h1>
      </div>
      <div class="pl-drop-zone" title="Drop WAV, MP3, OGG, or FLAC sample, or click to browse">
        <span>Sample:</span>
        <span class="pl-file-name">Drop audio file</span>
        <input type="file" accept="audio/*" hidden />
      </div>
    </header>

    <div class="pl-display-panel">
      <canvas class="pl-canvas"></canvas>
      <div class="pl-display-hud">
        <span class="pl-status-text">Drop an audio file • Drag to scrub Marker • Scroll for Width</span>
        <span class="pl-readout-hud">Pos: 25.0% | Width: 15.0%</span>
      </div>
    </div>

    <div class="pl-controls-grid"></div>

    <div class="pl-quant-bar">
      <div class="pl-quant-left">
        <div class="pl-quant-title">
          <span class="pl-quant-led"></span>
          <span>Scale Lock</span>
        </div>
        <div class="pl-mode-group" role="group" aria-label="Quantize Mode">
          ${QUANT_MODES.map((m) => `<button type="button" class="pl-mode-btn${m.value === 0 ? " active" : ""}" data-mode="${m.value}">${m.label}</button>`).join("")}
        </div>
        <label class="pl-select-group">
          <span>Root</span>
          <select class="pl-select pl-root-select">
            ${ROOT_KEYS.map((k, idx) => `<option value="${idx}">${k}</option>`).join("")}
          </select>
        </label>
        <label class="pl-select-group">
          <span>Scale</span>
          <select class="pl-select pl-scale-select">
            ${SCALE_OPTIONS.map((s) => `<option value="${s.value}"${s.value === 2 ? " selected" : ""}>${s.label}</option>`).join("")}
          </select>
        </label>
      </div>
      <div class="pl-f0-badge">F0: 261.6 Hz (C4)</div>
    </div>

    <div class="pl-keyboard-bar" title="Click keys to audition polyphonic voices"></div>
  `;

  const displayPanel = root.querySelector(".pl-display-panel");
  const canvas = root.querySelector(".pl-canvas");
  const ctx = canvas.getContext("2d");
  const readoutHud = root.querySelector(".pl-readout-hud");
  const statusText = root.querySelector(".pl-status-text");
  const quantLed = root.querySelector(".pl-quant-led");
  const modeButtons = Array.from(root.querySelectorAll(".pl-mode-btn"));
  const rootSelect = root.querySelector(".pl-root-select");
  const scaleSelect = root.querySelector(".pl-scale-select");
  const f0Badge = root.querySelector(".pl-f0-badge");
  const controlsGrid = root.querySelector(".pl-controls-grid");
  const keyboardBar = root.querySelector(".pl-keyboard-bar");
  const dropZone = root.querySelector(".pl-drop-zone");
  const fileInput = dropZone.querySelector("input[type='file']");
  const fileNameEl = dropZone.querySelector(".pl-file-name");

  const state = {
    ...Object.fromEntries(PARAMS.map((p) => [p.id, p.init])),
    quantMode: 0,
    rootKey: 0,
    scaleType: 2
  };

  const sliderElements = {};
  let currentTable = new Float32Array(TABLE_SIZE);
  let currentWaveform = new Float32Array(256);
  let spectrogramBitmap = createSpectrogramBitmap(currentTable);
  let audioCtx = null;
  let currentSampleRate = 44100;
  let currentDetectedF0 = DEFAULT_F0;
  let hasLoadedSample = false;

  function freqToSpectrogramY(freqHz, waveH, specH) {
    const nyquist = Math.max(1000, currentSampleRate * 0.5);
    const binNorm = Math.min(1.0, Math.max(0.0, freqHz / nyquist));
    const normY = Math.pow(binNorm, 1.0 / 2.4);
    return waveH + (1.0 - normY) * specH;
  }

  function renderDisplay() {
    const cssW = displayPanel.clientWidth;
    const cssH = displayPanel.clientHeight;
    if (cssW <= 0 || cssH <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const waveH = Math.floor(h * 0.28);
    const specH = h - waveH;

    ctx.clearRect(0, 0, w, h);

    if (spectrogramBitmap) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(spectrogramBitmap, 0, waveH, w, specH);
    }

    // Waveform strip
    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(0, 0, w, waveH);
    ctx.strokeStyle = "#5cb2ff";
    ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath();
    const midWaveY = waveH * 0.5;
    for (let i = 0; i < currentWaveform.length; i++) {
      const x = (i / (currentWaveform.length - 1)) * w;
      const amp = currentWaveform[i] * (waveH * 0.42);
      ctx.moveTo(x, midWaveY - amp);
      ctx.lineTo(x, midWaveY + amp);
    }
    ctx.stroke();

    // Divider line
    ctx.strokeStyle = "#cde6ff";
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(0, waveH);
    ctx.lineTo(w, waveH);
    ctx.stroke();

    // Guide lines for detected F0 and HF Protect cutoff
    if (hasLoadedSample || state.quantMode !== 0) {
      ctx.save();
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.font = `600 ${Math.round(9 * dpr)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

      if (hasLoadedSample) {
        const f0Y = freqToSpectrogramY(currentDetectedF0, waveH, specH);
        ctx.strokeStyle = "rgba(43, 139, 230, 0.75)";
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        ctx.moveTo(0, f0Y);
        ctx.lineTo(w, f0Y);
        ctx.stroke();

        ctx.fillStyle = "#1d63b0";
        ctx.fillText(`F0 ${currentDetectedF0.toFixed(1)} Hz`, 8 * dpr, Math.max(waveH + 10 * dpr, f0Y - 3 * dpr));
      }

      if (state.quantMode !== 0) {
        const hfY = freqToSpectrogramY(state.hfProtect, waveH, specH);
        ctx.strokeStyle = "rgba(2, 132, 199, 0.65)";
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        ctx.moveTo(0, hfY);
        ctx.lineTo(w, hfY);
        ctx.stroke();

        ctx.fillStyle = "#0369a1";
        ctx.fillText(`HF Protect ${(state.hfProtect / 1000).toFixed(1)} kHz`, 8 * dpr, Math.max(waveH + 10 * dpr, hfY - 3 * dpr));
      }

      ctx.restore();
    }

    // Marker width scan window & cursor
    const centerX = state.markerPos * w;
    const halfWidthPx = state.markerWidth * 0.5 * w;
    const leftX = Math.max(0, centerX - halfWidthPx);
    const rightX = Math.min(w, centerX + halfWidthPx);

    ctx.fillStyle = "rgba(92, 178, 255, 0.20)";
    ctx.fillRect(leftX, 0, Math.max(2 * dpr, rightX - leftX), h);

    ctx.strokeStyle = "rgba(92, 178, 255, 0.65)";
    ctx.lineWidth = 1 * dpr;
    ctx.strokeRect(leftX, 0, Math.max(1, rightX - leftX), h);

    ctx.strokeStyle = "#2b8be6";
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, h);
    ctx.stroke();
  }

  function updateQuantBarVisuals() {
    modeButtons.forEach((btn) => {
      const m = Number(btn.dataset.mode);
      btn.classList.toggle("active", m === state.quantMode);
    });
    rootSelect.value = String(state.rootKey);
    scaleSelect.value = String(state.scaleType);

    quantLed.classList.remove("active-snap", "active-delete");
    if (state.quantMode === 1) quantLed.classList.add("active-snap");
    if (state.quantMode === 2) quantLed.classList.add("active-delete");
  }

  function setDiscreteParameter(id, value, sendToDSP = true) {
    let val = Math.round(Number(value));
    if (id === "quantMode") val = Math.min(2, Math.max(0, val));
    if (id === "rootKey")   val = Math.min(11, Math.max(0, val));
    if (id === "scaleType") val = Math.min(7, Math.max(0, val));

    state[id] = val;
    if (sendToDSP && patchConnection?.sendEventOrValue) {
      patchConnection.sendEventOrValue(id, val);
    }

    updateQuantBarVisuals();
    renderDisplay();
  }

  function updateSliderVisual(id, value) {
    const entry = sliderElements[id];
    if (!entry) return;
    const { param, fill, thumb, valDisplay } = entry;
    const norm = Math.min(1, Math.max(0, (value - param.min) / (param.max - param.min)));

    // Keep circular white thumb fully inside the padded track
    const thumbRadius = 9.5;
    const posExpr = `calc(${thumbRadius}px + ${norm} * (100% - ${thumbRadius * 2}px))`;
    const fillExpr = `calc(${thumbRadius * 2}px + ${norm} * (100% - ${thumbRadius * 2}px))`;

    // Morph right cap from 9.5px semicircle (hugging thumb) to 5px corner radius near 100%
    // so the corners between the circle and outer frame fill cleanly with blue
    const endBlend = Math.max(0, Math.min(1, (norm - 0.88) / 0.12));
    const rightRadius = (9.5 - endBlend * 4.5).toFixed(2);

    thumb.style.left = posExpr;
    fill.style.width = fillExpr;
    fill.style.borderTopRightRadius = `${rightRadius}px`;
    fill.style.borderBottomRightRadius = `${rightRadius}px`;
    valDisplay.textContent = param.fmt(value);
  }

  function setParameter(id, value, sendToDSP = true) {
    const def = PARAMS.find((p) => p.id === id);
    if (!def) return;

    const clamped = Math.min(def.max, Math.max(def.min, value));
    state[id] = clamped;

    if (sendToDSP && patchConnection?.sendEventOrValue) {
      patchConnection.sendEventOrValue(id, clamped);
    }

    updateSliderVisual(id, clamped);
    if (id === "markerPos" || id === "markerWidth") {
      readoutHud.textContent = `Pos: ${(state.markerPos * 100).toFixed(1)}% | Width: ${(state.markerWidth * 100).toFixed(1)}%`;
      renderDisplay();
    } else if (id === "hfProtect") {
      renderDisplay();
    }
  }

  // Scale Quantize Bar Listeners
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setDiscreteParameter("quantMode", Number(btn.dataset.mode), true);
    });
  });

  rootSelect.addEventListener("change", (e) => {
    setDiscreteParameter("rootKey", Number(e.target.value), true);
  });

  scaleSelect.addEventListener("change", (e) => {
    setDiscreteParameter("scaleType", Number(e.target.value), true);
  });

  // Build 2-Column Rounded-Rect Sliders
  PARAMS.forEach((param) => {
    const unit = document.createElement("div");
    unit.className = "pl-slider-unit";

    const meta = document.createElement("div");
    meta.className = "pl-slider-meta";

    const label = document.createElement("span");
    label.className = "pl-slider-label";
    label.textContent = param.label;

    const valDisplay = document.createElement("span");
    valDisplay.className = "pl-slider-value";
    valDisplay.textContent = param.fmt(param.init);

    meta.append(label, valDisplay);

    const track = document.createElement("div");
    track.className = "pl-pill-track";

    const inner = document.createElement("div");
    inner.className = "pl-pill-inner";

    const fill = document.createElement("div");
    fill.className = "pl-pill-fill";

    const thumb = document.createElement("div");
    thumb.className = "pl-pill-thumb";

    inner.append(fill, thumb);
    track.appendChild(inner);
    unit.append(meta, track);
    controlsGrid.appendChild(unit);

    sliderElements[param.id] = { param, fill, thumb, valDisplay };

    const updateFromPointer = (clientX) => {
      const rect = inner.getBoundingClientRect();
      const usableW = Math.max(1, rect.width - 19);
      const norm = Math.min(1, Math.max(0, (clientX - rect.left - 9.5) / usableW));
      setParameter(param.id, param.min + norm * (param.max - param.min), true);
    };

    track.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      track.setPointerCapture(e.pointerId);

      if (e.shiftKey) {
        const startX = e.clientX;
        const startVal = state[param.id];
        const range = param.max - param.min;

        const onFineMove = (ev) => {
          setParameter(param.id, startVal + ((ev.clientX - startX) / 600) * range, true);
        };
        const onFineUp = () => {
          track.removeEventListener("pointermove", onFineMove);
          track.removeEventListener("pointerup", onFineUp);
        };
        track.addEventListener("pointermove", onFineMove);
        track.addEventListener("pointerup", onFineUp);
        return;
      }

      updateFromPointer(e.clientX);

      const onMove = (ev) => updateFromPointer(ev.clientX);
      const onUp = () => {
        track.removeEventListener("pointermove", onMove);
        track.removeEventListener("pointerup", onUp);
      };

      track.addEventListener("pointermove", onMove);
      track.addEventListener("pointerup", onUp);
    });

    track.addEventListener("dblclick", () => setParameter(param.id, param.init, true));
    updateSliderVisual(param.id, param.init);
  });

  // Sync Parameters with Cmajor
  if (patchConnection) {
    PARAMS.forEach((p) => {
      patchConnection.addParameterListener?.(p.id, (val) => setParameter(p.id, val, false));
      patchConnection.requestParameterValue?.(p.id);
    });

    ["quantMode", "rootKey", "scaleType"].forEach((id) => {
      patchConnection.addParameterListener?.(id, (val) => setDiscreteParameter(id, val, false));
      patchConnection.requestParameterValue?.(id);
    });
  }

  // File Drop & Audio Analysis
  async function handleAudioFile(file) {
    if (!file) return;
    fileNameEl.textContent = `Analyzing ${file.name}...`;
    statusText.textContent = "Running 4096-pt Hann FFT & prominence F0 detection...";

    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }

      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

      const { flattenedTable, waveformPeaks, detectedF0, sampleRate } = analyzeAudioBuffer(audioBuffer);
      currentTable = flattenedTable;
      currentWaveform = waveformPeaks;
      currentSampleRate = sampleRate;
      currentDetectedF0 = detectedF0;
      hasLoadedSample = true;

      if (patchConnection?.sendEventOrValue) {
        patchConnection.sendEventOrValue("sampleInfo", {
          sampleRate,
          detectedF0
        });

        for (let f = 0; f < NUM_FRAMES; f++) {
          const start = f * NUM_BINS;
          patchConnection.sendEventOrValue("frameUpload", {
            frameIndex: f,
            bins: Array.from(flattenedTable.subarray(start, start + NUM_BINS))
          });
        }
      }

      const f0Label = `F0: ${detectedF0.toFixed(1)} Hz (${freqToNoteName(detectedF0)})`;
      fileNameEl.textContent = file.name;
      f0Badge.textContent = f0Label;
      statusText.textContent = `Loaded (${audioBuffer.duration.toFixed(2)}s, ${sampleRate} Hz) • ${f0Label}`;
      spectrogramBitmap = createSpectrogramBitmap(currentTable);
      renderDisplay();
    } catch (err) {
      console.error("Failed to analyze audio file:", err);
      fileNameEl.textContent = "Error decoding audio";
      statusText.textContent = err.message || "Unsupported audio format";
    }
  }

  dropZone.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", (e) => handleAudioFile(e.target.files?.[0]));

  ["dragenter", "dragover"].forEach((evt) => {
    window.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    window.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove("drag-over");
    });
  });

  window.addEventListener("drop", (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) handleAudioFile(file);
  });

  // Display Scrubbing & Zoom
  displayPanel.addEventListener("pointerdown", (e) => {
    displayPanel.setPointerCapture(e.pointerId);
    const updateFromMouse = (ev) => {
      const rect = displayPanel.getBoundingClientRect();
      if (rect.width > 0) {
        setParameter("markerPos", (ev.clientX - rect.left) / rect.width, true);
      }
    };
    updateFromMouse(e);

    const onUp = () => {
      displayPanel.removeEventListener("pointermove", updateFromMouse);
      displayPanel.removeEventListener("pointerup", onUp);
    };
    displayPanel.addEventListener("pointermove", updateFromMouse);
    displayPanel.addEventListener("pointerup", onUp);
  });

  displayPanel.addEventListener("wheel", (e) => {
    e.preventDefault();
    setParameter("markerWidth", state.markerWidth - Math.sign(e.deltaY) * 0.03, true);
  }, { passive: false });

  // Mini Audition Keyboard
  function sendMidiMessage(statusByte, data1, data2) {
    if (!patchConnection?.sendMIDIInputEvent) return;
    patchConnection.sendMIDIInputEvent({
      message: (statusByte << 16) | (data1 << 8) | data2
    });
  }

  KEYBOARD_NOTES.forEach(({ note, name, black }) => {
    const key = document.createElement("div");
    key.className = `pl-key ${black ? "black" : "white"}`;
    key.textContent = name;

    const noteOn = () => {
      key.classList.add("active");
      sendMidiMessage(0x90, note, 100);
    };
    const noteOff = () => {
      if (!key.classList.contains("active")) return;
      key.classList.remove("active");
      sendMidiMessage(0x80, note, 0);
    };

    key.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      key.setPointerCapture(e.pointerId);
      noteOn();
    });
    key.addEventListener("pointerup", noteOff);
    key.addEventListener("pointercancel", noteOff);
    keyboardBar.appendChild(key);
  });

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => renderDisplay()).observe(displayPanel);
  }
  window.addEventListener("resize", renderDisplay);
  updateQuantBarVisuals();
  requestAnimationFrame(() => renderDisplay());

  return root;
}