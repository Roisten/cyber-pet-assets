import { computed, onScopeDispose, ref, watch, type Ref } from 'vue';
import { SPRITE_STATE_META } from '@/data/petStates';
import { pickQuote } from '@/data/quotes';
import { audioEngine } from '@/services/audioEngine';
import type {
  ParticleSpriteName,
  PetState,
  QuoteCategory,
  QuoteItem,
  RenderMode,
  SpriteState,
} from '@/types/pet';
import type { SpawnParticleOptions } from './useParticles';

export const IDLE_SLEEP_TIMEOUT_MS = 30_000;
export const POKE_WINDOW_MS = 3_000;
export const POKE_ANGRY_THRESHOLD = 5;
export const ANGRY_DURATION_MS = 4_200;
export const DIZZY_DURATION_MS = 2_800;
export const BUBBLE_DURATION_MS = 3_200;

type LoopMoodState = 'idle' | 'hype' | 'sad';

export interface ParticleBridge {
  spawn: (
    sprite: ParticleSpriteName,
    x: number,
    y: number,
    options?: SpawnParticleOptions
  ) => number;
  burst: (
    sprites: ParticleSpriteName[],
    x: number,
    y: number,
    count?: number,
    spreadPx?: number
  ) => void;
}

export interface UsePetStateMachineOptions {
  isVisible?: Ref<boolean>;
  particles?: ParticleBridge;
  stageSize?: { width: number; height: number };
}

export function usePetStateMachine(options: UsePetStateMachineOptions = {}) {
  const isVisible = options.isVisible ?? ref(true);
  const stageSize = options.stageSize ?? { width: 420, height: 560 };

  const state = ref<PetState>('idle');
  const mode = computed<RenderMode>(() => {
    if (state.value === 'breathe') return 'breathe';
    if (state.value === 'muyu') return 'muyu';
    return 'sprite';
  });

  const returnLoopState = ref<LoopMoodState>('idle');
  const activeQuote = ref<QuoteItem | null>(null);
  const quoteVisible = ref<boolean>(false);
  const isVoicePlaying = ref<boolean>(false);
  const isShaking = ref<boolean>(false);
  const replayToken = ref<number>(0);

  const pokeTimestamps = ref<number[]>([]);
  const pokeHeat = computed(() => pokeTimestamps.value.length);

  let lastQuoteId: string | undefined;

  // Timer handles and pause tracking
  let idleSleepTimer: ReturnType<typeof setTimeout> | null = null;
  let idleSleepDeadline = 0;
  let idleSleepRemainingMs = 0;

  let returnTimer: ReturnType<typeof setTimeout> | null = null;
  let returnDeadline = 0;
  let returnRemainingMs = 0;
  let returnTargetState: LoopMoodState = 'idle';

  let ambientTimer: ReturnType<typeof setInterval> | null = null;
  let bubbleTimer: ReturnType<typeof setTimeout> | null = null;
  let shakeTimer: ReturnType<typeof setTimeout> | null = null;

  function clearIdleSleepTimer(): void {
    if (idleSleepTimer !== null) {
      clearTimeout(idleSleepTimer);
      idleSleepTimer = null;
    }
    idleSleepDeadline = 0;
    idleSleepRemainingMs = 0;
  }

  function clearReturnTimer(): void {
    if (returnTimer !== null) {
      clearTimeout(returnTimer);
      returnTimer = null;
    }
    returnDeadline = 0;
    returnRemainingMs = 0;
  }

  function clearAmbientTimer(): void {
    if (ambientTimer !== null) {
      clearInterval(ambientTimer);
      ambientTimer = null;
    }
  }

  function clearAllStateTimers(): void {
    clearIdleSleepTimer();
    clearReturnTimer();
    clearAmbientTimer();
  }

  function scheduleIdleSleep(durationMs = IDLE_SLEEP_TIMEOUT_MS): void {
    clearIdleSleepTimer();
    if (state.value !== 'idle') return;
    if (!isVisible.value) {
      idleSleepRemainingMs = durationMs;
      return;
    }

    idleSleepDeadline = Date.now() + durationMs;
    idleSleepTimer = setTimeout(() => {
      idleSleepTimer = null;
      idleSleepDeadline = 0;
      if (state.value === 'idle') {
        enterSleep();
      }
    }, durationMs);
  }

  function scheduleAutoReturn(target: LoopMoodState, durationMs: number): void {
    clearReturnTimer();
    returnTargetState = target;
    if (!isVisible.value) {
      returnRemainingMs = durationMs;
      return;
    }

    returnDeadline = Date.now() + durationMs;
    returnTimer = setTimeout(() => {
      returnTimer = null;
      returnDeadline = 0;
      transitionToLoop(returnTargetState);
    }, durationMs);
  }

  function showQuote(category: QuoteCategory, durationMs = BUBBLE_DURATION_MS): void {
    const picked = pickQuote(category, lastQuoteId);
    lastQuoteId = picked.id;
    activeQuote.value = picked;
    quoteVisible.value = true;

    if (bubbleTimer !== null) {
      clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }

    if (picked.audio) {
      audioEngine.playVoice(picked.audio, (playing) => {
        isVoicePlaying.value = playing;
      });
    } else {
      audioEngine.stopVoice();
      isVoicePlaying.value = false;
    }

    bubbleTimer = setTimeout(() => {
      quoteVisible.value = false;
      bubbleTimer = null;
    }, durationMs);
  }

  function hideQuote(): void {
    if (bubbleTimer !== null) {
      clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }
    quoteVisible.value = false;
  }

  function triggerShake(durationMs = 520): void {
    isShaking.value = true;
    if (shakeTimer !== null) {
      clearTimeout(shakeTimer);
    }
    shakeTimer = setTimeout(() => {
      isShaking.value = false;
      shakeTimer = null;
    }, durationMs);
  }

  function emitAmbientParticle(forState: PetState): void {
    const p = options.particles;
    if (!p || !isVisible.value) return;

    const w = stageSize.width;
    const h = stageSize.height;
    const randX = (minRatio: number, maxRatio: number) =>
      Math.round(w * (minRatio + Math.random() * (maxRatio - minRatio)));

    switch (forState) {
      case 'hype':
        p.spawn(
          Math.random() > 0.5 ? 'star-pink' : 'star-cyan',
          randX(0.18, 0.82),
          h * (0.28 + Math.random() * 0.3),
          { size: 48, motion: 'drift', durationMs: 1100 }
        );
        break;
      case 'sad':
        p.spawn(
          Math.random() > 0.35 ? 'sweat' : 'beitao',
          randX(0.24, 0.76),
          h * 0.34,
          { size: 68, motion: 'float', durationMs: 1100 }
        );
        break;
      case 'sleep':
        p.spawn('zzz', randX(0.54, 0.72), h * 0.25, {
          size: 62,
          motion: 'drift',
          driftX: 18,
          durationMs: 1300,
        });
        break;
      case 'angry':
        p.spawn(
          Math.random() > 0.35 ? 'anger' : 'exclaim',
          randX(0.28, 0.72),
          h * 0.24,
          { size: 58, motion: 'burst', durationMs: 850 }
        );
        break;
      case 'dizzy':
        p.spawn('star-gold', randX(0.28, 0.72), h * 0.22, {
          size: 48,
          motion: 'drift',
          durationMs: 950,
        });
        break;
      default:
        break;
    }
  }

  function syncAmbientLoop(): void {
    clearAmbientTimer();
    if (!isVisible.value) return;

    const intervalByState: Partial<Record<PetState, number>> = {
      hype: 1800,
      sad: 2400,
      sleep: 2200,
      angry: 1100,
      dizzy: 1300,
    };

    const interval = intervalByState[state.value];
    if (!interval) return;

    const current = state.value;
    ambientTimer = setInterval(() => {
      if (state.value === current && isVisible.value) {
        emitAmbientParticle(current);
      }
    }, interval);
  }

  function transitionToLoop(target: LoopMoodState): void {
    clearAllStateTimers();
    state.value = target;
    returnLoopState.value = target;
    if (target === 'idle') {
      scheduleIdleSleep();
    }
    syncAmbientLoop();
  }

  function enterSleep(): void {
    clearAllStateTimers();
    pokeTimestamps.value = [];
    returnLoopState.value = 'idle';
    state.value = 'sleep';
    audioEngine.playSfx('snore');
    emitAmbientParticle('sleep');
    syncAmbientLoop();
  }

  function selectMode(target: 'idle' | 'hype' | 'sad' | 'breathe' | 'muyu'): void {
    clearAllStateTimers();
    pokeTimestamps.value = [];

    if (target === 'idle' || target === 'hype' || target === 'sad') {
      returnLoopState.value = target;
    } else {
      returnLoopState.value = 'idle';
    }

    state.value = target;

    if (target === 'idle') {
      scheduleIdleSleep();
      syncAmbientLoop();
      return;
    }

    if (target === 'hype') {
      audioEngine.playSfx('sparkle');
      options.particles?.burst(
        ['star-pink', 'star-cyan', 'zhangting'],
        stageSize.width * 0.5,
        stageSize.height * 0.36,
        5,
        70
      );
      showQuote('hype');
      syncAmbientLoop();
      return;
    }

    if (target === 'sad') {
      audioEngine.playSfx('descend');
      options.particles?.spawn('beitao', stageSize.width * 0.5, stageSize.height * 0.34, {
        size: 110,
        motion: 'float',
      });
      showQuote('sad');
      syncAmbientLoop();
      return;
    }

    if (target === 'breathe') {
      showQuote('breathe', 2600);
      return;
    }

    if (target === 'muyu') {
      hideQuote();
    }
  }

  function enterOneShot(
    oneShotState: 'poke' | 'pat',
    fallbackRestore: LoopMoodState
  ): void {
    clearAllStateTimers();
    returnLoopState.value = fallbackRestore;
    state.value = oneShotState;
    replayToken.value += 1;

    // Failsafe timeout in case fallback renderer cannot emit end event precisely
    const failsafeMs = SPRITE_STATE_META[oneShotState].durationMs + 220;
    scheduleAutoReturn(fallbackRestore, failsafeMs);
  }

  function onTap(x = stageSize.width * 0.5, y = stageSize.height * 0.45): void {
    if (mode.value !== 'sprite') return;

    // Wake up from sleep
    if (state.value === 'sleep') {
      pokeTimestamps.value = [];
      enterOneShot('poke', 'idle');
      audioEngine.playSfx('pop');
      options.particles?.spawn('exclaim', x, y - 48, { size: 54, motion: 'burst' });
      showQuote('wakeup');
      return;
    }

    // Track 3-second sliding window for rapid pokes -> angry
    const now = Date.now();
    const recent = pokeTimestamps.value.filter((ts) => now - ts <= POKE_WINDOW_MS);
    recent.push(now);
    pokeTimestamps.value = recent;

    if (recent.length >= POKE_ANGRY_THRESHOLD) {
      pokeTimestamps.value = [];
      clearAllStateTimers();
      returnLoopState.value = 'idle';
      state.value = 'angry';
      triggerShake(520);
      audioEngine.playSfx('boing');
      options.particles?.burst(['anger', 'exclaim'], x, y - 55, 4, 52);
      showQuote('angry');
      scheduleAutoReturn('idle', ANGRY_DURATION_MS);
      syncAmbientLoop();
      return;
    }

    // Allow refreshing poke when in idle, hype, sad, or already poking
    if (
      state.value === 'idle' ||
      state.value === 'hype' ||
      state.value === 'sad' ||
      state.value === 'poke'
    ) {
      const preservedMood: LoopMoodState =
        state.value === 'hype' || state.value === 'sad'
          ? state.value
          : state.value === 'poke'
            ? returnLoopState.value
            : 'idle';

      enterOneShot('poke', preservedMood);
      audioEngine.playSfx('boing');
      options.particles?.spawn(
        Math.random() > 0.35 ? 'question' : 'star-cyan',
        x,
        y - 44,
        { size: 58, motion: 'burst' }
      );
      const quoteCategory: QuoteCategory =
        preservedMood === 'hype' || preservedMood === 'sad' ? preservedMood : 'poke';
      showQuote(quoteCategory);
    }
  }

  function onLongPress(x = stageSize.width * 0.5, y = stageSize.height * 0.32): void {
    if (mode.value !== 'sprite') return;
    pokeTimestamps.value = [];

    const preservedMood: LoopMoodState =
      state.value === 'hype' || state.value === 'sad'
        ? state.value
        : state.value === 'poke' || state.value === 'pat'
          ? returnLoopState.value
          : 'idle';

    enterOneShot('pat', preservedMood);
    audioEngine.playSfx('pop');
    options.particles?.burst(['heart', 'star-pink'], x, y - 24, 4, 48);
    showQuote('pat');
  }

  function onFastDrag(x = stageSize.width * 0.5, y = stageSize.height * 0.32): void {
    if (mode.value !== 'sprite') return;
    pokeTimestamps.value = [];
    clearAllStateTimers();
    returnLoopState.value = 'idle';
    state.value = 'dizzy';
    audioEngine.playSfx('boing');
    options.particles?.burst(['star-gold', 'sweat'], x, y - 28, 4, 56);
    showQuote('dizzy');
    scheduleAutoReturn('idle', DIZZY_DURATION_MS);
    syncAmbientLoop();
  }

  function onOneShotComplete(finishedState: SpriteState): void {
    if (SPRITE_STATE_META[finishedState].loop) return;
    if (state.value !== finishedState) return;
    transitionToLoop(returnLoopState.value);
  }

  function notifyMuyuMilestone(count: number): void {
    if (state.value !== 'muyu') return;
    if (count > 0 && count % 10 === 0) {
      showQuote('muyu', 2400);
    }
  }

  function pauseTimers(): void {
    if (idleSleepTimer !== null) {
      idleSleepRemainingMs = Math.max(0, idleSleepDeadline - Date.now());
      clearTimeout(idleSleepTimer);
      idleSleepTimer = null;
    }
    if (returnTimer !== null) {
      returnRemainingMs = Math.max(0, returnDeadline - Date.now());
      clearTimeout(returnTimer);
      returnTimer = null;
    }
    clearAmbientTimer();
  }

  function resumeTimers(): void {
    if (state.value === 'idle') {
      const nextMs =
        idleSleepRemainingMs > 0 ? idleSleepRemainingMs : IDLE_SLEEP_TIMEOUT_MS;
      scheduleIdleSleep(nextMs);
    } else if (returnRemainingMs > 0) {
      scheduleAutoReturn(returnTargetState, returnRemainingMs);
    }
    syncAmbientLoop();
  }

  watch(
    isVisible,
    (visible) => {
      if (visible) {
        resumeTimers();
      } else {
        pauseTimers();
      }
    },
    { flush: 'sync' }
  );

  // Start initial idle timer
  scheduleIdleSleep();

  onScopeDispose(() => {
    clearAllStateTimers();
    if (bubbleTimer !== null) clearTimeout(bubbleTimer);
    if (shakeTimer !== null) clearTimeout(shakeTimer);
  });

  return {
    state,
    mode,
    returnLoopState,
    activeQuote,
    quoteVisible,
    isVoicePlaying,
    isShaking,
    replayToken,
    pokeHeat,
    selectMode,
    onTap,
    onLongPress,
    onFastDrag,
    onOneShotComplete,
    notifyMuyuMilestone,
    showQuote,
    hideQuote,
    pauseTimers,
    resumeTimers,
  };
}
