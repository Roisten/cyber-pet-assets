<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import ControlDock from '@/components/ControlDock.vue';
import PetStage from '@/components/PetStage.vue';
import { useAudioSettings } from '@/composables/useAudioSettings';
import { useMuyu, type MuyuKnockEvent } from '@/composables/useMuyu';
import { useParticles } from '@/composables/useParticles';
import { usePetStateMachine } from '@/composables/usePetStateMachine';
import { usePiP } from '@/composables/usePiP';
import { useVisibility } from '@/composables/useVisibility';
import { PET_STATE_DISPLAY } from '@/data/petStates';
import type { BreathePreset, SpriteState } from '@/types/pet';

const { isVisible } = useVisibility();
const { muted, toggleMute, unlock: unlockAudio } = useAudioSettings();
const particles = useParticles();
const machine = usePetStateMachine({
  isVisible,
  particles: {
    spawn: particles.spawn,
    burst: particles.burst,
  },
});

const isMuyuMode = computed(() => machine.mode.value === 'muyu');
const stageRef = ref<InstanceType<typeof PetStage> | null>(null);

function emitMuyuParticle(event: MuyuKnockEvent): void {
  const jitterX = (Math.random() - 0.5) * 34;
  particles.spawn(event.sprite, event.x + jitterX, Math.max(76, event.y - 38), {
    size: 108,
    motion: 'float',
    durationMs: 920,
  });
  machine.notifyMuyuMilestone(event.count);
}

const muyu = useMuyu({
  isActive: isMuyuMode,
  isVisible,
  onAutoKnock: (event) => {
    const metrics = stageRef.value?.getStageMetrics() ?? { width: 410, height: 546 };
    emitMuyuParticle({
      ...event,
      x: metrics.width * 0.5,
      y: metrics.height * 0.62,
    });
  },
});

const breathePreset = ref<BreathePreset>('4-6');
const breathePaused = ref(false);

watch(
  () => machine.mode.value,
  (nextMode) => {
    if (nextMode === 'breathe') {
      breathePaused.value = false;
    }
  }
);

const pip = usePiP();

// Draggable in-page floating fallback window coordinates
const floatPos = ref({ x: 0, y: 0 });
let floatDragStart: { pointerX: number; pointerY: number; origX: number; origY: number } | null =
  null;

function startFloatDrag(e: PointerEvent): void {
  if ((e.target as HTMLElement | null)?.closest('button')) return;
  floatDragStart = {
    pointerX: e.clientX,
    pointerY: e.clientY,
    origX: floatPos.value.x,
    origY: floatPos.value.y,
  };
  (e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId);
}

function moveFloatDrag(e: PointerEvent): void {
  if (!floatDragStart) return;
  const dx = e.clientX - floatDragStart.pointerX;
  const dy = e.clientY - floatDragStart.pointerY;
  floatPos.value = {
    x: Math.min(20, Math.max(-window.innerWidth + 300, floatDragStart.origX + dx)),
    y: Math.min(20, Math.max(-window.innerHeight + 380, floatDragStart.origY + dy)),
  };
}

function endFloatDrag(): void {
  floatDragStart = null;
}

function handleModeSelect(target: 'idle' | 'hype' | 'sad' | 'breathe' | 'muyu'): void {
  unlockAudio();
  machine.selectMode(target);
}

function handleMuyuStageKnock(x: number, y: number): void {
  unlockAudio();
  const event = muyu.knock({ x, y });
  emitMuyuParticle(event);
}

function handleMuyuCenterKnock(): void {
  unlockAudio();
  const metrics = stageRef.value?.getStageMetrics() ?? { width: 410, height: 546 };
  const x = metrics.width * 0.5;
  const y = metrics.height * 0.62;
  const event = muyu.knock({ x, y });
  emitMuyuParticle(event);
}

function handleQuickPat(): void {
  unlockAudio();
  const metrics = stageRef.value?.getStageMetrics() ?? { width: 410, height: 546 };
  machine.onLongPress(metrics.width * 0.5, metrics.height * 0.3);
}

function handleOneShotEnded(finished: SpriteState): void {
  machine.onOneShotComplete(finished);
}

async function handleTogglePiP(): Promise<void> {
  unlockAudio();
  floatPos.value = { x: 0, y: 0 };
  await pip.togglePiP();
}

function handleKeyDown(e: KeyboardEvent): void {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable)
  ) {
    return;
  }

  if (e.code === 'Space' && machine.mode.value === 'muyu') {
    e.preventDefault();
    if (!e.repeat) {
      handleMuyuCenterKnock();
    }
    return;
  }

  switch (e.key) {
    case '1':
      handleModeSelect('idle');
      break;
    case '2':
      handleModeSelect('hype');
      break;
    case '3':
      handleModeSelect('sad');
      break;
    case '4':
      handleModeSelect('breathe');
      break;
    case '5':
      handleModeSelect('muyu');
      break;
    case 'm':
    case 'M':
      toggleMute();
      break;
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
});

const stateLabel = computed(() => PET_STATE_DISPLAY[machine.state.value].label);
const isDetachedStage = computed(
  () => (pip.isInPiP.value && pip.pipTarget.value !== null) || pip.isFloatingFallback.value
);
const pipButtonLabel = computed(() => {
  if (pip.isInPiP.value || pip.isFloatingFallback.value) return '收回主屏';
  return pip.isPiPSupported.value ? '置顶悬浮' : '迷你浮窗';
});
</script>

<template>
  <main class="app-shell">
    <header class="app-header">
      <div class="brand-group">
        <h1 class="app-title">赛博解压桌面小人</h1>
        <span class="state-pill">{{ stateLabel }}</span>
      </div>

      <div class="header-actions">
        <button
          id="btn-mute"
          type="button"
          class="tool-btn"
          :class="{ 'is-muted': muted }"
          :aria-pressed="muted"
          :title="muted ? '取消静音 (M)' : '静音 (M)'"
          @click="toggleMute"
        >
          {{ muted ? '静音中' : '音效开' }}
        </button>

        <button
          id="btn-pip"
          type="button"
          class="tool-btn"
          :class="{ 'is-active': isDetachedStage }"
          @click="handleTogglePiP"
        >
          {{ pipButtonLabel }}
        </button>
      </div>
    </header>

    <!-- Primary stage slot (hidden placeholder when moved to PiP / Floating mini-window) -->
    <section class="stage-slot" aria-label="桌面小人互动舞台">
      <div v-if="isDetachedStage" class="detached-placeholder">
        <p class="detached-title">
          {{ pip.isInPiP.value ? '小人正在桌面置顶悬浮窗中陪伴你' : '小人正在右下角迷你浮窗中陪伴你' }}
        </p>
        <p class="detached-desc">
          {{ pip.isInPiP.value ? '切到看盘软件或编辑器时依然保持置顶可见' : '可按住浮窗标题栏自由拖动位置' }}
        </p>
        <button type="button" class="reclaim-btn" @click="pip.closePiP()">
          收回主舞台
        </button>
      </div>

      <PetStage
        v-else
        ref="stageRef"
        :state="machine.state.value"
        :mode="machine.mode.value"
        :replay-token="machine.replayToken.value"
        :is-visible="isVisible"
        :is-shaking="machine.isShaking.value"
        :poke-heat="machine.pokeHeat.value"
        :active-quote="machine.activeQuote.value"
        :quote-visible="machine.quoteVisible.value"
        :is-voice-playing="machine.isVoicePlaying.value"
        :particles="particles.particles.value"
        :muyu-count="muyu.count.value"
        :muyu-combo="muyu.combo.value"
        :knock-pulse="muyu.knockPulse.value"
        :breathe-preset="breathePreset"
        :breathe-paused="breathePaused"
        @tap="machine.onTap"
        @long-press="machine.onLongPress"
        @fast-drag="machine.onFastDrag"
        @muyu-knock="handleMuyuStageKnock"
        @one-shot-ended="handleOneShotEnded"
      />
    </section>

    <ControlDock
      :state="machine.state.value"
      :mode="machine.mode.value"
      :breathe-preset="breathePreset"
      :breathe-paused="breathePaused"
      :muyu-auto="muyu.autoEnabled.value"
      :muyu-speed="muyu.autoIntervalMs.value"
      :muyu-text-mode="muyu.textMode.value"
      :muyu-count="muyu.count.value"
      @select-mode="handleModeSelect"
      @quick-pat="handleQuickPat"
      @knock="handleMuyuCenterKnock"
      @toggle-auto="muyu.toggleAuto()"
      @set-speed="muyu.setAutoSpeed($event)"
      @set-text-mode="muyu.setTextMode($event)"
      @reset-muyu="muyu.resetCount()"
      @set-breathe-preset="breathePreset = $event"
      @toggle-breathe-pause="breathePaused = !breathePaused"
    />

    <!-- Native Document Picture-in-Picture teleported stage -->
    <Teleport v-if="pip.isInPiP.value && pip.pipTarget.value" :to="pip.pipTarget.value">
      <div class="pip-shell">
        <div class="pip-stage-wrap">
          <PetStage
            ref="stageRef"
            compact
            :state="machine.state.value"
            :mode="machine.mode.value"
            :replay-token="machine.replayToken.value"
            :is-visible="true"
            :is-shaking="machine.isShaking.value"
            :poke-heat="machine.pokeHeat.value"
            :active-quote="machine.activeQuote.value"
            :quote-visible="machine.quoteVisible.value"
            :is-voice-playing="machine.isVoicePlaying.value"
            :particles="particles.particles.value"
            :muyu-count="muyu.count.value"
            :muyu-combo="muyu.combo.value"
            :knock-pulse="muyu.knockPulse.value"
            :breathe-preset="breathePreset"
            :breathe-paused="breathePaused"
            @tap="machine.onTap"
            @long-press="machine.onLongPress"
            @fast-drag="machine.onFastDrag"
            @muyu-knock="handleMuyuStageKnock"
            @one-shot-ended="handleOneShotEnded"
          />
        </div>
        <div class="pip-bar">
          <button type="button" class="pip-chip" @click="handleModeSelect('idle')">待机</button>
          <button type="button" class="pip-chip" @click="handleModeSelect('hype')">鸡血</button>
          <button type="button" class="pip-chip" @click="handleModeSelect('breathe')">呼吸</button>
          <button type="button" class="pip-chip" @click="handleModeSelect('muyu')">木鱼</button>
          <button
            v-if="machine.mode.value === 'muyu'"
            type="button"
            class="pip-chip is-knock"
            @click="handleMuyuCenterKnock"
          >
            敲+1
          </button>
        </div>
      </div>
    </Teleport>

    <!-- In-page draggable mini-window fallback when Document PiP is unavailable -->
    <aside
      v-if="pip.isFloatingFallback.value"
      class="floating-dock"
      :style="{ transform: `translate3d(${floatPos.x}px, ${floatPos.y}px, 0)` }"
      aria-label="迷你悬浮窗"
    >
      <div
        class="floating-titlebar"
        @pointerdown="startFloatDrag"
        @pointermove="moveFloatDrag"
        @pointerup="endFloatDrag"
        @pointercancel="endFloatDrag"
      >
        <span class="floating-name">{{ stateLabel }}</span>
        <button
          type="button"
          class="floating-close"
          aria-label="关闭悬浮窗"
          @click="pip.closePiP()"
        >
          收回
        </button>
      </div>
      <div class="floating-stage-wrap">
        <PetStage
          ref="stageRef"
          compact
          :state="machine.state.value"
          :mode="machine.mode.value"
          :replay-token="machine.replayToken.value"
          :is-visible="isVisible"
          :is-shaking="machine.isShaking.value"
          :poke-heat="machine.pokeHeat.value"
          :active-quote="machine.activeQuote.value"
          :quote-visible="machine.quoteVisible.value"
          :is-voice-playing="machine.isVoicePlaying.value"
          :particles="particles.particles.value"
          :muyu-count="muyu.count.value"
          :muyu-combo="muyu.combo.value"
          :knock-pulse="muyu.knockPulse.value"
          :breathe-preset="breathePreset"
          :breathe-paused="breathePaused"
          @tap="machine.onTap"
          @long-press="machine.onLongPress"
          @fast-drag="machine.onFastDrag"
          @muyu-knock="handleMuyuStageKnock"
          @one-shot-ended="handleOneShotEnded"
        />
      </div>
    </aside>
  </main>
</template>

<style scoped>
.app-shell {
  min-height: 100dvh;
  width: 100%;
  padding: max(16px, env(safe-area-inset-top)) 14px max(22px, env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
}

.app-header {
  width: min(94vw, 460px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.brand-group {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.app-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text-primary);
  white-space: nowrap;
}

.state-pill {
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  background: var(--bg-pill);
  border: 1px solid var(--border-subtle);
  font-size: 11.5px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.tool-btn {
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  background: var(--bg-glass);
  border: 1px solid var(--border-subtle);
  font-size: 12.5px;
  color: var(--text-secondary);
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.tool-btn:hover {
  background: var(--bg-pill-hover);
  color: var(--text-primary);
}

.tool-btn.is-active {
  background: rgba(92, 225, 230, 0.16);
  border-color: rgba(92, 225, 230, 0.45);
  color: var(--accent-cyan);
}

.tool-btn.is-muted {
  color: var(--text-muted);
}

.stage-slot {
  display: flex;
  justify-content: center;
  width: 100%;
}

.detached-placeholder {
  width: min(92vw, 410px);
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-stage);
  background: var(--bg-glass);
  border: 1px dashed var(--border-medium);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px;
  text-align: center;
  gap: 10px;
}

.detached-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.detached-desc {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.reclaim-btn {
  margin-top: 6px;
  padding: 8px 18px;
  border-radius: var(--radius-pill);
  background: rgba(92, 225, 230, 0.16);
  border: 1px solid rgba(92, 225, 230, 0.45);
  color: var(--accent-cyan);
  font-size: 13px;
  font-weight: 600;
}

.pip-shell {
  width: 100%;
  height: 100%;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #0c1020;
}

.pip-stage-wrap {
  flex: 1;
  min-height: 0;
}

.pip-bar {
  display: flex;
  justify-content: center;
  gap: 6px;
  flex-wrap: wrap;
}

.pip-chip {
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #edf1ff;
  font-size: 12px;
}

.pip-chip.is-knock {
  background: rgba(245, 196, 81, 0.24);
  color: #ffe299;
  font-weight: 600;
}

.floating-dock {
  position: fixed;
  right: 18px;
  bottom: 18px;
  width: 268px;
  height: 382px;
  border-radius: 20px;
  background: var(--bg-glass-strong);
  border: 1px solid var(--border-medium);
  box-shadow: var(--shadow-floating);
  backdrop-filter: blur(14px);
  display: flex;
  flex-direction: column;
  padding: 8px;
  gap: 6px;
  z-index: 40;
}

.floating-titlebar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.floating-titlebar:active {
  cursor: grabbing;
}

.floating-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.floating-close {
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--bg-pill);
  font-size: 11px;
  color: var(--text-primary);
}

.floating-stage-wrap {
  flex: 1;
  min-height: 0;
}

@media (max-width: 440px) {
  .app-shell {
    gap: 10px;
    padding-top: max(12px, env(safe-area-inset-top));
  }
  .app-title {
    font-size: 15.5px;
  }
  .state-pill {
    display: none;
  }
}
</style>
