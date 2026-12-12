import { onScopeDispose, ref, watch, type Ref } from 'vue';
import { audioEngine } from '@/services/audioEngine';
import type { AutoKnockSpeed, MuyuTextMode, ParticleSpriteName } from '@/types/pet';

const STORAGE_KEY = 'cyber-pet:gongde';
const LEGACY_STORAGE_KEY = 'gongde';
const COMBO_RESET_MS = 1500;

export interface MuyuKnockEvent {
  count: number;
  sessionCount: number;
  combo: number;
  sprite: ParticleSpriteName;
  x: number;
  y: number;
}

export interface UseMuyuOptions {
  isActive?: Ref<boolean>;
  isVisible?: Ref<boolean>;
  onAutoKnock?: (event: MuyuKnockEvent) => void;
}

function parseNonNegativeInt(raw: string | null): number | null {
  if (raw === null) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function loadInitialCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const primary = parseNonNegativeInt(window.localStorage.getItem(STORAGE_KEY));
    if (primary !== null) return primary;

    const legacy = parseNonNegativeInt(window.localStorage.getItem(LEGACY_STORAGE_KEY));
    if (legacy !== null) {
      window.localStorage.setItem(STORAGE_KEY, String(legacy));
      return legacy;
    }
    return 0;
  } catch {
    return 0;
  }
}

function saveCount(value: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Ignore storage write errors
  }
}

export function useMuyu(options: UseMuyuOptions = {}) {
  const count = ref<number>(loadInitialCount());
  const sessionCount = ref<number>(0);
  const combo = ref<number>(0);
  const autoEnabled = ref<boolean>(false);
  const autoIntervalMs = ref<AutoKnockSpeed>(750);
  const textMode = ref<MuyuTextMode>('gongde');
  const knockPulse = ref<number>(0);

  let comboTimer: ReturnType<typeof setTimeout> | null = null;
  let autoTimer: ReturnType<typeof setInterval> | null = null;

  function resolveSprite(nextCount: number): ParticleSpriteName {
    if (textMode.value === 'huiben') return 'huiben';
    if (textMode.value === 'mixed') {
      return nextCount % 2 === 0 ? 'huiben' : 'gongde';
    }
    return 'gongde';
  }

  function clearAutoTimer(): void {
    if (autoTimer !== null) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function clearComboTimer(): void {
    if (comboTimer !== null) {
      clearTimeout(comboTimer);
      comboTimer = null;
    }
  }

  function syncAutoInterval(): void {
    clearAutoTimer();
    const activeOk = options.isActive ? options.isActive.value : true;
    const visibleOk = options.isVisible ? options.isVisible.value : true;

    if (!autoEnabled.value || !activeOk || !visibleOk) {
      return;
    }

    autoTimer = setInterval(() => {
      const event = knock();
      options.onAutoKnock?.(event);
    }, autoIntervalMs.value);
  }

  function knock(point?: { x: number; y: number }): MuyuKnockEvent {
    count.value += 1;
    sessionCount.value += 1;
    combo.value += 1;
    knockPulse.value += 1;

    saveCount(count.value);
    audioEngine.playSfx('muyu-knock');

    clearComboTimer();
    comboTimer = setTimeout(() => {
      combo.value = 0;
      comboTimer = null;
    }, COMBO_RESET_MS);

    return {
      count: count.value,
      sessionCount: sessionCount.value,
      combo: combo.value,
      sprite: resolveSprite(count.value),
      x: point?.x ?? 210,
      y: point?.y ?? 350,
    };
  }

  function setAutoEnabled(enabled: boolean): void {
    autoEnabled.value = enabled;
    syncAutoInterval();
  }

  function toggleAuto(): boolean {
    setAutoEnabled(!autoEnabled.value);
    return autoEnabled.value;
  }

  function setAutoSpeed(speedMs: AutoKnockSpeed): void {
    autoIntervalMs.value = speedMs;
    if (autoEnabled.value) {
      syncAutoInterval();
    }
  }

  function setTextMode(mode: MuyuTextMode): void {
    textMode.value = mode;
  }

  function resetCount(): void {
    count.value = 0;
    sessionCount.value = 0;
    combo.value = 0;
    clearComboTimer();
    saveCount(0);
  }

  if (options.isActive) {
    watch(
      options.isActive,
      (active) => {
        if (!active && autoEnabled.value) {
          autoEnabled.value = false;
        }
        syncAutoInterval();
      },
      { flush: 'sync' }
    );
  }

  if (options.isVisible) {
    watch(
      options.isVisible,
      () => {
        syncAutoInterval();
      },
      { flush: 'sync' }
    );
  }

  onScopeDispose(() => {
    clearAutoTimer();
    clearComboTimer();
  });

  return {
    count,
    sessionCount,
    combo,
    autoEnabled,
    autoIntervalMs,
    textMode,
    knockPulse,
    knock,
    setAutoEnabled,
    toggleAuto,
    setAutoSpeed,
    setTextMode,
    resetCount,
  };
}
