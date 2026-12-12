<script setup lang="ts">
import type { ParticleItem } from '@/types/pet';

defineProps<{
  particles: ParticleItem[];
}>();
</script>

<template>
  <div class="particle-overlay" aria-hidden="true">
    <img
      v-for="item in particles"
      :key="item.id"
      :src="item.src"
      alt=""
      class="particle-sprite"
      :class="`motion-${item.motion}`"
      :style="{
        left: `${item.x}px`,
        top: `${item.y}px`,
        width: `${item.size}px`,
        '--drift-x': `${item.driftX}px`,
        '--rot': `${item.rotateDeg}deg`,
        '--dur': `${item.durationMs}ms`,
      }"
      draggable="false"
    />
  </div>
</template>

<style scoped>
.particle-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 9;
}

.particle-sprite {
  position: absolute;
  height: auto;
  transform: translate(-50%, -50%);
  will-change: transform, opacity;
  pointer-events: none;
  user-select: none;
}

.motion-float {
  animation: particleFloat var(--dur, 960ms) cubic-bezier(0.2, 0.85, 0.35, 1) forwards;
}

.motion-burst {
  animation: particleBurst var(--dur, 900ms) cubic-bezier(0.16, 0.9, 0.3, 1) forwards;
}

.motion-drift {
  animation: particleDrift var(--dur, 1200ms) ease-out forwards;
}

@keyframes particleFloat {
  0% {
    opacity: 0;
    transform: translate(-50%, -35%) scale(0.72) rotate(0deg);
  }
  16% {
    opacity: 1;
    transform: translate(calc(-50% + var(--drift-x) * 0.2), -55%) scale(1.06)
      rotate(calc(var(--rot) * 0.35));
  }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--drift-x)), calc(-50% - 112px)) scale(1.12)
      rotate(var(--rot));
  }
}

@keyframes particleBurst {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.42) rotate(0deg);
  }
  22% {
    opacity: 1;
    transform: translate(calc(-50% + var(--drift-x) * 0.45), calc(-50% - 34px)) scale(1.1)
      rotate(calc(var(--rot) * 0.6));
  }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--drift-x)), calc(-50% - 88px)) scale(0.86)
      rotate(var(--rot));
  }
}

@keyframes particleDrift {
  0% {
    opacity: 0;
    transform: translate(-50%, -45%) scale(0.75) rotate(-4deg);
  }
  25% {
    opacity: 0.95;
  }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--drift-x)), calc(-50% - 92px)) scale(1.08)
      rotate(var(--rot));
  }
}
</style>
