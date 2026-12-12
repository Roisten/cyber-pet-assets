<script setup lang="ts">
import type { QuoteItem, RenderMode } from '@/types/pet';

defineProps<{
  quote: QuoteItem | null;
  visible: boolean;
  voicePlaying: boolean;
  mode?: RenderMode;
}>();
</script>

<template>
  <Transition name="bubble-pop">
    <div
      v-if="visible && quote"
      class="speech-bubble"
      :class="[mode ? `is-${mode}` : '']"
      role="status"
      aria-live="polite"
    >
      <span class="speech-text">{{ quote.text }}</span>
      <span v-if="voicePlaying" class="voice-eq" aria-label="语音播放中">
        <i />
        <i />
        <i />
      </span>
    </div>
  </Transition>
</template>

<style scoped>
.speech-bubble {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  max-width: min(86%, 340px);
  padding: 9px 15px;
  border-radius: 16px;
  background: rgba(15, 22, 42, 0.9);
  border: 1px solid var(--border-medium);
  box-shadow: 0 10px 26px rgba(2, 6, 20, 0.52);
  backdrop-filter: blur(10px);
  color: var(--text-primary);
  font-size: 14px;
  line-height: 1.45;
  text-align: center;
  z-index: 8;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.speech-bubble.is-muyu {
  top: 62px;
}

.speech-bubble.is-breathe {
  top: 108px;
}

.speech-bubble::after {
  content: '';
  position: absolute;
  bottom: -6px;
  left: 50%;
  width: 10px;
  height: 10px;
  background: rgba(15, 22, 42, 0.9);
  border-right: 1px solid var(--border-medium);
  border-bottom: 1px solid var(--border-medium);
  transform: translateX(-50%) rotate(45deg);
}

.speech-text {
  word-break: break-word;
}

.voice-eq {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
  flex-shrink: 0;
}

.voice-eq i {
  display: block;
  width: 2px;
  height: 100%;
  border-radius: 2px;
  background: var(--accent-cyan);
  animation: eqPulse 0.6s ease-in-out infinite alternate;
}

.voice-eq i:nth-child(2) {
  animation-delay: 0.18s;
}

.voice-eq i:nth-child(3) {
  animation-delay: 0.34s;
}

@keyframes eqPulse {
  from {
    transform: scaleY(0.3);
  }
  to {
    transform: scaleY(1);
  }
}

.bubble-pop-enter-active {
  transition: opacity 0.22s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.bubble-pop-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.bubble-pop-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(6px) scale(0.92);
}

.bubble-pop-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-4px) scale(0.95);
}
</style>
