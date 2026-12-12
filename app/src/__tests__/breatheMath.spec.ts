import { describe, expect, it } from 'vitest';
import { computeBreatheFrame } from '@/utils/breatheMath';

describe('breatheMath', () => {
  it('computes 4-6 inhale and exhale peaks and troughs accurately', () => {
    const start = computeBreatheFrame(0, '4-6');
    expect(start.phase).toBe('inhale');
    expect(start.label).toBe('吸气');
    expect(start.k).toBeCloseTo(0, 6);
    expect(start.haloScale).toBeCloseTo(0.82, 6);
    expect(start.haloOpacity).toBeCloseTo(0.45, 6);
    expect(start.haloBrightness).toBeCloseTo(0.8, 6);
    expect(start.bodyTranslateY).toBeCloseTo(0, 6);
    expect(start.bodyScale).toBeCloseTo(1, 6);
    expect(start.remainSeconds).toBe(4);

    // Peak at end of 4s inhale
    const peak = computeBreatheFrame(4000, '4-6');
    expect(peak.phase).toBe('exhale');
    expect(peak.label).toBe('呼气');
    expect(peak.k).toBeCloseTo(1, 6);
    expect(peak.haloScale).toBeCloseTo(1.2, 6);
    expect(peak.haloOpacity).toBeCloseTo(1, 6);
    expect(peak.haloBrightness).toBeCloseTo(1.5, 6);
    expect(peak.bodyTranslateY).toBeCloseTo(-18, 6);
    expect(peak.bodyScale).toBeCloseTo(1.025, 6);
    expect(peak.remainSeconds).toBe(6);

    // Mid-inhale at 2s => k = 0.5
    const midInhale = computeBreatheFrame(2000, '4-6');
    expect(midInhale.k).toBeCloseTo(0.5, 6);
    expect(midInhale.haloScale).toBeCloseTo(1.01, 6);
    expect(midInhale.remainSeconds).toBe(2);

    // Second cycle starts at 10s
    const cycle2 = computeBreatheFrame(10_000, '4-6');
    expect(cycle2.cycleCount).toBe(1);
    expect(cycle2.phase).toBe('inhale');
    expect(cycle2.k).toBeCloseTo(0, 6);
  });

  it('supports 4-7-8 breathing including full hold phase at k=1', () => {
    // 4s inhale + 3.5s into 7s hold => elapsed = 7500ms
    const holdFrame = computeBreatheFrame(7500, '4-7-8');
    expect(holdFrame.phase).toBe('hold');
    expect(holdFrame.label).toBe('屏息');
    expect(holdFrame.k).toBe(1);
    expect(holdFrame.haloScale).toBeCloseTo(1.2, 6);
    expect(holdFrame.bodyTranslateY).toBeCloseTo(-18, 6);
    expect(holdFrame.remainSeconds).toBe(4); // ceil(11 - 7.5) = 4

    // Exhale half-way: 4 + 7 + 4 = 15s
    const exhaleMid = computeBreatheFrame(15_000, '4-7-8');
    expect(exhaleMid.phase).toBe('exhale');
    expect(exhaleMid.label).toBe('呼气');
    expect(exhaleMid.k).toBeCloseTo(0.5, 6);
    expect(exhaleMid.remainSeconds).toBe(4);

    // End of first 19s cycle
    const cycle2 = computeBreatheFrame(19_000, '4-7-8');
    expect(cycle2.cycleCount).toBe(1);
    expect(cycle2.phase).toBe('inhale');
  });
});
