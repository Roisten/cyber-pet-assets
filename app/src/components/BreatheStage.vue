<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import type { BreathePreset } from '@/types/pet';
import { layerUrl } from '@/utils/assets';
import { BREATHE_PRESETS, computeBreatheFrame } from '@/utils/breatheMath';

const props = defineProps<{
  preset: BreathePreset;
  paused: boolean;
  isVisible: boolean;
}>();

const frame = ref(computeBreatheFrame(0, props.preset));

let accumulatedMs = 0;
let lastNow: number | null = null;
let rafId: number | null = null;

function stopLoop(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  lastNow = null;
}

function step(now: number): void {
  if (props.paused || !props.isVisible) {
    stopLoop();
    return;
  }

  if (lastNow !== null) {
    const dt = Math.min(100, Math.max(0, now - lastNow));
    accumulatedMs += dt;
  }
  lastNow = now;
  frame.value = computeBreatheFrame(accumulatedMs, props.preset);

  rafId = requestAnimationFrame(step);
}

function startLoop(): void {
  if (props.paused || !props.isVisible) return;
  if (rafId === null) {
    lastNow = performance.now();
    rafId = requestAnimationFrame(step);
  }
}

watch(
  () => props.preset,
  (nextPreset) => {
    accumulatedMs = 0;
    lastNow = performance.now();
    frame.value = computeBreatheFrame(0, nextPreset);
  }
);

watch(
  () => [props.paused, props.isVisible] as const,
  ([paused, visible]) => {
    if (!paused && visible) {
      startLoop();
    } else {
      stopLoop();
    }
  }
);

onMounted(() => {
  startLoop();
});

onUnmounted(() => {
  stopLoop();
});

const haloStyle = computed(() => ({
  transform: `scale(${frame.value.haloScale.toFixed(4)})`,
  opacity: frame.value.haloOpacity.toFixed(3),
  filter: `brightness(${frame.value.haloBrightness.toFixed(3)})`,
}));

const bodyStyle = computed(() => ({
  transform: `translate3d(0, ${frame.value.bodyTranslateY.toFixed(2)}px, 0) scale(${frame.value.bodyScale.toFixed(4)})`,
  filter: `brightness(${frame.value.bodyBrightness.toFixed(3)})`,
}));

const shadowStyle = computed(() => ({
  transform: `translateX(-50%) scale(${frame.value.shadowScale.toFixed(4)})`,
  opacity: (0.45 - frame.value.k * 0.16).toFixed(3),
}));

const progressStyle = computed(() => ({
  width: `${Math.round(frame.value.phaseProgress * 100)}%`,
}));

const presetLabel = computed(() => BREATHE_PRESETS[props.preset].label);
</script>

<template>
  <div class="breathe-stage">
    <div class="breathe-hud">
      <div class="breathe-phase-row">
        <span class="breathe-phase-badge" :data-phase="frame.phase">
          {{ paused ? '已暂停' : frame.label }}
        </span>
        <strong class="breathe-countdown tabular-nums">
          {{ frame.remainSeconds }}s
        </strong>
      </div>
      <div class="breathe-track" aria-hidden="true">
        <div class="breathe-track-fill" :data-phase="frame.phase" :style="progressStyle" />
      </div>
      <div class="breathe-meta">
        <span>{{ presetLabel }}</span>
        <span class="tabular-nums">已完成 {{ frame.cycleCount }} 轮</span>
      </div>
    </div>

    <div class="breathe-floor-shadow" :style="shadowStyle" aria-hidden="true" />

    <img
      class="breathe-halo"
      :src="layerUrl('breathe-halo.png')"
      :style="haloStyle"
      alt="呼吸光环"
      draggable="false"
    />

    <img
      class="breathe-body"
      :src="layerUrl('breathe-body.png')"
      :style="bodyStyle"
      alt="赛博小人冥想深呼吸"
      draggable="false"
    />
  </div>
</template>

<style scoped>
.breathe-stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
}

.breathe-hud {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  width: min(76%, 260px);
  padding: 10px 14px;
  border-radius: 16px;
  background: rgba(12, 16, 32, 0.72);
  border: 1px solid var(--border-subtle);
  backdrop-filter: blur(8px);
  z-index: 4;
}

.breathe-phase-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 7px;
}

.breathe-phase-badge {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--accent-cyan);
}

.breathe-phase-badge[data-phase='hold'] {
  color: var(--accent-amber);
}

.breathe-phase-badge[data-phase='exhale'] {
  color: var(--accent-blue);
}

.breathe-countdown {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.breathe-track {
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.breathe-track-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--accent-cyan);
  transition: background-color 0.25s ease;
}

.breathe-track-fill[data-phase='hold'] {
  background: var(--accent-amber);
}

.breathe-track-fill[data-phase='exhale'] {
  background: var(--accent-blue);
}

.breathe-meta {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}

.breathe-floor-shadow {
  position: absolute;
  left: 50%;
  bottom: 7%;
  width: 44%;
  height: 22px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(5, 8, 22, 0.72), transparent 72%);
  will-change: transform, opacity;
}

.breathe-halo,
.breathe-body {
  position: absolute;
  pointer-events: none;
  will-change: transform, opacity, filter;
}

.breathe-halo {
  width: 94%;
  left: 3%;
  top: 16%;
  transform-origin: 50% 50%;
}

.breathe-body {
  width: 86%;
  left: 7%;
  top: 8%;
  transform-origin: 50% 62%;
}
</style>
