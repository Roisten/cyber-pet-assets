import { effectScope, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMuyu } from '@/composables/useMuyu';

describe('useMuyu', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('increments 1:1 on knock and persists to cyber-pet:gongde', () => {
    const scope = effectScope();
    scope.run(() => {
      const muyu = useMuyu();
      expect(muyu.count.value).toBe(0);

      for (let i = 0; i < 5; i++) {
        muyu.knock({ x: 200, y: 320 });
      }
      expect(muyu.count.value).toBe(5);
      expect(muyu.sessionCount.value).toBe(5);
      expect(muyu.combo.value).toBe(5);
      expect(window.localStorage.getItem('cyber-pet:gongde')).toBe('5');

      // Combo resets after 1500ms of inactivity
      vi.advanceTimersByTime(1600);
      expect(muyu.combo.value).toBe(0);
    });
    scope.stop();
  });

  it('migrates legacy gongde key and safely handles corrupted values', () => {
    window.localStorage.setItem('gongde', '42');
    const scope1 = effectScope();
    scope1.run(() => {
      const m1 = useMuyu();
      expect(m1.count.value).toBe(42);
      expect(window.localStorage.getItem('cyber-pet:gongde')).toBe('42');
    });
    scope1.stop();

    window.localStorage.clear();
    window.localStorage.setItem('cyber-pet:gongde', 'not-a-number');
    window.localStorage.setItem('gongde', '-99');
    const scope2 = effectScope();
    scope2.run(() => {
      const m2 = useMuyu();
      expect(m2.count.value).toBe(0);
    });
    scope2.stop();
  });

  it('runs auto-knock, pauses when hidden, and turns off when leaving muyu mode', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const isActive = ref(true);
      const isVisible = ref(true);
      const muyu = useMuyu({ isActive, isVisible });

      muyu.setAutoSpeed(450);
      muyu.setAutoEnabled(true);

      vi.advanceTimersByTime(1350);
      expect(muyu.count.value).toBe(3);

      // Hidden pauses auto-knock
      isVisible.value = false;
      await Promise.resolve();
      vi.advanceTimersByTime(5000);
      expect(muyu.count.value).toBe(3);

      // Visible resumes auto-knock
      isVisible.value = true;
      await Promise.resolve();
      vi.advanceTimersByTime(900);
      expect(muyu.count.value).toBe(5);

      // Leaving muyu disables auto-knock
      isActive.value = false;
      await Promise.resolve();
      expect(muyu.autoEnabled.value).toBe(false);
      vi.advanceTimersByTime(3000);
      expect(muyu.count.value).toBe(5);
    });
    scope.stop();
  });
});
