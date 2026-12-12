import type { BreatheFrame, BreathePhase, BreathePreset } from '@/types/pet';

export interface BreatheTiming {
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  label: string;
}

export const BREATHE_PRESETS: Record<BreathePreset, BreatheTiming> = {
  '4-6': {
    inhaleSec: 4,
    holdSec: 0,
    exhaleSec: 6,
    label: '4-6 深呼吸',
  },
  '4-7-8': {
    inhaleSec: 4,
    holdSec: 7,
    exhaleSec: 8,
    label: '4-7-8 助眠',
  },
};

export function sineEaseInOut(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 0.5 - 0.5 * Math.cos(Math.PI * clamped);
}

/**
 * 依据 docs/USAGE.md 公式计算同一时钟下的光环与人物呼吸参数：
 * - 光环：scale = 0.82 + 0.38k, opacity = 0.45 + 0.55k, brightness = 0.8 + 0.7k
 * - 人物：translateY = -18k px, scale = 1 + 0.025k, brightness = 1 + 0.08k
 */
export function computeBreatheFrame(
  elapsedMs: number,
  preset: BreathePreset
): BreatheFrame {
  const { inhaleSec, holdSec, exhaleSec } = BREATHE_PRESETS[preset];
  const totalSec = inhaleSec + holdSec + exhaleSec;
  const safeElapsedMs = Math.max(0, elapsedMs);
  const elapsedSec = safeElapsedMs / 1000;
  const cycleCount = Math.floor(elapsedSec / totalSec);
  const t = elapsedSec % totalSec;

  let k: number;
  let phase: BreathePhase;
  let label: '吸气' | '屏息' | '呼气';
  let remain: number;
  let phaseProgress: number;

  if (t < inhaleSec) {
    phase = 'inhale';
    label = '吸气';
    phaseProgress = t / inhaleSec;
    k = sineEaseInOut(phaseProgress);
    remain = inhaleSec - t;
  } else if (holdSec > 0 && t < inhaleSec + holdSec) {
    phase = 'hold';
    label = '屏息';
    phaseProgress = (t - inhaleSec) / holdSec;
    k = 1;
    remain = inhaleSec + holdSec - t;
  } else {
    phase = 'exhale';
    label = '呼气';
    const exhaleElapsed = t - inhaleSec - holdSec;
    phaseProgress = exhaleElapsed / exhaleSec;
    k = 1 - sineEaseInOut(phaseProgress);
    remain = totalSec - t;
  }

  return {
    k,
    phase,
    label,
    remainSeconds: Math.max(1, Math.ceil(remain)),
    phaseProgress: Math.min(1, Math.max(0, phaseProgress)),
    cycleCount,
    haloScale: 0.82 + 0.38 * k,
    haloOpacity: 0.45 + 0.55 * k,
    haloBrightness: 0.8 + 0.7 * k,
    bodyTranslateY: -18 * k,
    bodyScale: 1 + 0.025 * k,
    bodyBrightness: 1 + 0.08 * k,
    shadowScale: 1 - 0.14 * k,
  };
}
