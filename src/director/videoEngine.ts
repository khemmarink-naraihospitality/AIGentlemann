import {studioFetch} from '../services/studioFetch';
import type {
  AspectRatio,
  CustomReviewerPose,
  FrameMode,
  ProductBounds,
  ReviewerOption,
} from './types';

export type CameraMotionId = 'dolly-in' | 'pull-out' | 'pan-right' | 'transition';
export type AtmosphereEffectId = 'mist-glow' | 'cinema-warm' | 'clean';

export const REVIEWER_ASSET_PATHS: Record<Exclude<ReviewerOption, 'none'>, string> = {
  female: '/src/assets/images/reviewer_female_1796898937228.jpg',
  male: '/src/assets/images/reviewer_male_1796898936501.jpg',
};

export interface VideoRenderOptions {
  aspectRatio: AspectRatio;
  durationSeconds: number;
  mode: FrameMode;
  motion: CameraMotionId;
  atmosphere: AtmosphereEffectId;
  reviewer?: ReviewerOption;
  showSubtitles?: boolean;
}

export interface ReviewerRigPreset {
  mouthX: number;
  mouthY: number;
  mouthWidth: number;
  mouthAngleRad: number;
  leftEyeX: number;
  leftEyeY: number;
  rightEyeX: number;
  rightEyeY: number;
  handGripX: number;
  handGripY: number;
  productHeightFrac: number;
  productTiltDeg: number;
  fingerMaskBox: {
    xMin: number;
    yMin: number;
    xMax: number;
    yMax: number;
  };
  fingerOverlapBottomFrac: number;
}

export interface SpeechAnimationState {
  mouthOpen: number;
  blinkAmount: number;
  handLiftFrac: number;
  handTiltDeg: number;
  breatheScale: number;
}

export interface CameraTransformState {
  scale1: number;
  offsetX1: number;
  offsetY1: number;
  alpha1: number;
  scale2: number;
  offsetX2: number;
  offsetY2: number;
  alpha2: number;
}

export interface AtmosphericParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftPhase: number;
  alpha: number;
}

export const CAMERA_MOTION_OPTIONS: Array<{
  id: CameraMotionId;
  labelTh: string;
}> = [
  { id: 'dolly-in', labelTh: 'ซูมเข้าช้าๆ (Slow Dolly In)' },
  { id: 'pull-out', labelTh: 'ซูมออกกว้าง (Slow Pull Out)' },
  { id: 'pan-right', labelTh: 'แพนกล้องนุ่มนวล (Lateral Pan)' },
  { id: 'transition', labelTh: 'เชื่อม 2 เฟรมต่อเนื่อง' },
];

export const ATMOSPHERE_OPTIONS: Array<{
  id: AtmosphereEffectId;
  labelTh: string;
}> = [
  { id: 'mist-glow', labelTh: 'ละอองน้ำและแสงสะท้อน' },
  { id: 'cinema-warm', labelTh: 'แสงอุ่นภาพยนตร์' },
  { id: 'clean', labelTh: 'ภาพคมชัดธรรมชาติ (Clean)' },
];

export function easeInOutSine(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return (-(Math.cos(Math.PI * clamped) - 1) / 2) || 0;
}

export function getVideoDimensions(aspectRatio: AspectRatio): {
  width: number;
  height: number;
} {
  return aspectRatio === '16:9'
    ? { width: 960, height: 540 }
    : { width: 540, height: 960 };
}

export function getReviewerRigPreset(
  reviewer: Exclude<ReviewerOption, 'none'>,
  customPose?: CustomReviewerPose
): ReviewerRigPreset {
  if (customPose) {
    const halfBox = Math.max(0.08, customPose.handScale * 0.42);
    return {
      mouthX: customPose.mouthX,
      mouthY: customPose.mouthY,
      mouthWidth: customPose.mouthWidth,
      mouthAngleRad: 0,
      leftEyeX: customPose.leftEyeX,
      leftEyeY: customPose.leftEyeY,
      rightEyeX: customPose.rightEyeX,
      rightEyeY: customPose.rightEyeY,
      handGripX: customPose.handGripX,
      handGripY: customPose.handGripY,
      productHeightFrac: customPose.handScale,
      productTiltDeg: -4,
      fingerMaskBox: {
        xMin: Math.max(0, customPose.handGripX - halfBox),
        yMin: Math.max(0, customPose.handGripY - halfBox * 0.8),
        xMax: Math.min(1, customPose.handGripX + halfBox),
        yMax: Math.min(1, customPose.handGripY + halfBox * 0.9),
      },
      fingerOverlapBottomFrac: 0.2,
    };
  }

  if (reviewer === 'male') {
    return {
      mouthX: 0.505,
      mouthY: 0.39,
      mouthWidth: 0.106,
      mouthAngleRad: 0,
      leftEyeX: 0.448,
      leftEyeY: 0.296,
      rightEyeX: 0.56,
      rightEyeY: 0.294,
      handGripX: 0.425,
      handGripY: 0.695,
      productHeightFrac: 0.238,
      productTiltDeg: 10,
      fingerMaskBox: {
        xMin: 0.33,
        yMin: 0.605,
        xMax: 0.555,
        yMax: 0.765,
      },
      fingerOverlapBottomFrac: 0.26,
    };
  }

  return {
    mouthX: 0.515,
    mouthY: 0.395,
    mouthWidth: 0.108,
    mouthAngleRad: -0.17,
    leftEyeX: 0.44,
    leftEyeY: 0.31,
    rightEyeX: 0.562,
    rightEyeY: 0.286,
    handGripX: 0.598,
    handGripY: 0.678,
    productHeightFrac: 0.235,
    productTiltDeg: -10,
    fingerMaskBox: {
      xMin: 0.5,
      yMin: 0.59,
      xMax: 0.68,
      yMax: 0.725,
    },
    fingerOverlapBottomFrac: 0.25,
  };
}

export function computeReviewerFrameRect(
  canvasWidth: number,
  canvasHeight: number,
  imgWidth: number,
  imgHeight: number,
  scale = 1
): {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
  isWideExtended: boolean;
} {
  const imgRatio = imgWidth / Math.max(1, imgHeight);
  const canvasRatio = canvasWidth / Math.max(1, canvasHeight);

  // Landscape 16:9: frame upper-body portrait cleanly so both head and hand holding product stay visible
  if (canvasRatio > 1.2 && imgRatio < 1.0) {
    const baseH = canvasHeight * 1.18;
    const baseW = baseH * imgRatio;
    const drawW = baseW * scale;
    const drawH = baseH * scale;
    const drawX = (canvasWidth - drawW) / 2;
    const drawY = -drawH * 0.08;
    return {
      drawX,
      drawY,
      drawW,
      drawH,
      isWideExtended: true,
    };
  }

  // Portrait 9:16: cover cleanly with subtle upward framing bias
  let baseW = canvasWidth;
  let baseH = canvasHeight;
  if (imgRatio > canvasRatio) {
    baseH = canvasHeight;
    baseW = canvasHeight * imgRatio;
  } else {
    baseW = canvasWidth;
    baseH = canvasWidth / Math.max(0.01, imgRatio);
  }
  const drawW = baseW * scale;
  const drawH = baseH * scale;
  const drawX = (canvasWidth - drawW) / 2;
  const drawY = (canvasHeight - drawH) * 0.36;
  return {
    drawX,
    drawY,
    drawW,
    drawH,
    isWideExtended: false,
  };
}

export function computeSpeechTempoAndEnvelope(
  samples: Float32Array,
  sampleRate: number,
  targetDurationSeconds: number,
  fps = 30
): {
  audioTempo: number;
  delaySeconds: number;
  envelope: number[];
} {
  const safeRate = Math.max(8000, sampleRate);
  const rawDuration = samples.length / safeRate;
  const target = Math.max(1, targetDurationSeconds);
  const maxAllowedSpeech = Math.max(1.2, target - 0.25);

  const audioTempo =
    rawDuration > maxAllowedSpeech
      ? Math.min(1.42, rawDuration / maxAllowedSpeech)
      : 1.0;
  const delaySeconds = audioTempo > 1.05 ? 0.1 : 0.18;

  const totalFrames = Math.max(1, Math.ceil(target * fps));
  const envelope: number[] = new Array(totalFrames).fill(0);

  if (samples.length === 0) {
    return { audioTempo, delaySeconds, envelope };
  }

  // First pass: calculate peak RMS across active frames for adaptive normalization
  const rawRms: number[] = new Array(totalFrames).fill(0);
  let maxRms = 0;

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx += 1) {
    const videoTime = frameIdx / fps;
    const audioTime = (videoTime - delaySeconds) * audioTempo;
    if (audioTime < 0 || audioTime >= rawDuration) {
      rawRms[frameIdx] = 0;
      continue;
    }

    const windowHalfSec = (0.5 / fps) * audioTempo;
    const startSample = Math.max(0, Math.floor((audioTime - windowHalfSec) * safeRate));
    const endSample = Math.min(
      samples.length,
      Math.max(startSample + 1, Math.ceil((audioTime + windowHalfSec) * safeRate))
    );

    let sumSq = 0;
    for (let i = startSample; i < endSample; i += 1) {
      const s = samples[i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, endSample - startSample));
    rawRms[frameIdx] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  const normDenom = Math.max(0.035, maxRms * 0.82);
  for (let i = 0; i < totalFrames; i += 1) {
    const normalized = Math.max(0, Math.min(1, (rawRms[i] - 0.008) / normDenom));
    const prev = i > 0 ? envelope[i - 1] : 0;
    // Smooth attack / release for natural jaw motion
    envelope[i] = normalized > prev ? prev * 0.35 + normalized * 0.65 : prev * 0.55 + normalized * 0.45;
  }

  return { audioTempo, delaySeconds, envelope };
}

export function computeSpeechAnimationState(
  progress: number,
  speechEnvelope: number[] | null,
  durationSeconds: number
): SpeechAnimationState {
  const t = Math.max(0, Math.min(1, progress));
  const sec = t * durationSeconds;

  let mouthOpen = 0;
  if (speechEnvelope && speechEnvelope.length > 0) {
    const floatIdx = t * (speechEnvelope.length - 1);
    const lo = Math.floor(floatIdx);
    const hi = Math.min(speechEnvelope.length - 1, lo + 1);
    const frac = floatIdx - lo;
    mouthOpen = speechEnvelope[lo] * (1 - frac) + speechEnvelope[hi] * frac;
  } else {
    // Fallback natural syllable cadence if envelope unavailable
    const active = t > 0.04 && t < 0.92 ? 1 : 0;
    const wave =
      0.5 +
      0.32 * Math.sin(sec * Math.PI * 6.5) +
      0.18 * Math.cos(sec * Math.PI * 10.2);
    mouthOpen = active * Math.max(0, Math.min(1, wave));
  }

  // Natural eye blink every ~3.0 seconds lasting ~160ms
  const blinkCycle = sec % 3.0;
  let blinkAmount = 0;
  if (blinkCycle > 1.35 && blinkCycle < 1.51) {
    const u = (blinkCycle - 1.35) / 0.16;
    blinkAmount = Math.sin(u * Math.PI);
  }

  const handLiftFrac =
    -0.0045 * Math.sin(t * Math.PI * 2) - 0.0055 * mouthOpen;
  const handTiltDeg = Math.sin(sec * 2.1) * 1.3 + mouthOpen * 0.8;
  const breatheScale = 1.0 + 0.025 * easeInOutSine(t);

  return {
    mouthOpen,
    blinkAmount,
    handLiftFrac,
    handTiltDeg,
    breatheScale,
  };
}

export function computeCameraTransform(
  progress: number,
  motion: CameraMotionId,
  mode: FrameMode
): CameraTransformState {
  const t = Math.max(0, Math.min(1, progress));
  const eased = easeInOutSine(t);

  if (mode === 'transition' || motion === 'transition') {
    const blendStart = 0.22;
    const blendEnd = 0.78;
    const rawBlend = (t - blendStart) / (blendEnd - blendStart);
    const blend = easeInOutSine(Math.max(0, Math.min(1, rawBlend)));

    return {
      scale1: 1.0 + 0.08 * eased,
      offsetX1: -0.02 * eased,
      offsetY1: 0,
      alpha1: 1 - blend,
      scale2: 1.08 - 0.08 * eased,
      offsetX2: 0.02 * (1 - eased),
      offsetY2: 0,
      alpha2: blend,
    };
  }

  if (motion === 'pull-out') {
    return {
      scale1: 1.16 - 0.16 * eased,
      offsetX1: 0,
      offsetY1: 0,
      alpha1: 1,
      scale2: 1,
      offsetX2: 0,
      offsetY2: 0,
      alpha2: 0,
    };
  }

  if (motion === 'pan-right') {
    return {
      scale1: 1.1,
      offsetX1: -0.04 + 0.08 * eased,
      offsetY1: 0,
      alpha1: 1,
      scale2: 1,
      offsetX2: 0,
      offsetY2: 0,
      alpha2: 0,
    };
  }

  return {
    scale1: 1.0 + 0.16 * eased,
    offsetX1: 0,
    offsetY1: -0.01 * eased,
    alpha1: 1,
    scale2: 1,
    offsetX2: 0,
    offsetY2: 0,
    alpha2: 0,
  };
}

export function generateDeterministicParticles(count: number): AtmosphericParticle[] {
  const particles: AtmosphericParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = ((i * 73 + 19) % 100) / 100;
    const b = ((i * 41 + 7) % 100) / 100;
    const c = ((i * 29 + 13) % 100) / 100;
    particles.push({
      x: a,
      y: b,
      radius: 1.2 + c * 2.8,
      speedY: 0.08 + b * 0.14,
      driftPhase: i * 1.37,
      alpha: 0.14 + c * 0.34,
    });
  }
  return particles;
}

export function splitThaiSubtitleChunks(script: string, maxCharsPerChunk = 34): string[] {
  const clean = script.trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  if (clean.length <= maxCharsPerChunk) return [clean];

  // Segment cleanly at Thai word boundaries using Intl.Segmenter when available
  let words: string[];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('th', { granularity: 'word' });
    words = Array.from(segmenter.segment(clean), (s) => s.segment);
  } else {
    words = clean.split(/(\s+)/);
  }

  const targetChunkCount = Math.max(2, Math.ceil(clean.length / maxCharsPerChunk));
  const balancedTargetLen = Math.ceil(clean.length / targetChunkCount);

  const chunks: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const token = words[i];
    if (!current) {
      current = token.trimStart();
    } else if (
      current.length + token.length <= maxCharsPerChunk &&
      current.length < balancedTargetLen
    ) {
      current += token;
    } else {
      const trimmed = current.trim();
      if (trimmed) chunks.push(trimmed);
      current = token.trimStart();
    }
  }

  const tail = current.trim();
  if (tail) {
    if (
      chunks.length > 0 &&
      tail.length <= 10 &&
      chunks[chunks.length - 1].length + 1 + tail.length <= maxCharsPerChunk + 10
    ) {
      chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${tail}`.replace(/\s+/g, ' ');
    } else {
      chunks.push(tail);
    }
  }

  return chunks;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  scale: number,
  offsetXFraction: number,
  offsetYFraction: number,
  alpha: number
): void {
  if (alpha <= 0.001) return;
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = canvasWidth / Math.max(1, canvasHeight);

  let baseW = canvasWidth;
  let baseH = canvasHeight;
  if (imgRatio > boxRatio) {
    baseH = canvasHeight;
    baseW = canvasHeight * imgRatio;
  } else {
    baseW = canvasWidth;
    baseH = canvasWidth / Math.max(0.01, imgRatio);
  }

  const drawW = baseW * scale;
  const drawH = baseH * scale;
  const drawX = (canvasWidth - drawW) / 2 + offsetXFraction * canvasWidth;
  const drawY = (canvasHeight - drawH) / 2 + offsetYFraction * canvasHeight;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

export interface PreparedProductCutout {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export function extractProductCutout(
  img: HTMLImageElement,
  bounds?: ProductBounds
): PreparedProductCutout {
  const maxDim = 420;
  const ratio = Math.min(
    maxDim / Math.max(1, img.naturalWidth),
    maxDim / Math.max(1, img.naturalHeight),
    1
  );
  const w = Math.max(32, Math.round(img.naturalWidth * ratio));
  const h = Math.max(32, Math.round(img.naturalHeight * ratio));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wCtx = work.getContext('2d');
  if (!wCtx) {
    return { canvas: work, width: w, height: h };
  }
  wCtx.drawImage(img, 0, 0, w, h);

  const imgData = wCtx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const bxMin = Math.max(0, Math.floor((bounds?.xMin ?? 0.2) * w));
  const byMin = Math.max(0, Math.floor((bounds?.yMin ?? 0.1) * h));
  const bxMax = Math.min(w - 1, Math.ceil((bounds?.xMax ?? 0.8) * w));
  const byMax = Math.min(h - 1, Math.ceil((bounds?.yMax ?? 0.88) * h));

  // Sample exterior border colors
  const bgSamples: Array<[number, number, number]> = [];
  const pushSample = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    bgSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
  };
  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 14))) {
    pushSample(x, 1);
    pushSample(x, h - 2);
  }
  for (let y = 0; y < h; y += Math.max(1, Math.floor(h / 14))) {
    pushSample(1, y);
    pushSample(w - 2, y);
  }

  let bgLumSum = 0;
  for (const [r, g, b] of bgSamples) {
    bgLumSum += 0.299 * r + 0.587 * g + 0.114 * b;
  }
  const bgMeanLum = bgLumSum / Math.max(1, bgSamples.length);

  const colorDistToBg = (r: number, g: number, b: number): number => {
    let best = 999;
    for (let i = 0; i < bgSamples.length; i += 1) {
      const s = bgSamples[i];
      const dr = r - s[0];
      const dg = g - s[1];
      const db = b - s[2];
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < best) best = dist;
    }
    return best;
  };

  // Flood-fill background from image borders
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgCandidate = (x: number, y: number): boolean => {
    const idx = (y * w + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const insideBounds = x >= bxMin && x <= bxMax && y >= byMin && y <= byMax;

    // Protect unmistakable product colors against dark or white studio backdrops
    if (insideBounds) {
      if (bgMeanLum < 82 && (lum > 132 || chroma > 32)) return false;
      if (bgMeanLum > 198 && (lum < 192 || chroma > 26)) return false;
    }

    const dist = colorDistToBg(r, g, b);
    const threshold = insideBounds ? 48 : 78;
    if (dist <= threshold) return true;

    // Dark or neutral slate backdrop / wet grey reflection hugging dark edge
    if (bgMeanLum < 75 && lum < 118 && chroma < 24) return true;
    // Bright studio white backdrop
    if (bgMeanLum > 205 && lum > 224 && chroma < 20) return true;

    return false;
  };

  const seedPixel = (x: number, y: number) => {
    const p = y * w + x;
    if (bgMask[p] === 0 && isBgCandidate(x, y)) {
      bgMask[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x += 1) {
    seedPixel(x, 0);
    seedPixel(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    seedPixel(0, y);
    seedPixel(w - 1, y);
  }

  const dirs = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = (p - px) / w;
    const pIdx = p * 4;
    const pr = data[pIdx];
    const pg = data[pIdx + 1];
    const pb = data[pIdx + 2];

    for (let d = 0; d < dirs.length; d += 1) {
      const np = p + dirs[d];
      if (np < 0 || np >= w * h || bgMask[np] !== 0) continue;
      const nx = np % w;
      const ny = (np - nx) / w;
      if (Math.abs(nx - px) > 1 || Math.abs(ny - py) > 1) continue;

      const nIdx = np * 4;
      const nr = data[nIdx];
      const ng = data[nIdx + 1];
      const nb = data[nIdx + 2];
      const stepDiff = Math.abs(nr - pr) + Math.abs(ng - pg) + Math.abs(nb - pb);

      if (stepDiff < 72 && isBgCandidate(nx, ny)) {
        bgMask[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // Count how much inside bounds remained foreground
  let fgInsideCount = 0;
  const boundsArea = Math.max(1, (bxMax - bxMin + 1) * (byMax - byMin + 1));
  for (let y = byMin; y <= byMax; y += 1) {
    for (let x = bxMin; x <= bxMax; x += 1) {
      if (bgMask[y * w + x] === 0) fgInsideCount += 1;
    }
  }
  const fgRatio = fgInsideCount / boundsArea;

  // If scene is full-frame non-isolated (e.g. wide cafe scene), carve a soft organic ellipse around bounds
  const nonIsolatedFallback = fgRatio > 0.87 && bounds?.extractableObject === false;

  if (!nonIsolatedFallback) {
    // Keep primary foreground component inside bounds so stray corner props disappear
    const compId = new Int32Array(w * h);
    const compSizes: number[] = [0];
    const compBoxes: Array<{ minX: number; minY: number; maxX: number; maxY: number }> = [
      { minX: w, minY: h, maxX: 0, maxY: 0 },
    ];
    let currentComp = 0;

    for (let y = byMin; y <= byMax; y += 1) {
      for (let x = bxMin; x <= bxMax; x += 1) {
        const start = y * w + x;
        if (bgMask[start] !== 0 || compId[start] !== 0) continue;
        currentComp += 1;
        let qHead = 0;
        let qTail = 0;
        queue[qTail++] = start;
        compId[start] = currentComp;
        let count = 0;
        let minX = x;
        let maxX = x;
        let minY = y;
        let maxY = y;

        while (qHead < qTail) {
          const p = queue[qHead++];
          const px = p % w;
          const py = (p - px) / w;
          count += 1;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;

          for (let d = 0; d < 4; d += 1) {
            const np = p + dirs[d];
            if (np < 0 || np >= w * h) continue;
            const nx = np % w;
            const ny = (np - nx) / w;
            if (Math.abs(nx - px) > 1 || Math.abs(ny - py) > 1) continue;
            if (nx < bxMin - 10 || nx > bxMax + 10 || ny < byMin - 10 || ny > byMax + 10) {
              continue;
            }
            if (bgMask[np] === 0 && compId[np] === 0) {
              compId[np] = currentComp;
              queue[qTail++] = np;
            }
          }
        }
        compSizes.push(count);
        compBoxes.push({ minX, minY, maxX, maxY });
      }
    }

    let mainComp = 0;
    let bestSize = 0;
    for (let c = 1; c <= currentComp; c += 1) {
      if (compSizes[c] > bestSize) {
        bestSize = compSizes[c];
        mainComp = c;
      }
    }

    if (mainComp > 0) {
      const mainBox = compBoxes[mainComp];
      const pad = 12;
      for (let i = 0; i < w * h; i += 1) {
        const cid = compId[i];
        if (cid === 0) {
          bgMask[i] = 1;
        } else if (cid !== mainComp) {
          const box = compBoxes[cid];
          const nearMain =
            box.maxX >= mainBox.minX - pad &&
            box.minX <= mainBox.maxX + pad &&
            box.maxY >= mainBox.minY - pad &&
            box.minY <= mainBox.maxY + pad &&
            compSizes[cid] >= bestSize * 0.03;
          if (!nearMain) {
            bgMask[i] = 1;
          }
        }
      }
    }
  }

  // Apply alpha + soft 1.5px silhouette feathering
  let cropMinX = w;
  let cropMinY = h;
  let cropMaxX = 0;
  let cropMaxY = 0;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = y * w + x;
      const idx = p * 4;
      if (nonIsolatedFallback) {
        const cx = (bxMin + bxMax) / 2;
        const cy = (byMin + byMax) / 2;
        const rx = Math.max(10, (bxMax - bxMin) / 2);
        const ry = Math.max(10, (byMax - byMin) / 2);
        const normD = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
        if (normD >= 1) {
          data[idx + 3] = 0;
        } else {
          const alpha = normD < 0.72 ? 255 : Math.round(255 * (1 - (normD - 0.72) / 0.28));
          data[idx + 3] = alpha;
        }
      } else if (bgMask[p] === 1) {
        data[idx + 3] = 0;
      } else {
        // Count adjacent background pixels for anti-aliased silhouette edge
        let bgNeighbors = 0;
        if (x > 0 && bgMask[p - 1] === 1) bgNeighbors += 1;
        if (x < w - 1 && bgMask[p + 1] === 1) bgNeighbors += 1;
        if (y > 0 && bgMask[p - w] === 1) bgNeighbors += 1;
        if (y < h - 1 && bgMask[p + w] === 1) bgNeighbors += 1;
        const alpha = bgNeighbors >= 2 ? 150 : bgNeighbors === 1 ? 215 : 255;
        data[idx + 3] = alpha;
      }

      if (data[idx + 3] > 20) {
        if (x < cropMinX) cropMinX = x;
        if (x > cropMaxX) cropMaxX = x;
        if (y < cropMinY) cropMinY = y;
        if (y > cropMaxY) cropMaxY = y;
      }
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  if (cropMaxX <= cropMinX || cropMaxY <= cropMinY) {
    return { canvas: work, width: w, height: h };
  }

  const outW = cropMaxX - cropMinX + 1;
  const outH = cropMaxY - cropMinY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = outW;
  cropped.height = outH;
  const cCtx = cropped.getContext('2d');
  cCtx?.drawImage(work, cropMinX, cropMinY, outW, outH, 0, 0, outW, outH);

  return { canvas: cropped, width: outW, height: outH };
}

export interface PreparedHandMask {
  canvas: HTMLCanvasElement;
  box: ReviewerRigPreset['fingerMaskBox'];
}

export function extractHandGripMask(
  reviewerImg: HTMLImageElement,
  rig: ReviewerRigPreset
): PreparedHandMask {
  const { xMin, yMin, xMax, yMax } = rig.fingerMaskBox;
  const sx = Math.floor(xMin * reviewerImg.naturalWidth);
  const sy = Math.floor(yMin * reviewerImg.naturalHeight);
  const sw = Math.max(16, Math.ceil((xMax - xMin) * reviewerImg.naturalWidth));
  const sh = Math.max(16, Math.ceil((yMax - yMin) * reviewerImg.naturalHeight));

  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  if (!ctx) {
    return { canvas: out, box: rig.fingerMaskBox };
  }

  ctx.drawImage(reviewerImg, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = ctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;

  for (let y = 0; y < sh; y += 1) {
    const yFrac = y / Math.max(1, sh - 1);
    for (let x = 0; x < sw; x += 1) {
      const idx = (y * sw + x) * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];

      // Natural skin-tone detector separates fingers/palm cleanly from green shirt & white tee
      const isSkin =
        r > 88 &&
        r > g * 1.04 &&
        g > b * 0.94 &&
        r - b > 18 &&
        r - g < 95;

      // Only occlude with lower palm/curled front fingers (yFrac > 0.34), fade top boundary softly
      if (!isSkin || yFrac < 0.32) {
        d[idx + 3] = 0;
      } else if (yFrac < 0.48) {
        d[idx + 3] = Math.round(255 * ((yFrac - 0.32) / 0.16));
      } else {
        d[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return { canvas: out, box: rig.fingerMaskBox };
}

function renderReviewerFaceAnimation(
  ctx: CanvasRenderingContext2D,
  reviewerImg: HTMLImageElement,
  frameRect: { drawX: number; drawY: number; drawW: number; drawH: number },
  rig: ReviewerRigPreset,
  anim: SpeechAnimationState
): void {
  const { drawX, drawY, drawW, drawH } = frameRect;
  const natW = reviewerImg.naturalWidth;
  const natH = reviewerImg.naturalHeight;

  // 1. Audio-synced natural mouth + lower jaw motion (preserve upper teeth, animate lower lip/chin only)
  if (anim.mouthOpen > 0.06) {
    const mCanvasX = drawX + rig.mouthX * drawW;
    const mCanvasY = drawY + rig.mouthY * drawH;
    const mCanvasW = rig.mouthWidth * drawW;
    const jawDrop = anim.mouthOpen * mCanvasW * 0.095;

    ctx.save();
    ctx.translate(mCanvasX, mCanvasY);
    ctx.rotate(rig.mouthAngleRad);

    // Subtle shadowed lower-mouth opening BELOW upper teeth (never duplicate teeth)
    const openW = mCanvasW * 0.52;
    const openH = Math.max(1.0, jawDrop * 0.95);
    const mouthGapCenterY = mCanvasW * 0.1 + jawDrop * 0.35;
    ctx.beginPath();
    ctx.ellipse(0, mouthGapCenterY, openW / 2, openH / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(38, 14, 16, ${Math.min(0.72, 0.2 + anim.mouthOpen * 0.5)})`;
    ctx.fill();

    // Shift ONLY lower-lip & chin pixels (starting below upper teeth at mouthY + 0.22*mouthWidth)
    const lowerOffsetFrac = rig.mouthWidth * 0.22;
    const patchW = mCanvasW * 1.1;
    const patchH = mCanvasW * 0.54;
    const sx = (rig.mouthX - rig.mouthWidth * 0.55) * natW;
    const sy = (rig.mouthY + lowerOffsetFrac) * natH;
    const sw = rig.mouthWidth * 1.1 * natW;
    const sh = rig.mouthWidth * 0.54 * natW;
    const patchTopY = mCanvasW * 0.22 + jawDrop;

    ctx.beginPath();
    ctx.ellipse(0, patchTopY + patchH * 0.45, patchW * 0.46, patchH * 0.46, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      reviewerImg,
      sx,
      sy,
      sw,
      sh,
      -patchW / 2,
      patchTopY,
      patchW,
      patchH
    );
    ctx.restore();
  }

  // 2. Natural eye blink every ~3 seconds
  if (anim.blinkAmount > 0.08) {
    const eyes = [
      { x: rig.leftEyeX, y: rig.leftEyeY },
      { x: rig.rightEyeX, y: rig.rightEyeY },
    ];
    const eyeW = rig.mouthWidth * 0.46 * drawW;
    const eyeH = eyeW * 0.36;

    for (const eye of eyes) {
      const ex = drawX + eye.x * drawW;
      const ey = drawY + eye.y * drawH;
      const sx = Math.max(0, (eye.x - rig.mouthWidth * 0.22) * natW);
      const sy = Math.max(0, (eye.y - rig.mouthWidth * 0.24) * natH);
      const sw = Math.max(4, rig.mouthWidth * 0.44 * natW);
      const sh = Math.max(4, rig.mouthWidth * 0.14 * natH);

      ctx.save();
      ctx.globalAlpha = Math.min(0.92, anim.blinkAmount);
      ctx.beginPath();
      ctx.ellipse(ex, ey, eyeW * 0.52, eyeH * 0.75 * anim.blinkAmount, rig.mouthAngleRad, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        reviewerImg,
        sx,
        sy,
        sw,
        sh,
        ex - eyeW * 0.55,
        ey - eyeH * 0.85,
        eyeW * 1.1,
        eyeH * 1.7
      );
      ctx.restore();
    }
  }
}

export function renderTalkingReviewerFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  reviewerImg: HTMLImageElement,
  productCutout: PreparedProductCutout,
  productCutout2: PreparedProductCutout | null,
  handMask: PreparedHandMask,
  rig: ReviewerRigPreset,
  options: Pick<VideoRenderOptions, 'mode' | 'atmosphere' | 'showSubtitles'>,
  particles: AtmosphericParticle[],
  speechEnvelope: number[] | null,
  durationSeconds: number,
  scriptTh?: string
): void {
  ctx.fillStyle = '#07090C';
  ctx.fillRect(0, 0, width, height);

  const anim = computeSpeechAnimationState(progress, speechEnvelope, durationSeconds);
  const frameRect = computeReviewerFrameRect(
    width,
    height,
    reviewerImg.naturalWidth,
    reviewerImg.naturalHeight,
    anim.breatheScale
  );

  // If 16:9 wide frame, paint blurred studio room backdrop with soft edge feathering
  if (frameRect.isWideExtended) {
    ctx.save();
    ctx.filter = 'blur(26px) brightness(0.86)';
    drawCoverImage(ctx, reviewerImg, width, height, 1.12, 0, -0.08, 1);
    ctx.restore();

    const featherCanvas = document.createElement('canvas');
    featherCanvas.width = Math.ceil(frameRect.drawW);
    featherCanvas.height = height;
    const fCtx = featherCanvas.getContext('2d');
    if (fCtx) {
      fCtx.drawImage(
        reviewerImg,
        0,
        frameRect.drawY,
        frameRect.drawW,
        frameRect.drawH
      );
      fCtx.globalCompositeOperation = 'destination-in';
      const featherGrad = fCtx.createLinearGradient(0, 0, featherCanvas.width, 0);
      featherGrad.addColorStop(0, 'rgba(0,0,0,0)');
      featherGrad.addColorStop(0.09, 'rgba(0,0,0,1)');
      featherGrad.addColorStop(0.91, 'rgba(0,0,0,1)');
      featherGrad.addColorStop(1, 'rgba(0,0,0,0)');
      fCtx.fillStyle = featherGrad;
      fCtx.fillRect(0, 0, featherCanvas.width, height);
      ctx.drawImage(featherCanvas, frameRect.drawX, 0);
    } else {
      ctx.drawImage(
        reviewerImg,
        frameRect.drawX,
        frameRect.drawY,
        frameRect.drawW,
        frameRect.drawH
      );
    }
  } else {
    ctx.drawImage(
      reviewerImg,
      frameRect.drawX,
      frameRect.drawY,
      frameRect.drawW,
      frameRect.drawH
    );
  }

  // Animate reviewer face (talking mouth + natural blinks)
  renderReviewerFaceAnimation(ctx, reviewerImg, frameRect, rig, anim);

  // Determine active product cutout (supports 2-frame transition seamlessly inside the reviewer's hand)
  const useTransition = options.mode === 'transition' && productCutout2 !== null;
  const transBlend = useTransition
    ? easeInOutSine(Math.max(0, Math.min(1, (progress - 0.35) / 0.3)))
    : 0;

  const anchorX = frameRect.drawX + rig.handGripX * frameRect.drawW;
  const anchorY =
    frameRect.drawY + (rig.handGripY + anim.handLiftFrac) * frameRect.drawH;
  const targetProdH = frameRect.drawH * rig.productHeightFrac;
  const prodAspect = productCutout.width / Math.max(1, productCutout.height);
  const drawProdH = targetProdH;
  const drawProdW = Math.min(frameRect.drawW * 0.34, targetProdH * prodAspect);
  const rotRad = ((rig.productTiltDeg + anim.handTiltDeg) * Math.PI) / 180;

  // Layer 2: Soft contact shadow behind product onto palm & shirt
  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(rotRad);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;

  if (1 - transBlend > 0.01) {
    ctx.globalAlpha = 1 - transBlend;
    ctx.drawImage(
      productCutout.canvas,
      -drawProdW / 2,
      -drawProdH * (1 - rig.fingerOverlapBottomFrac * 0.42),
      drawProdW,
      drawProdH
    );
  }
  if (productCutout2 && transBlend > 0.01) {
    const aspect2 = productCutout2.width / Math.max(1, productCutout2.height);
    const w2 = Math.min(frameRect.drawW * 0.34, targetProdH * aspect2);
    ctx.globalAlpha = transBlend;
    ctx.drawImage(
      productCutout2.canvas,
      -w2 / 2,
      -drawProdH * (1 - rig.fingerOverlapBottomFrac * 0.42),
      w2,
      drawProdH
    );
  }
  ctx.restore();

  // Layer 3: Reviewer's actual fingers/thumb wrapped IN FRONT of the bottom of the product!
  const maskX = frameRect.drawX + handMask.box.xMin * frameRect.drawW;
  const maskY = frameRect.drawY + handMask.box.yMin * frameRect.drawH;
  const maskW = (handMask.box.xMax - handMask.box.xMin) * frameRect.drawW;
  const maskH = (handMask.box.yMax - handMask.box.yMin) * frameRect.drawH;
  ctx.drawImage(handMask.canvas, maskX, maskY, maskW, maskH);

  // Subtle ambient lighting & atmosphere across unified frame
  applyAtmosphereAndVignette(ctx, width, height, progress, options.atmosphere, particles);

  // Optional clean Thai subtitles at bottom safe margin
  if (options.showSubtitles !== false && scriptTh && scriptTh.trim()) {
    const chunks = splitThaiSubtitleChunks(scriptTh, width > height ? 46 : 30);
    if (chunks.length > 0) {
      const idx = Math.min(chunks.length - 1, Math.floor(progress * chunks.length));
      const line = chunks[idx];
      ctx.save();
      const fontSize = width > height ? 19 : 17;
      ctx.font = `600 ${fontSize}px "Noto Sans Thai", "Inter", sans-serif`;
      const textWidth = ctx.measureText(line).width;
      const boxW = Math.min(width - 40, textWidth + 28);
      const boxH = fontSize + 18;
      const boxX = (width - boxW) / 2;
      const boxY = height - boxH - (width > height ? 22 : 28);

      ctx.fillStyle = 'rgba(7, 9, 12, 0.72)';
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(line, width / 2, boxY + boxH / 2 + 1, boxW - 20);
      ctx.restore();
    }
  }
}

function applyAtmosphereAndVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  atmosphere: AtmosphereEffectId,
  particles: AtmosphericParticle[]
): void {
  if (atmosphere === 'mist-glow') {
    const grad = ctx.createRadialGradient(
      width * (0.3 + 0.4 * progress),
      height * 0.25,
      width * 0.05,
      width * 0.5,
      height * 0.45,
      Math.max(width, height) * 0.75
    );
    grad.addColorStop(0, 'rgba(255, 226, 175, 0.14)');
    grad.addColorStop(1, 'rgba(7, 9, 12, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    for (const p of particles) {
      const py = ((p.y - progress * p.speedY + 1) % 1) * height;
      const px =
        ((p.x + Math.sin(progress * Math.PI * 2 + p.driftPhase) * 0.025 + 1) % 1) *
        width;
      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 248, 232, ${p.alpha})`;
      ctx.fill();
    }
  } else if (atmosphere === 'cinema-warm') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, `rgba(245, 158, 11, ${0.12 + 0.06 * Math.sin(progress * Math.PI)})`);
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(11, 13, 17, 0.3)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.36,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.76
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

export function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  img1: HTMLImageElement,
  img2: HTMLImageElement | null,
  options: Pick<VideoRenderOptions, 'mode' | 'motion' | 'atmosphere'>,
  particles: AtmosphericParticle[]
): void {
  ctx.fillStyle = '#07090C';
  ctx.fillRect(0, 0, width, height);

  const transform = computeCameraTransform(progress, options.motion, options.mode);

  drawCoverImage(
    ctx,
    img1,
    width,
    height,
    transform.scale1,
    transform.offsetX1,
    transform.offsetY1,
    transform.alpha1
  );

  if (img2 && transform.alpha2 > 0.001) {
    drawCoverImage(
      ctx,
      img2,
      width,
      height,
      transform.scale2,
      transform.offsetX2,
      transform.offsetY2,
      transform.alpha2
    );
  }

  applyAtmosphereAndVignette(ctx, width, height, progress, options.atmosphere, particles);
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ไม่สามารถโหลดภาพสำหรับสร้างวิดีโอได้'));
    img.src = src;
  });
}

export const VIDEO_MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4;codecs=avc1.42001f',
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
] as const;

export function selectPreferredVideoMimeType(
  isSupported: (mimeType: string) => boolean
): string {
  return VIDEO_MIME_CANDIDATES.find((type) => isSupported(type)) ?? '';
}

export function isMp4MimeType(mimeType: string): boolean {
  return mimeType.trim().toLowerCase().startsWith('video/mp4');
}

export function buildMp4DownloadFilename(
  aspectRatio: AspectRatio,
  durationSeconds: number
): string {
  return `gentermann-${aspectRatio.replace(':', 'x')}-${durationSeconds}s.mp4`;
}

export function getSupportedVideoMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  return selectPreferredVideoMimeType((type) => MediaRecorder.isTypeSupported(type));
}

async function hasMp4FtypSignature(blob: Blob): Promise<boolean> {
  if (blob.size < 12) return false;
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  return (
    header[4] === 0x66 &&
    header[5] === 0x74 &&
    header[6] === 0x79 &&
    header[7] === 0x70
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode video blob'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to encode video blob'));
    reader.readAsDataURL(blob);
  });
}

async function convertBlobToMp4OnServer(
  rawBlob: Blob,
  signal?: AbortSignal
): Promise<Blob> {
  const response = await studioFetch('/api/convert-to-mp4', {
    method: 'POST',
    headers: {
      'Content-Type': rawBlob.type || 'video/webm',
    },
    body: rawBlob,
    signal,
  });

  if (!response.ok) {
    throw new Error('ไม่สามารถแปลงไฟล์วิดีโอเป็น .mp4 ได้ กรุณาลองใหม่อีกครั้ง');
  }

  const mp4Buffer = await response.arrayBuffer();
  return new Blob([mp4Buffer], { type: 'video/mp4' });
}

async function muxVideoAndAudioToMp4OnServer(params: {
  rawBlob: Blob;
  videoMimeType: string;
  audioBase64: string;
  targetDurationSeconds: number;
  audioTempo: number;
  signal?: AbortSignal;
}): Promise<Blob> {
  const videoBase64 = await blobToBase64(params.rawBlob);
  const response = await studioFetch('/api/mux-mp4', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      videoBase64,
      videoMimeType: params.videoMimeType,
      audioBase64: params.audioBase64,
      targetDurationSeconds: params.targetDurationSeconds,
      audioTempo: params.audioTempo,
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    throw new Error('ไม่สามารถรวมเสียงพูดเข้าไฟล์ .mp4 ได้ กรุณาลองใหม่อีกครั้ง');
  }

  const mp4Buffer = await response.arrayBuffer();
  return new Blob([mp4Buffer], { type: 'video/mp4' });
}

async function analyzeAudioForVideoSync(
  audioBase64: string,
  targetDurationSeconds: number
): Promise<{ envelope: number[]; audioTempo: number }> {
  try {
    const clean = audioBase64.includes(',') ? audioBase64.split(',')[1] ?? '' : audioBase64;
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioCtx = new AudioCtx();
    try {
      const decoded = await audioCtx.decodeAudioData(bytes.buffer.slice(0));
      const channelData = decoded.getChannelData(0);
      const { envelope, audioTempo } = computeSpeechTempoAndEnvelope(
        channelData,
        decoded.sampleRate,
        targetDurationSeconds,
        30
      );
      return { envelope, audioTempo };
    } finally {
      await audioCtx.close().catch(() => {});
    }
  } catch {
    return { envelope: [], audioTempo: 1.0 };
  }
}

export interface RenderedVideoOutput {
  videoUrl: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number;
  width: number;
  height: number;
  spokenScriptTh?: string;
}

export async function renderAnimatedVideoBlob(params: {
  image1Url: string;
  image2Url?: string;
  reviewerImageUrl?: string;
  speechData?: {
    scriptTh: string;
    audioBase64: string;
    productBounds: ProductBounds;
    customReviewerPose?: CustomReviewerPose;
  };
  options: VideoRenderOptions;
  previewCanvas?: HTMLCanvasElement | null;
  onProgress?: (progress: number) => void;
  onStageChange?: (stageLabel: string) => void;
  signal?: AbortSignal;
}): Promise<RenderedVideoOutput> {
  const { width, height } = getVideoDimensions(params.options.aspectRatio);
  const img1 = await loadHtmlImage(params.image1Url);
  const img2 = params.image2Url ? await loadHtmlImage(params.image2Url) : null;
  const reviewerChoice = params.options.reviewer ?? 'none';
  const resolvedReviewerUrl =
    params.reviewerImageUrl ||
    (reviewerChoice !== 'none' ? REVIEWER_ASSET_PATHS[reviewerChoice] : undefined);
  const reviewerImg = resolvedReviewerUrl ? await loadHtmlImage(resolvedReviewerUrl) : null;

  let speechEnvelope: number[] | null = null;
  let audioTempo = 1.0;
  if (params.speechData?.audioBase64) {
    const sync = await analyzeAudioForVideoSync(
      params.speechData.audioBase64,
      params.options.durationSeconds
    );
    if (sync.envelope.length > 0) {
      speechEnvelope = sync.envelope;
    }
    audioTempo = sync.audioTempo;
  }

  let preparedProduct1: PreparedProductCutout | null = null;
  let preparedProduct2: PreparedProductCutout | null = null;
  let preparedHandMask: PreparedHandMask | null = null;
  let rigPreset: ReviewerRigPreset | null = null;

  if (reviewerImg && reviewerChoice !== 'none') {
    rigPreset = getReviewerRigPreset(
      reviewerChoice,
      params.speechData?.customReviewerPose
    );
    preparedProduct1 = extractProductCutout(img1, params.speechData?.productBounds);
    preparedProduct2 = img2
      ? extractProductCutout(img2, params.speechData?.productBounds)
      : null;
    preparedHandMask = extractHandGripMask(reviewerImg, rigPreset);
  }

  const canvas = params.previewCanvas ?? document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('เบราว์เซอร์ไม่รองรับ Canvas 2D สำหรับเรนเดอร์วิดีโอ');
  }

  const mimeType = getSupportedVideoMimeType();
  if (!mimeType || typeof canvas.captureStream !== 'function') {
    throw new Error('เบราว์เซอร์นี้ไม่รองรับการบันทึกวิดีโอ MediaRecorder');
  }

  const particles = generateDeterministicParticles(32);
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 3_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const durationMs = Math.max(1000, params.options.durationSeconds * 1000);

  const drawAtProgress = (progress: number) => {
    if (
      reviewerImg &&
      rigPreset &&
      preparedProduct1 &&
      preparedHandMask &&
      reviewerChoice !== 'none'
    ) {
      renderTalkingReviewerFrame(
        ctx,
        width,
        height,
        progress,
        reviewerImg,
        preparedProduct1,
        preparedProduct2,
        preparedHandMask,
        rigPreset,
        params.options,
        particles,
        speechEnvelope,
        params.options.durationSeconds,
        params.speechData?.scriptTh
      );
    } else {
      renderVideoFrame(ctx, width, height, progress, img1, img2, params.options, particles);
    }
  };

  params.onStageChange?.(
    reviewerChoice !== 'none'
      ? 'กำลังเรนเดอร์ภาพผู้รีวิวถือสินค้าและพูดอธิบาย...'
      : 'กำลังเรนเดอร์วิดีโอแบบเรียลไทม์...'
  );

  return new Promise<RenderedVideoOutput>((resolve, reject) => {
    let rafId = 0;
    let settled = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      for (const track of stream.getTracks()) {
        track.stop();
      }
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      reject(new Error('ABORTED'));
    };

    if (params.signal) {
      if (params.signal.aborted) {
        handleAbort();
        return;
      }
      params.signal.addEventListener('abort', handleAbort, { once: true });
    }

    recorder.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('เกิดข้อผิดพลาดระหว่างบันทึกไฟล์วิดีโอ'));
    };

    recorder.onstop = async () => {
      if (settled) return;
      cleanup();
      try {
        const rawBlob = new Blob(chunks, { type: mimeType });
        let finalBlob: Blob;

        if (params.speechData?.audioBase64) {
          params.onStageChange?.('กำลังรวมเสียงพูดอธิบายเข้าไฟล์ .mp4...');
          finalBlob = await muxVideoAndAudioToMp4OnServer({
            rawBlob,
            videoMimeType: mimeType,
            audioBase64: params.speechData.audioBase64,
            targetDurationSeconds: params.options.durationSeconds,
            audioTempo,
            signal: params.signal,
          });
        } else {
          const isNativeMp4 =
            isMp4MimeType(mimeType) && (await hasMp4FtypSignature(rawBlob));
          finalBlob = isNativeMp4
            ? new Blob([rawBlob], { type: 'video/mp4' })
            : await convertBlobToMp4OnServer(rawBlob, params.signal);
        }

        if (settled) return;
        settled = true;
        const videoUrl = URL.createObjectURL(finalBlob);
        resolve({
          videoUrl,
          mimeType: 'video/mp4',
          sizeBytes: finalBlob.size,
          durationSeconds: params.options.durationSeconds,
          width,
          height,
          spokenScriptTh: params.speechData?.scriptTh,
        });
      } catch (err: unknown) {
        if (settled) return;
        settled = true;
        if (err instanceof Error && err.name === 'AbortError') {
          reject(new Error('ABORTED'));
          return;
        }
        reject(
          err instanceof Error
            ? err
            : new Error('ไม่สามารถสร้างไฟล์วิดีโอ .mp4 ได้ กรุณาลองใหม่อีกครั้ง')
        );
      }
    };

    drawAtProgress(0);
    recorder.start(250);

    const startTime = performance.now();
    const tick = (now: number) => {
      if (settled) return;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      drawAtProgress(progress);
      params.onProgress?.(progress);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
      }
    };

    rafId = requestAnimationFrame(tick);
  });
}
