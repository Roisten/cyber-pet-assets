import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANGRY_DURATION_MS,
  DIZZY_DURATION_MS,
  IDLE_SLEEP_TIMEOUT_MS,
  usePetStateMachine,
} from '@/composables/usePetStateMachine';

describe('usePetStateMachine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-12T10:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts in idle, handles single tap poke, and restores idle on one-shot completion', () => {
    const scope = effectScope();
    scope.run(() => {
      const m = usePetStateMachine();
      expect(m.state.value).toBe('idle');
      expect(m.mode.value).toBe('sprite');

      m.onTap(200, 250);
      expect(m.state.value).toBe('poke');
      expect(m.quoteVisible.value).toBe(true);
      expect(m.activeQuote.value?.text.length).toBeGreaterThan(0);

      m.onOneShotComplete('poke');
      expect(m.state.value).toBe('idle');
    });
    scope.stop();
  });

  it('preserves hype/sad mood after poke completes', () => {
    const scope = effectScope();
    scope.run(() => {
      const m = usePetStateMachine();
      m.selectMode('hype');
      expect(m.state.value).toBe('hype');

      m.onTap(180, 220);
      expect(m.state.value).toBe('poke');
      m.onOneShotComplete('poke');
      expect(m.state.value).toBe('hype');

      m.selectMode('sad');
      m.onTap(180, 220);
      expect(m.state.value).toBe('poke');
      m.onOneShotComplete('poke');
      expect(m.state.value).toBe('sad');
    });
    scope.stop();
  });

  it('triggers angry on >=5 pokes within 3 seconds and does not trigger if spaced over >3s', () => {
    const scope = effectScope();
    scope.run(() => {
      const m = usePetStateMachine();

      // 4 pokes within 2s, then wait 3.5s -> window resets
      for (let i = 0; i < 4; i++) {
        m.onTap(200, 250);
        vi.advanceTimersByTime(300);
      }
      expect(m.state.value).toBe('poke');
      vi.advanceTimersByTime(3500);
      expect(m.state.value).toBe('idle');

      // Rapid 5 pokes within 3s -> angry
      for (let i = 0; i < 5; i++) {
        m.onTap(200, 250);
        vi.advanceTimersByTime(250);
      }
      expect(m.state.value).toBe('angry');
      expect(m.isShaking.value).toBe(true);

      vi.advanceTimersByTime(ANGRY_DURATION_MS + 50);
      expect(m.state.value).toBe('idle');
    });
    scope.stop();
  });

  it('handles long-press pat and fast-drag dizzy transitions', () => {
    const scope = effectScope();
    scope.run(() => {
      const m = usePetStateMachine();
      m.onLongPress(210, 160);
      expect(m.state.value).toBe('pat');
      m.onOneShotComplete('pat');
      expect(m.state.value).toBe('idle');

      m.onFastDrag(210, 210);
      expect(m.state.value).toBe('dizzy');
      vi.advanceTimersByTime(DIZZY_DURATION_MS + 50);
      expect(m.state.value).toBe('idle');
    });
    scope.stop();
  });

  it('enters sleep after 30s idle and wakes on tap', () => {
    const scope = effectScope();
    scope.run(() => {
      const m = usePetStateMachine();
      vi.advanceTimersByTime(IDLE_SLEEP_TIMEOUT_MS - 100);
      expect(m.state.value).toBe('idle');

      vi.advanceTimersByTime(150);
      expect(m.state.value).toBe('sleep');

      m.onTap(200, 240);
      expect(m.state.value).toBe('poke');
      expect(m.activeQuote.value?.states).toContain('wakeup');
      m.onOneShotComplete('poke');
      expect(m.state.value).toBe('idle');
    });
    scope.stop();
  });

  it('regression: switching from poke into muyu/breathe cancels pending return timers', () => {
    const scope = effectScope();
    scope.run(() => {
      const m = usePetStateMachine();
      m.onTap(200, 250);
      expect(m.state.value).toBe('poke');

      // Immediately enter muyu mode while poke is playing
      m.selectMode('muyu');
      expect(m.state.value).toBe('muyu');
      expect(m.mode.value).toBe('muyu');

      // Advance well past poke duration & idle sleep timeout; must remain in muyu
      vi.advanceTimersByTime(45_000);
      expect(m.state.value).toBe('muyu');

      // Same check for breathe mode after pat
      m.selectMode('idle');
      m.onLongPress(200, 180);
      expect(m.state.value).toBe('pat');
      m.selectMode('breathe');
      vi.advanceTimersByTime(45_000);
      expect(m.state.value).toBe('breathe');
    });
    scope.stop();
  });

  it('pauses idle sleep countdown when page becomes hidden and resumes when visible', () => {
    const scope = effectScope();
    scope.run(() => {
      const isVisible = ref(true);
      const m = usePetStateMachine({ isVisible });

      vi.advanceTimersByTime(20_000);
      expect(m.state.value).toBe('idle');

      // Hide page for 60s -> must NOT go to sleep while hidden
      isVisible.value = false;
      vi.advanceTimersByTime(60_000);
      expect(m.state.value).toBe('idle');

      // Resume -> remaining ~10s runs out
      isVisible.value = true;
      vi.advanceTimersByTime(9_000);
      expect(m.state.value).toBe('idle');
      vi.advanceTimersByTime(1_500);
      expect(m.state.value).toBe('sleep');
    });
    scope.stop();
  });
});
