// ─────────────────────────────────────────────────────────────────────────────
//  NURA on-device skin analysis
//
//  Everything in this file runs in the browser, on frames captured locally.
//  No pixel ever leaves the device — there is no upload, no fetch, no database,
//  and no model is downloaded.
//
//  The pipeline is built to survive the thing that wrecks naive skin scoring:
//  the room you are standing in. Absolute pixel brightness says far more about
//  your lamp than your skin, so we
//
//    1. locate the face by skin-chroma segmentation (the platform FaceDetector
//       API is unavailable in every mainstream browser, so it cannot be relied
//       on — we use it only if it happens to exist),
//    2. resample that face to a FIXED pixel size, so texture readings do not
//       change when you sit closer or use a sharper camera,
//    3. flat-field the illumination (divide out a heavily blurred copy) to
//       remove window/lamp gradients across the face,
//    4. score every metric RELATIVELY — cheek redness against forehead
//       redness, T-zone shine against cheek shine, detail energy against local
//       mean — so a change in exposure cancels instead of scoring as skin.
// ─────────────────────────────────────────────────────────────────────────────

export type MetricKey =
  | "hydration"
  | "evenness"
  | "clarity"
  | "texture"
  | "radiance"
  | "calmness";

export interface Metric {
  key: MetricKey;
  label: string;
  /** 0–100, higher is healthier */
  score: number;
  blurb: string;
}

export type ToneDepth = "Fair" | "Light" | "Medium" | "Tan" | "Deep";
export type Undertone = "warm" | "cool" | "neutral";

/** How much to trust this reading — surfaced so the UI never over-claims. */
export type Confidence = "high" | "medium" | "low";

export interface AnalysisResult {
  overall: number;
  metrics: Metric[];
  /** metric keys sorted worst-first */
  weakpoints: MetricKey[];
  skinTone: string;
  depth: ToneDepth;
  undertone: Undertone;
  detectedFace: boolean;
  confidence: Confidence;
  /** how many frames were combined (higher = steadier reading) */
  framesUsed: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

// Face is resampled to this fixed size before analysis, which makes every
// texture/pore measurement independent of camera resolution and how far away
// the user is sitting.
const FW = 256;
const FH = 340;
// Detection runs on a smaller copy — segmentation does not need full detail.
const DETECT_W = 320;

// ── Colour conversion ────────────────────────────────────────────────────────
// sRGB → CIELAB. We work in Lab because L* separates lightness from colour, and
// a*/b* (chroma) are far more stable under lighting changes than raw RGB.
function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

const labF = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  // D65
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const fx = labF(X);
  const fy = labF(Y);
  const fz = labF(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

// ── Fast separable box blur via prefix sums (O(n), used for flat-fielding) ────
function boxBlur(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius < 1) return src.slice();
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  // horizontal
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let x = 0; x <= radius && x < w; x++) acc += src[row + x];
    let count = Math.min(radius, w - 1) + 1;
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / count;
      const add = x + radius + 1;
      const rem = x - radius;
      if (add < w) {
        acc += src[row + add];
        count++;
      }
      if (rem >= 0) {
        acc -= src[row + rem];
        count--;
      }
    }
  }
  // vertical
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = 0; y <= radius && y < h; y++) acc += tmp[y * w + x];
    let count = Math.min(radius, h - 1) + 1;
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / count;
      const add = y + radius + 1;
      const rem = y - radius;
      if (add < h) {
        acc += tmp[add * w + x];
        count++;
      }
      if (rem >= 0) {
        acc -= tmp[rem * w + x];
        count--;
      }
    }
  }
  return out;
}

// ── Face location ────────────────────────────────────────────────────────────
// Skin-chroma segmentation in YCbCr. Melanin mostly shifts Y (lightness), while
// Cb/Cr stay in a comparatively tight band across skin tones, so this works far
// more evenly across users than a luminance threshold would.
function isSkin(r: number, g: number, b: number): boolean {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  if (y < 35 || y > 250) return false; // crushed shadow / blown highlight
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return cb >= 76 && cb <= 132 && cr >= 132 && cr <= 180 && r > g && g >= b - 12;
}

/**
 * Illuminant estimate (shades-of-grey, Minkowski p=6) over the WHOLE frame —
 * background included, so a face filling the shot cannot talk us into
 * believing skin is grey. Returns per-channel gains that neutralise the cast
 * of the room's light. Without this a warm bulb turns every surface
 * "skin-coloured" and segmentation collapses.
 */
function estimateGains(data: Uint8ClampedArray): [number, number, number] {
  const P = 6;
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 16) {
    sr += Math.pow(data[i] / 255, P);
    sg += Math.pow(data[i + 1] / 255, P);
    sb += Math.pow(data[i + 2] / 255, P);
    n++;
  }
  if (!n) return [1, 1, 1];
  const mr = Math.pow(sr / n, 1 / P) || 1e-3;
  const mg = Math.pow(sg / n, 1 / P) || 1e-3;
  const mb = Math.pow(sb / n, 1 / P) || 1e-3;
  const grey = (mr + mg + mb) / 3;
  return [grey / mr, grey / mg, grey / mb];
}

/** Apply gains at a given strength (1 = full correction). */
function corrected(
  v: number,
  gain: number,
  strength: number
): number {
  return Math.max(0, Math.min(255, v * (1 + (gain - 1) * strength)));
}

function whiteBalanced(
  data: Uint8ClampedArray,
  gains: [number, number, number],
  strength: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    out[i] = corrected(data[i], gains[0], strength);
    out[i + 1] = corrected(data[i + 1], gains[1], strength);
    out[i + 2] = corrected(data[i + 2], gains[2], strength);
    out[i + 3] = 255;
  }
  return out;
}

function locateFaceByChroma(
  data: Uint8ClampedArray,
  w: number,
  h: number
): { box: Box; detected: boolean } {
  const xs: number[] = [];
  const ys: number[] = [];
  let skin = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4;
      if (isSkin(data[i], data[i + 1], data[i + 2])) {
        xs.push(x);
        ys.push(y);
        skin++;
      }
    }
  }
  const sampled = (w / 2) * (h / 2);
  const frac = skin / sampled;
  // Too little skin (no face) or almost the whole frame (a wall, a hand, a
  // close-up of nothing) — neither is a usable face.
  if (frac < 0.02 || frac > 0.92 || xs.length < 50) {
    return { box: centeredFallback(w, h), detected: false };
  }

  xs.sort((a, b) => a - b);
  ys.sort((a, b) => a - b);
  const q = (arr: number[], p: number) => arr[Math.floor((arr.length - 1) * p)];
  // Measure the ACTUAL skin extent. Trim only enough to shrug off stray
  // skin-coloured background pixels — trimming hard shrinks the box off the
  // cheeks and every zone then samples the wrong part of the face.
  const x0 = q(xs, 0.02);
  const x1 = q(xs, 0.98);
  const yTop = q(ys, 0.02);
  const yBot = q(ys, 0.98);

  const bw = x1 - x0;
  let bh = yBot - yTop;
  if (bw < w * 0.08 || bh < h * 0.08) {
    return { box: centeredFallback(w, h), detected: false };
  }
  // A face is roughly 1.2–1.5× as tall as it is wide. Anything taller means we
  // have swept in neck and chest, so clip back from the top of the head.
  if (bh > bw * 1.55) bh = bw * 1.45;
  return {
    box: { x: x0, y: yTop, w: bw, h: Math.min(bh, h - yTop) },
    detected: true,
  };
}

function centeredFallback(w: number, h: number): Box {
  const bw = w * 0.46;
  const bh = h * 0.62;
  return { x: (w - bw) / 2, y: h * 0.14, w: bw, h: bh };
}

async function locateFace(
  source: CanvasImageSource,
  detectData: Uint8ClampedArray,
  dw: number,
  dh: number
): Promise<{ box: Box; detected: boolean }> {
  const AnyWin = globalThis as unknown as {
    FaceDetector?: new (opts?: object) => {
      detect: (s: CanvasImageSource) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
    };
  };
  if (AnyWin.FaceDetector) {
    try {
      const detector = new AnyWin.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      const faces = await detector.detect(source);
      if (faces && faces.length > 0) {
        const b = faces[0].boundingBox;
        if (b.width > 8 && b.height > 8) {
          return { box: { x: b.x, y: b.y, w: b.width, h: b.height }, detected: true };
        }
      }
    } catch {
      /* fall through to chroma segmentation */
    }
  }
  return locateFaceByChroma(detectData, dw, dh);
}

// ── Normalized face buffers ──────────────────────────────────────────────────
interface FaceBuffers {
  L: Float32Array; // flat-fielded lightness
  A: Float32Array; // a* (redness)
  B: Float32Array; // b* (yellowness)
  hf: Float32Array; // |detail| energy, pore/texture scale
  fine: Float32Array; // |detail| at the finest scale (dryness/flaking)
  rawL: Float32Array; // lightness before flat-fielding (for tone/white point)
  meanL: number;
  p95L: number; // ~white point of the face crop
}

function buildBuffers(px: Uint8ClampedArray): FaceBuffers {
  const n = FW * FH;
  const rawL = new Float32Array(n);
  const A = new Float32Array(n);
  const B = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const [l, a, b] = rgbToLab(px[o], px[o + 1], px[o + 2]);
    rawL[i] = l;
    A[i] = a;
    B[i] = b;
  }

  // Flat-field: divide out a heavily blurred copy of the lightness. This is the
  // step that kills side-window and overhead gradients — what survives is
  // local contrast (actual skin structure), not the shape of the light.
  const illum = boxBlur(rawL, FW, FH, Math.round(FW * 0.28));
  let sum = 0;
  for (let i = 0; i < n; i++) sum += rawL[i];
  const meanRaw = sum / n || 1;
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const denom = illum[i] > 1 ? illum[i] : 1;
    L[i] = (rawL[i] / denom) * meanRaw;
  }

  // Detail energy at two scales, both measured on the flat-fielded lightness.
  const blurPore = boxBlur(L, FW, FH, 3);
  const blurFine = boxBlur(L, FW, FH, 1);
  const hf = new Float32Array(n);
  const fine = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    hf[i] = Math.abs(L[i] - blurPore[i]);
    fine[i] = Math.abs(L[i] - blurFine[i]);
  }

  let s2 = 0;
  for (let i = 0; i < n; i++) s2 += L[i];
  const meanL = s2 / n || 1;

  // 95th percentile of raw lightness ≈ the brightest neutral surface in the
  // crop; used as a crude white reference so tone depth is a reflectance
  // estimate rather than a reading of how bright the room is.
  const hist = new Uint32Array(101);
  for (let i = 0; i < n; i++) hist[Math.max(0, Math.min(100, Math.round(rawL[i])))]++;
  let cum = 0;
  let p95L = 100;
  const target = n * 0.95;
  for (let v = 0; v <= 100; v++) {
    cum += hist[v];
    if (cum >= target) {
      p95L = v;
      break;
    }
  }

  return { L, A, B, hf, fine, rawL, meanL, p95L: Math.max(p95L, 1) };
}

// ── Zone statistics ──────────────────────────────────────────────────────────
interface ZoneStats {
  L: number;
  a: number;
  b: number;
  hf: number; // detail energy relative to local mean (exposure-invariant)
  fine: number;
  highlight: number; // fraction of specular pixels, threshold set per-face
  count: number;
}

function sampleZone(buf: FaceBuffers, box: Box, hiThresh: number): ZoneStats {
  const x0 = Math.max(0, Math.floor(box.x));
  const y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(FW, Math.floor(box.x + box.w));
  const y1 = Math.min(FH, Math.floor(box.y + box.h));
  let sL = 0;
  let sA = 0;
  let sB = 0;
  let sHf = 0;
  let sFine = 0;
  let hi = 0;
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = y * FW + x;
      sL += buf.L[i];
      sA += buf.A[i];
      sB += buf.B[i];
      sHf += buf.hf[i];
      sFine += buf.fine[i];
      // Specular = bright relative to THIS face, and desaturated (a lamp
      // reflection has little colour; pigment has plenty).
      if (buf.L[i] > hiThresh && Math.hypot(buf.A[i], buf.B[i]) < 16) hi++;
      n++;
    }
  }
  if (n === 0) return { L: 0, a: 0, b: 0, hf: 0, fine: 0, highlight: 0, count: 0 };
  const mL = sL / n || 1;
  return {
    L: mL,
    a: sA / n,
    b: sB / n,
    hf: (sHf / n / mL) * 100, // % of local mean → exposure-invariant
    fine: (sFine / n / mL) * 100,
    highlight: hi / n,
    count: n,
  };
}

const subBox = (fx: number, fy: number, fw: number, fh: number): Box => ({
  x: FW * fx,
  y: FH * fy,
  w: FW * fw,
  h: FH * fh,
});

function mix(...z: ZoneStats[]): ZoneStats {
  const v = z.filter((s) => s.count > 0);
  const n = v.length || 1;
  return {
    L: v.reduce((s, x) => s + x.L, 0) / n,
    a: v.reduce((s, x) => s + x.a, 0) / n,
    b: v.reduce((s, x) => s + x.b, 0) / n,
    hf: v.reduce((s, x) => s + x.hf, 0) / n,
    fine: v.reduce((s, x) => s + x.fine, 0) / n,
    highlight: v.reduce((s, x) => s + x.highlight, 0) / n,
    count: v.reduce((s, x) => s + x.count, 0),
  };
}

function stdev(arr: number[]): number {
  const m = arr.reduce((a, b) => a + b, 0) / arr.length;
  return Math.sqrt(arr.reduce((a, b) => a + (b - m) * (b - m), 0) / arr.length);
}

// ── Raw (unrounded) metric values for one frame ──────────────────────────────
type RawScores = Record<MetricKey, number> & {
  depthL: number;
  toneA: number;
  toneB: number;
  /** 0–1; how usable the exposure was. Clipped or crushed pixels carry no skin information. */
  quality: number;
};

function scoreFrame(px: Uint8ClampedArray): RawScores {
  const buf = buildBuffers(px);

  // Blown-out or crushed pixels are unrecoverable — no amount of maths reads
  // skin from a white patch. Measure how much of the face is unusable so the
  // result can be reported as low-confidence instead of quietly wrong.
  let clipped = 0;
  for (let i = 0; i < px.length; i += 4) {
    const mx = Math.max(px[i], px[i + 1], px[i + 2]);
    const mn = Math.min(px[i], px[i + 1], px[i + 2]);
    if (mx >= 250 || mn <= 6) clipped++;
  }
  const quality = clamp(1 - (clipped / (px.length / 4)) * 4, 0, 1);
  const hiThresh = buf.meanL * 1.18;

  const forehead = sampleZone(buf, subBox(0.28, 0.1, 0.44, 0.12), hiThresh);
  const lCheek = sampleZone(buf, subBox(0.12, 0.5, 0.22, 0.18), hiThresh);
  const rCheek = sampleZone(buf, subBox(0.66, 0.5, 0.22, 0.18), hiThresh);
  const nose = sampleZone(buf, subBox(0.42, 0.42, 0.16, 0.18), hiThresh);
  const uEyeL = sampleZone(buf, subBox(0.2, 0.38, 0.18, 0.07), hiThresh);
  const uEyeR = sampleZone(buf, subBox(0.62, 0.38, 0.18, 0.07), hiThresh);
  const chin = sampleZone(buf, subBox(0.36, 0.78, 0.28, 0.12), hiThresh);

  const cheeks = mix(lCheek, rCheek);
  const underEye = mix(uEyeL, uEyeR);
  const tzone = mix(forehead, nose);
  const all = mix(forehead, lCheek, rCheek, nose, chin);

  // ── Calmness: cheek/nose redness measured AGAINST this face's own forehead
  //    and chin. A red lamp raises a* everywhere and cancels in the difference.
  const baseline = mix(forehead, chin);
  const relRed = cheeks.a * 0.6 + nose.a * 0.4 - baseline.a;
  const absRed = Math.max(0, all.a - 15); // genuinely inflamed skin overall
  const calmness = 100 - clamp(Math.max(0, relRed) * 9 + absRed * 2.2, 0, 80);

  // ── Evenness: spread of COLOUR across zones (chroma is illumination-robust),
  //    plus flat-fielded lightness spread and under-eye shadowing.
  const aSpread = stdev([forehead.a, lCheek.a, rCheek.a, nose.a, chin.a]);
  const bSpread = stdev([forehead.b, lCheek.b, rCheek.b, nose.b, chin.b]);
  const lSpread = stdev([forehead.L, lCheek.L, rCheek.L, nose.L, chin.L]);
  const underEyeDelta = Math.max(0, (cheeks.L - underEye.L) / Math.max(cheeks.L, 1)) * 100;
  const evenness =
    100 - clamp(aSpread * 5.5 + bSpread * 3.2 + lSpread * 1.1 + underEyeDelta * 0.9, 0, 82);

  // ── Clarity: shine concentrated in the T-zone RELATIVE to the cheeks. Even
  //    lighting lifts both and cancels; real oil is T-zone weighted. Pore-scale
  //    detail in the T-zone adds the congestion component.
  const oilBias = Math.max(0, tzone.highlight - cheeks.highlight);
  const clarity = 100 - clamp(oilBias * 240 + Math.max(0, tzone.hf - 3.2) * 9, 0, 82);

  // ── Texture: detail energy as a percentage of local mean, so exposure and
  //    camera gain fall out. Face is already scale-normalized.
  const texture = 100 - clamp(Math.max(0, all.hf - 2.4) * 13, 0, 78);

  // ── Hydration: dry skin shows fine, flaky high-frequency detail on the
  //    cheeks. Measured at the finest scale, again relative to local mean.
  const hydration = 100 - clamp(Math.max(0, cheeks.fine - 1.5) * 20, 0, 78);

  // ── Radiance: NOT brightness. Dull skin reads flat and desaturated. We use
  //    SATURATION (chroma relative to lightness) rather than chroma itself,
  //    because Lab chroma shrinks in dim light even when the skin has not
  //    changed — that alone was making a dim room look like dull skin.
  //    Glow is a composite in practice — even, smooth skin that has not gone
  //    sallow. Building it from the already-stable evenness/texture terms keeps
  //    it from drifting with the room the way a standalone brightness-like
  //    reading does.
  const chroma = Math.hypot(all.a, all.b);
  const satur = chroma / Math.max(all.L, 1);
  const vitality = clamp(100 - Math.max(0, 0.34 - satur) * 180 - underEyeDelta * 0.6, 12, 100);
  const radiance = clamp(vitality * 0.5 + texture * 0.25 + evenness * 0.25, 12, 98);

  return {
    hydration,
    evenness,
    clarity,
    texture,
    radiance,
    calmness,
    // Reflectance estimate: face lightness against the crop's white point.
    depthL: (all.L / buf.p95L) * 100,
    toneA: all.a,
    toneB: all.b,
    quality,
  };
}

// ── Tone ─────────────────────────────────────────────────────────────────────
function toneProfile(
  depthL: number,
  a: number,
  b: number
): { label: string; depth: ToneDepth; undertone: Undertone } {
  // Thresholds calibrated against measured skin-to-white-reference ratios.
  // The scale compresses at the top: very fair skin is often the brightest
  // thing in frame, so it becomes its own reference and saturates near 95.
  const depth: ToneDepth =
    depthL > 92 ? "Fair" : depthL > 82 ? "Light" : depthL > 71 ? "Medium" : depthL > 61 ? "Tan" : "Deep";
  // Hue angle in the a*/b* plane: higher = more golden/olive, lower = pinker.
  const hue = (Math.atan2(b, a) * 180) / Math.PI;
  const undertone: Undertone = hue > 58 ? "warm" : hue < 48 ? "cool" : "neutral";
  return { label: `${depth}, ${undertone} undertone`, depth, undertone };
}

const METRIC_BLURBS: Record<MetricKey, [string, string]> = {
  hydration: [
    "Skin looks plump and well-hydrated.",
    "Signs of dryness and dehydration around key zones.",
  ],
  evenness: ["Tone reads even across the face.", "Visible unevenness and patchiness in tone."],
  clarity: [
    "Pores and surface look clear.",
    "Congestion and excess shine detected in the T-zone.",
  ],
  texture: ["Surface is smooth and refined.", "Rough patches and uneven texture detected."],
  radiance: ["Healthy, lit-from-within glow.", "Skin reads dull and could use more luminosity."],
  calmness: ["Low redness — skin looks calm.", "Redness and reactivity around the cheeks and nose."],
};

const METRIC_LABELS: Record<MetricKey, string> = {
  hydration: "Hydration",
  evenness: "Tone evenness",
  clarity: "Pore clarity",
  texture: "Texture",
  radiance: "Radiance",
  calmness: "Calmness",
};

function buildMetric(key: MetricKey, raw: number): Metric {
  // Rounded to the nearest 2 points: sensor noise should never be able to
  // nudge a displayed number, which is what makes repeat scans feel stable.
  const score = clamp(Math.round(raw / 2) * 2);
  const [strong, weak] = METRIC_BLURBS[key];
  return { key, label: METRIC_LABELS[key], score, blurb: score >= 70 ? strong : weak };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// ── Frame capture ────────────────────────────────────────────────────────────
function sourceSize(source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement) {
  const width =
    "videoWidth" in source && source.videoWidth
      ? source.videoWidth
      : (source as HTMLCanvasElement).width || (source as HTMLImageElement).naturalWidth || 640;
  const height =
    "videoHeight" in source && source.videoHeight
      ? source.videoHeight
      : (source as HTMLCanvasElement).height || (source as HTMLImageElement).naturalHeight || 480;
  return { width, height };
}

/**
 * Grab one frame: locate the face, then resample just the face into a fixed
 * FW×FH buffer so every reading is taken at the same facial scale.
 */
async function grabFace(
  source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement
): Promise<{ px: Uint8ClampedArray; detected: boolean; depthL: number } | null> {
  const { width, height } = sourceSize(source);
  if (!width || !height) return null;

  // Small copy for detection.
  const dw = Math.min(DETECT_W, width);
  const dh = Math.max(1, Math.round((height / width) * dw));
  const dc = document.createElement("canvas");
  dc.width = dw;
  dc.height = dh;
  const dctx = dc.getContext("2d", { willReadFrequently: true });
  if (!dctx) return null;
  dctx.drawImage(source, 0, 0, dw, dh);
  const detectData = dctx.getImageData(0, 0, dw, dh).data;

  // Neutralise the room's colour cast before segmenting, otherwise a warm bulb
  // makes walls read as skin and a cool one makes skin read as wall.
  const gains = estimateGains(detectData);
  const balanced = whiteBalanced(detectData, gains, 1);

  const { box, detected } = await locateFace(source, balanced, dw, dh);
  // Map the detection-space box back onto the full-resolution source.
  const sx = (box.x / dw) * width;
  const sy = (box.y / dh) * height;
  const sw = Math.max(8, (box.w / dw) * width);
  const sh = Math.max(8, (box.h / dh) * height);

  const fc = document.createElement("canvas");
  fc.width = FW;
  fc.height = FH;
  const fctx = fc.getContext("2d", { willReadFrequently: true });
  if (!fctx) return null;
  fctx.drawImage(source, sx, sy, sw, sh, 0, 0, FW, FH);
  // Correct the crop with the SAME illuminant estimated from the whole frame.
  // Held slightly under full strength: with no grey card in shot, a full
  // correction would scrub away genuine undertone along with the cast.
  const px = whiteBalanced(fctx.getImageData(0, 0, FW, FH).data, gains, 0.85);

  // Skin depth is a REFLECTANCE question: how dark is the skin relative to the
  // brightest surface lit by the same lamp. That reference only exists in the
  // full frame — the face crop has no white in it — so measure it here.
  let skinSum = 0;
  let skinN = 0;
  const lums: number[] = [];
  for (let i = 0; i < balanced.length; i += 4) {
    const [l] = rgbToLab(balanced[i], balanced[i + 1], balanced[i + 2]);
    lums.push(l);
    if (isSkin(balanced[i], balanced[i + 1], balanced[i + 2])) {
      skinSum += l;
      skinN++;
    }
  }
  lums.sort((a, b) => a - b);
  const whiteRef = Math.max(1, lums[Math.floor((lums.length - 1) * 0.95)]);
  const depthL = skinN > 0 ? (skinSum / skinN / whiteRef) * 100 : 70;

  return { px, detected, depthL };
}

const isVideo = (s: unknown): s is HTMLVideoElement =>
  typeof HTMLVideoElement !== "undefined" && s instanceof HTMLVideoElement;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Analyze a face from a video, canvas or image element.
 *
 * For a live video we sample several frames a short distance apart and take the
 * MEDIAN of each metric, so a blink, a flicker or a moment of motion blur
 * cannot swing the result. Everything is computed locally; nothing is uploaded.
 */
export async function analyzeFace(
  source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement
): Promise<AnalysisResult> {
  const wantFrames = isVideo(source) ? 5 : 1;
  const frames: RawScores[] = [];
  let detected = false;

  for (let i = 0; i < wantFrames; i++) {
    const grabbed = await grabFace(source);
    if (grabbed) {
      detected = detected || grabbed.detected;
      const sc = scoreFrame(grabbed.px);
      sc.depthL = grabbed.depthL;
      frames.push(sc);
    }
    if (i < wantFrames - 1) await wait(110);
  }

  if (frames.length === 0) {
    // Nothing readable — return a neutral, clearly low-confidence result rather
    // than inventing numbers.
    const metrics = (Object.keys(METRIC_LABELS) as MetricKey[]).map((k) => buildMetric(k, 60));
    return {
      overall: 60,
      metrics,
      weakpoints: metrics.slice(0, 3).map((m) => m.key),
      skinTone: "Not measured",
      depth: "Medium",
      undertone: "neutral",
      detectedFace: false,
      confidence: "low",
      framesUsed: 0,
    };
  }

  const pick = (k: keyof RawScores) => median(frames.map((f) => f[k]));
  const metrics: Metric[] = (Object.keys(METRIC_LABELS) as MetricKey[]).map((k) =>
    buildMetric(k, pick(k))
  );

  const overall = Math.round(metrics.reduce((s, m) => s + m.score, 0) / metrics.length);
  // Rank worst-first, but bucket scores into 8-point bands before comparing.
  // Two concerns 2 points apart are not meaningfully different, and letting
  // that gap decide the order made repeat scans reshuffle the routine. Within
  // a band we fall back to a fixed clinical order so the result is stable.
  const PRIORITY: MetricKey[] = [
    "calmness",
    "clarity",
    "hydration",
    "texture",
    "evenness",
    "radiance",
  ];
  const weakpoints = [...metrics]
    .sort(
      (a, b) =>
        Math.round(a.score / 8) - Math.round(b.score / 8) ||
        PRIORITY.indexOf(a.key) - PRIORITY.indexOf(b.key)
    )
    .slice(0, 3)
    .map((m) => m.key);

  const tone = toneProfile(pick("depthL"), pick("toneA"), pick("toneB"));

  // Spread between frames tells us how settled the reading is.
  const jitter =
    frames.length > 1
      ? Math.max(
          ...(Object.keys(METRIC_LABELS) as MetricKey[]).map((k) => {
            const vs = frames.map((f) => f[k]);
            return Math.max(...vs) - Math.min(...vs);
          })
        )
      : 0;
  const exposure = pick("quality");
  const confidence: Confidence =
    !detected || exposure < 0.55
      ? "low"
      : frames.length >= 3 && jitter < 12 && exposure > 0.8
      ? "high"
      : "medium";

  return {
    overall,
    metrics,
    weakpoints,
    skinTone: tone.label,
    depth: tone.depth,
    undertone: tone.undertone,
    detectedFace: detected,
    confidence,
    framesUsed: frames.length,
  };
}
