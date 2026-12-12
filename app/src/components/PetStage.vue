<script setup lang="ts">
import { computed, ref } from 'vue';
import { PET_STATE_DISPLAY } from '@/data/petStates';
import { audioEngine } from '@/services/audioEngine';
import type {
  BreathePreset,
  ParticleItem,
  PetState,
  QuoteItem,
  RenderMode,
  SpriteState,
} from '@/types/pet';
import BreatheStage from './BreatheStage.vue';
import MuyuStage from './MuyuStage.vue';
import ParticleOverlay from './ParticleOverlay.vue';
import PetSpriteCanvas from './PetSpriteCanvas.vue';
import SpeechBubble from './SpeechBubble.vue';

const LONG_PRESS_MS = 480;
const DRAG_WINDOW_MS = 450;
const DRAG_DISTANCE_PX = 240;
const TAP_MAX_MOVE_PX = 28;

const props = defineProps<{
  state: PetState;
  mode: RenderMode;
  replayToken: number;
  isVisible: boolean;
  isShaking: boolean;
  pokeHeat: number;
  activeQuote: QuoteItem | null;
  quoteVisible: boolean;
  isVoicePlaying: boolean;
  particles: ParticleItem[];
  muyuCount: number;
  muyuCombo: number;
  knockPulse: number;
  breathePreset: BreathePreset;
  breathePaused: boolean;
  compact?: boolean;
}>();

const emit = defineEmits<{
  tap: [x: number, y: number];
  longPress: [x: number, y: number];
  fastDrag: [x: number, y: number];
  muyuKnock: [x: number, y: number];
  oneShotEnded: [state: SpriteState];
}>();

const stageEl = ref<HTMLElement | null>(null);

const spriteState = computed<SpriteState>(() =>
  props.state === 'muyu' || props.state === 'breathe' ? 'idle' : props.state
);

const stageStyle = computed(() => ({
  '--stage-aura': PET_STATE_DISPLAY[props.state].auraRgb,
}));

// Gesture tracking
let activePointerId: number | null = null;
let downTime = 0;
let lastX = 0;
let lastY = 0;
let totalMove = 0;
let longPressed = false;
let dragTriggered = false;
let longPressTimer: ReturnType<typeof setTimeout> | null = null;
let moveSamples: Array<{ t: number; dist: number }> = [];

function clearLongPress(): void {
  if (longPressTimer !== null) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
}

function getLocalPoint(e: PointerEvent): { x: number; y: number } {
  const el = stageEl.value;
  if (!el) return { x: 210, y: 280 };
  const rect = el.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

function handlePointerDown(e: PointerEvent): void {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  audioEngine.unlock();

  const { x, y } = getLocalPoint(e);

  if (props.mode === 'muyu') {
    emit('muyuKnock', x, y);
    return;
  }

  if (props.mode !== 'sprite') return;

  activePointerId = e.pointerId;
  downTime = Date.now();
  lastX = x;
  lastY = y;
  totalMove = 0;
  longPressed = false;
  dragTriggered = false;
  moveSamples = [];

  try {
    stageEl.value?.setPointerCapture(e.pointerId);
  } catch {
    // Ignore pointer capture errors
  }

  clearLongPress();
  longPressTimer = setTimeout(() => {
    longPressTimer = null;
    if (activePointerId === e.pointerId && !dragTriggered && totalMove < 20) {
      longPressed = true;
      emit('longPress', lastX, lastY);
    }
  }, LONG_PRESS_MS);
}

function handlePointerMove(e: PointerEvent): void {
  if (activePointerId !== e.pointerId || props.mode !== 'sprite') return;

  const { x, y } = getLocalPoint(e);
  const stepDist = Math.hypot(x - lastX, y - lastY);
  lastX = x;
  lastY = y;
  totalMove += stepDist;

  if (totalMove > 14) {
    clearLongPress();
  }

  const now = Date.now();
  moveSamples.push({ t: now, dist: stepDist });
  moveSamples = moveSamples.filter((s) => now - s.t <= DRAG_WINDOW_MS);

  const windowDist = moveSamples.reduce((sum, s) => sum + s.dist, 0);
  if (!dragTriggered && !longPressed && windowDist >= DRAG_DISTANCE_PX && totalMove >= DRAG_DISTANCE_PX) {
    dragTriggered = true;
    clearLongPress();
    emit('fastDrag', x, y);
  }
}

function finishPointer(e: PointerEvent, allowTap: boolean): void {
  if (activePointerId !== e.pointerId) return;
  clearLongPress();

  const dt = Date.now() - downTime;
  const { x, y } = getLocalPoint(e);
  const shouldTap =
    allowTap &&
    props.mode === 'sprite' &&
    !longPressed &&
    !dragTriggered &&
    dt < LONG_PRESS_MS &&
    totalMove < TAP_MAX_MOVE_PX;

  activePointerId = null;
  moveSamples = [];

  try {
    if (stageEl.value?.hasPointerCapture(e.pointerId)) {
      stageEl.value.releasePointerCapture(e.pointerId);
    }
  } catch {
    // Ignore
  }

  if (shouldTap) {
    emit('tap', x, y);
  }
}

function getStageMetrics(): { width: number; height: number } {
  const rect = stageEl.value?.getBoundingClientRect();
  return {
    width: rect?.width || 420,
    height: rect?.height || 560,
  };
}

defineExpose({
  getStageMetrics,
});
</script>

<template>
  <div
    ref="stageEl"
    id="pet-stage"
    class="pet-stage"
    :class="{ 'is-shaking': isShaking, 'is-compact': compact }"
    :style="stageStyle"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="finishPointer($event, true)"
    @pointercancel="finishPointer($event, false)"
  >
    <!-- Soft dynamic ambient aura behind transparent character -->
    <div class="stage-aura" aria-hidden="true" />
    <div v-if="mode === 'sprite'" class="stage-floor-shadow" aria-hidden="true" />

    <!-- Subtle heat indicator when user pokes rapidly -->
    <div
      v-if="mode === 'sprite' && pokeHeat >= 2"
      class="poke-heat"
      :title="`连戳蓄力 ${pokeHeat}/5`"
    >
      <span
        v-for="n in 5"
        :key="n"
        class="heat-dot"
        :class="{ 'is-hot': n <= pokeHeat }"
      />
    </div>

    <MuyuStage
      v-if="mode === 'muyu'"
      :count="muyuCount"
      :combo="muyuCombo"
      :knock-pulse="knockPulse"
    />

    <BreatheStage
      v-else-if="mode === 'breathe'"
      :preset="breathePreset"
      :paused="breathePaused"
      :is-visible="isVisible"
    />

    <PetSpriteCanvas
      v-else
      :state="spriteState"
      :replay-token="replayToken"
      :is-visible="isVisible"
      @ended="emit('oneShotEnded', $event)"
    />

    <SpeechBubble
      :quote="activeQuote"
      :visible="quoteVisible"
      :voice-playing="isVoicePlaying"
      :mode="mode"
    />

    <ParticleOverlay :particles="particles" />
  </div>
</template>

<style scoped>
.pet-stage {
  position: relative;
  width: min(92vw, 410px);
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-stage);
  background: linear-gradient(180deg, rgba(19, 27, 52, 0.72), rgba(11, 15, 30, 0.88));
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-stage);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
  cursor: pointer;
}

.pet-stage.is-compact {
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
  border-radius: 16px;
}

.stage-aura {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    circle at 50% 54%,
    rgba(var(--stage-aura), 0.16) 0%,
    rgba(var(--stage-aura), 0.04) 44%,
    transparent 74%
  );
  transition: background 0.45s ease;
}

.stage-floor-shadow {
  position: absolute;
  left: 50%;
  bottom: 4.5%;
  width: 44%;
  height: 22px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(4, 7, 20, 0.72), transparent 72%);
  pointer-events: none;
}

.poke-heat {
  position: absolute;
  top: 14px;
  right: 14px;
  display: inline-flex;
  gap: 5px;
  padding: 5px 8px;
  border-radius: var(--radius-pill);
  background: rgba(12, 16, 32, 0.65);
  border: 1px solid var(--border-subtle);
  z-index: 6;
  pointer-events: none;
}

.heat-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  transition: background-color 0.15s ease, transform 0.15s ease;
}

.heat-dot.is-hot {
  background: #ff6b81;
  transform: scale(1.15);
}
</style>
