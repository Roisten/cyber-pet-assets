<script setup lang="ts">
import { ref, watch } from 'vue';
import { layerUrl } from '@/utils/assets';

const props = defineProps<{
  count: number;
  combo: number;
  knockPulse: number;
}>();

const fishRef = ref<HTMLImageElement | null>(null);
const malletRef = ref<HTMLImageElement | null>(null);
const shockwaveKey = ref<number>(0);

function playKnockAnimation(): void {
  shockwaveKey.value += 1;

  const mallet = malletRef.value;
  if (mallet && typeof mallet.animate === 'function') {
    mallet.getAnimations().forEach((anim) => anim.cancel());
    // Resting at +12deg (top-right mallet head raised), swings counter-clockwise to -42deg onto fish crown
    mallet.animate(
      [
        { transform: 'rotate(12deg)' },
        { transform: 'rotate(-42deg)', offset: 0.28 },
        { transform: 'rotate(12deg)' },
      ],
      { duration: 280, easing: 'cubic-bezier(0.22, 0.85, 0.35, 1)' }
    );
  }

  const fish = fishRef.value;
  if (fish && typeof fish.animate === 'function') {
    fish.getAnimations().forEach((anim) => anim.cancel());
    fish.animate(
      [
        { transform: 'scale(1, 1)', filter: 'brightness(1)' },
        {
          transform: 'scale(1.06, 0.92)',
          filter: 'brightness(1.65) drop-shadow(0 0 20px rgba(92, 225, 230, 0.9))',
          offset: 0.3,
        },
        { transform: 'scale(1, 1)', filter: 'brightness(1)' },
      ],
      { duration: 320, easing: 'ease-out' }
    );
  }
}

watch(
  () => props.knockPulse,
  (val, prev) => {
    if (val > 0 && val !== prev) {
      playKnockAnimation();
    }
  }
);
</script>

<template>
  <div class="muyu-stage">
    <div class="muyu-hud">
      <div class="muyu-stat">
        <span class="muyu-stat-label">累计功德</span>
        <strong class="muyu-stat-value tabular-nums">{{ count }}</strong>
      </div>
      <Transition name="combo-pop">
        <div v-if="combo >= 2" class="muyu-combo tabular-nums">
          连击 ×{{ combo }}
        </div>
      </Transition>
    </div>

    <img
      class="muyu-body"
      :src="layerUrl('muyu-body.png')"
      alt="赛博小人木鱼禅修"
      draggable="false"
    />

    <div
      v-if="shockwaveKey > 0"
      :key="shockwaveKey"
      class="muyu-shockwave"
      aria-hidden="true"
    />

    <img
      ref="fishRef"
      class="muyu-fish"
      :src="layerUrl('muyu-fish.png')"
      alt="赛博发光木鱼"
      draggable="false"
    />

    <img
      ref="malletRef"
      class="muyu-mallet"
      :src="layerUrl('muyu-mallet.png')"
      alt="木鱼槌"
      draggable="false"
    />
  </div>
</template>

<style scoped>
.muyu-stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
}

.muyu-hud {
  position: absolute;
  top: 14px;
  left: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  z-index: 4;
}

.muyu-stat {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  padding: 6px 13px;
  border-radius: var(--radius-pill);
  background: rgba(12, 16, 32, 0.7);
  border: 1px solid var(--border-subtle);
  backdrop-filter: blur(8px);
}

.muyu-stat-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.muyu-stat-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--accent-amber);
}

.muyu-combo {
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: rgba(92, 225, 230, 0.14);
  border: 1px solid rgba(92, 225, 230, 0.32);
  color: var(--accent-cyan);
  font-size: 13px;
  font-weight: 700;
}

.muyu-body,
.muyu-fish,
.muyu-mallet {
  position: absolute;
  pointer-events: none;
}

.muyu-body {
  width: 92%;
  left: 4%;
  top: 2%;
}

.muyu-fish {
  width: 52%;
  left: 24%;
  bottom: 3%;
  transform-origin: 50% 85%;
  will-change: transform, filter;
}

/* Mallet head is top-right (0.76, 0.12), handle base is bottom-left (0.15, 0.92) */
.muyu-mallet {
  width: 19%;
  left: 66%;
  bottom: 7%;
  transform-origin: 20% 88%;
  transform: rotate(12deg);
  will-change: transform;
}

.muyu-shockwave {
  position: absolute;
  left: 50%;
  bottom: 24%;
  width: 110px;
  height: 110px;
  margin-left: -55px;
  border-radius: 50%;
  border: 2px solid rgba(92, 225, 230, 0.85);
  box-shadow: 0 0 18px rgba(92, 225, 230, 0.45);
  animation: fishShockwave 0.42s ease-out forwards;
}

@keyframes fishShockwave {
  0% {
    transform: scale(0.35);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.65);
    opacity: 0;
  }
}

.combo-pop-enter-active,
.combo-pop-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.combo-pop-enter-from,
.combo-pop-leave-to {
  opacity: 0;
  transform: scale(0.88);
}
</style>
