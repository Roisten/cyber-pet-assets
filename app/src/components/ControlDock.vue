<script setup lang="ts">
import { computed, ref } from 'vue';
import { PET_STATE_DISPLAY } from '@/data/petStates';
import type {
  AutoKnockSpeed,
  BreathePreset,
  MuyuTextMode,
  PetState,
  RenderMode,
} from '@/types/pet';

type ModeButtonId = 'idle' | 'hype' | 'sad' | 'breathe' | 'muyu';

const MODE_BUTTONS: Array<{ id: ModeButtonId; label: string; shortcut: string }> = [
  { id: 'idle', label: '待机', shortcut: '1' },
  { id: 'hype', label: '打鸡血', shortcut: '2' },
  { id: 'sad', label: '我被套了', shortcut: '3' },
  { id: 'breathe', label: '深呼吸', shortcut: '4' },
  { id: 'muyu', label: '敲木鱼', shortcut: '5' },
];

const AUTO_SPEEDS: Array<{ value: AutoKnockSpeed; label: string }> = [
  { value: 1200, label: '慢' },
  { value: 750, label: '中' },
  { value: 450, label: '快' },
];

const TEXT_MODES: Array<{ value: MuyuTextMode; label: string }> = [
  { value: 'gongde', label: '功德+1' },
  { value: 'huiben', label: '回本+1' },
  { value: 'mixed', label: '混搭' },
];

const props = defineProps<{
  state: PetState;
  mode: RenderMode;
  breathePreset: BreathePreset;
  breathePaused: boolean;
  muyuAuto: boolean;
  muyuSpeed: AutoKnockSpeed;
  muyuTextMode: MuyuTextMode;
  muyuCount: number;
}>();

const emit = defineEmits<{
  selectMode: [mode: ModeButtonId];
  quickPat: [];
  knock: [];
  toggleAuto: [];
  setSpeed: [speed: AutoKnockSpeed];
  setTextMode: [mode: MuyuTextMode];
  resetMuyu: [];
  setBreathePreset: [preset: BreathePreset];
  toggleBreathePause: [];
}>();

const confirmingReset = ref(false);
let resetConfirmTimer: ReturnType<typeof setTimeout> | null = null;

function isModeActive(id: ModeButtonId): boolean {
  if (props.state === id) return true;
  if (id === 'idle' && (props.state === 'poke' || props.state === 'pat' || props.state === 'angry' || props.state === 'dizzy' || props.state === 'sleep')) {
    return true;
  }
  return false;
}

function handleResetClick(): void {
  if (!confirmingReset.value) {
    confirmingReset.value = true;
    if (resetConfirmTimer) clearTimeout(resetConfirmTimer);
    resetConfirmTimer = setTimeout(() => {
      confirmingReset.value = false;
      resetConfirmTimer = null;
    }, 3000);
    return;
  }
  confirmingReset.value = false;
  if (resetConfirmTimer) {
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
  }
  emit('resetMuyu');
}

const currentHint = computed(() => PET_STATE_DISPLAY[props.state].hint);
</script>

<template>
  <section class="control-dock" aria-label="互动控制栏">
    <div class="mode-strip" role="tablist" aria-label="小人模式切换">
      <button
        v-for="item in MODE_BUTTONS"
        :id="`mode-${item.id}`"
        :key="item.id"
        type="button"
        role="tab"
        :aria-selected="isModeActive(item.id)"
        class="mode-btn"
        :class="{ 'is-active': isModeActive(item.id) }"
        :data-mode="item.id"
        @click="emit('selectMode', item.id)"
      >
        <span>{{ item.label }}</span>
        <kbd class="mode-kbd">{{ item.shortcut }}</kbd>
      </button>
    </div>

    <!-- Muyu contextual controls -->
    <div v-if="mode === 'muyu'" class="sub-panel">
      <div class="sub-row">
        <button
          id="btn-muyu-knock"
          type="button"
          class="action-btn is-primary"
          @click="emit('knock')"
        >
          敲一下 <span class="sub-kbd">Space</span>
        </button>

        <button
          id="btn-muyu-auto"
          type="button"
          class="action-btn"
          :class="{ 'is-on': muyuAuto }"
          @click="emit('toggleAuto')"
        >
          {{ muyuAuto ? '停止自动' : '自动敲' }}
        </button>

        <div class="segmented" role="group" aria-label="自动敲击速度">
          <button
            v-for="sp in AUTO_SPEEDS"
            :key="sp.value"
            type="button"
            class="seg-btn"
            :class="{ 'is-selected': muyuSpeed === sp.value }"
            @click="emit('setSpeed', sp.value)"
          >
            {{ sp.label }}
          </button>
        </div>
      </div>

      <div class="sub-row sub-row-secondary">
        <div class="segmented" role="group" aria-label="飘字类型">
          <button
            v-for="tm in TEXT_MODES"
            :key="tm.value"
            type="button"
            class="seg-btn"
            :class="{ 'is-selected': muyuTextMode === tm.value }"
            @click="emit('setTextMode', tm.value)"
          >
            {{ tm.label }}
          </button>
        </div>

        <button
          v-if="muyuCount > 0"
          id="btn-muyu-reset"
          type="button"
          class="ghost-btn"
          :class="{ 'is-danger': confirmingReset }"
          @click="handleResetClick"
        >
          {{ confirmingReset ? '确认清零?' : '清零' }}
        </button>
      </div>
    </div>

    <!-- Breathe contextual controls -->
    <div v-else-if="mode === 'breathe'" class="sub-panel">
      <div class="sub-row">
        <button
          id="btn-breathe-46"
          type="button"
          class="action-btn"
          :class="{ 'is-on': breathePreset === '4-6' }"
          @click="emit('setBreathePreset', '4-6')"
        >
          4-6 深呼吸
        </button>

        <button
          id="btn-breathe-478"
          type="button"
          class="action-btn"
          :class="{ 'is-on': breathePreset === '4-7-8' }"
          @click="emit('setBreathePreset', '4-7-8')"
        >
          4-7-8 助眠
        </button>

        <button
          id="btn-breathe-pause"
          type="button"
          class="action-btn"
          @click="emit('toggleBreathePause')"
        >
          {{ breathePaused ? '继续呼吸' : '暂停' }}
        </button>
      </div>
    </div>

    <!-- Default interaction hint + quick pat -->
    <div v-else class="hint-bar">
      <span class="hint-text">{{ currentHint }}</span>
      <button
        id="btn-quick-pat"
        type="button"
        class="quick-chip"
        @click="emit('quickPat')"
      >
        摸摸头
      </button>
    </div>
  </section>
</template>

<style scoped>
.control-dock {
  width: min(94vw, 460px);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mode-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 7px;
  padding: 8px;
  border-radius: 20px;
  background: var(--bg-glass);
  border: 1px solid var(--border-subtle);
  backdrop-filter: blur(12px);
}

.mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 13px;
  border-radius: var(--radius-pill);
  background: var(--bg-pill);
  border: 1px solid transparent;
  color: var(--text-secondary);
  font-size: 13.5px;
  font-weight: 500;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    border-color 0.18s ease,
    transform 0.12s ease;
}

.mode-btn:hover {
  background: var(--bg-pill-hover);
  color: var(--text-primary);
}

.mode-btn:active {
  transform: scale(0.96);
}

.mode-btn.is-active {
  background: rgba(92, 225, 230, 0.16);
  border-color: rgba(92, 225, 230, 0.45);
  color: #ffffff;
  font-weight: 600;
}

.mode-kbd {
  font-size: 10px;
  opacity: 0.48;
  font-family: inherit;
}

.sub-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-card);
  background: var(--bg-glass);
  border: 1px solid var(--border-subtle);
  backdrop-filter: blur(12px);
}

.sub-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.sub-row-secondary {
  justify-content: space-between;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: var(--radius-pill);
  background: var(--bg-pill);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.1s ease;
}

.action-btn:hover {
  background: var(--bg-pill-hover);
}

.action-btn:active {
  transform: scale(0.96);
}

.action-btn.is-primary {
  background: rgba(245, 196, 81, 0.2);
  border-color: rgba(245, 196, 81, 0.5);
  color: #ffe299;
}

.action-btn.is-on {
  background: rgba(92, 225, 230, 0.18);
  border-color: rgba(92, 225, 230, 0.5);
  color: var(--accent-cyan);
}

.sub-kbd {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.12);
  color: var(--text-secondary);
}

.segmented {
  display: inline-flex;
  padding: 2px;
  border-radius: var(--radius-pill);
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid var(--border-subtle);
}

.seg-btn {
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  color: var(--text-secondary);
  transition: background-color 0.16s ease, color 0.16s ease;
}

.seg-btn.is-selected {
  background: rgba(255, 255, 255, 0.14);
  color: var(--text-primary);
  font-weight: 600;
}

.ghost-btn {
  padding: 5px 11px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  color: var(--text-muted);
  border: 1px solid transparent;
  transition: color 0.16s ease, border-color 0.16s ease, background-color 0.16s ease;
}

.ghost-btn:hover {
  color: var(--text-secondary);
  background: var(--bg-pill);
}

.ghost-btn.is-danger {
  color: #ffb4c4;
  border-color: rgba(255, 122, 158, 0.45);
  background: rgba(255, 122, 158, 0.14);
}

.hint-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 14px;
  border-radius: var(--radius-pill);
  background: var(--bg-glass);
  border: 1px solid var(--border-subtle);
}

.hint-text {
  font-size: 12.5px;
  color: var(--text-secondary);
}

.quick-chip {
  flex-shrink: 0;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: rgba(255, 122, 158, 0.15);
  border: 1px solid rgba(255, 122, 158, 0.36);
  color: #ffd0de;
  font-size: 12px;
  font-weight: 600;
  transition: transform 0.12s ease, background-color 0.16s ease;
}

.quick-chip:hover {
  background: rgba(255, 122, 158, 0.25);
}

.quick-chip:active {
  transform: scale(0.95);
}

@media (max-width: 440px) {
  .mode-kbd {
    display: none;
  }
  .mode-btn {
    padding: 7px 11px;
    font-size: 13px;
  }
}
</style>
