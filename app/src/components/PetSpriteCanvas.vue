<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { SPRITE_STATE_META } from '@/data/petStates';
import {
  acquireFallbackUrl,
  createDecodedTrack,
  detectImageDecoderSupport,
  prefetchCommonAnimations,
  releaseFallbackUrl,
  type DecodedFrameHandle,
  type DecodedSpriteTrack,
  type FallbackAssetHandle,
} from '@/services/frameDecoder';
import type { SpriteState } from '@/types/pet';

const CANVAS_W = 540;
const CANVAS_H = 720;
const CROSSFADE_MS = 260;

const props = defineProps<{
  state: SpriteState;
  replayToken: number;
  isVisible: boolean;
}>();

const emit = defineEmits<{
  ended: [state: SpriteState];
  ready: [];
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const usingFallback = ref(false);
const initialLoading = ref(true);

// Fallback <img> double-buffer state
interface FallbackSlot {
  url: string;
  visible: boolean;
  handle: FallbackAssetHandle | null;
}
const fallbackA = ref<FallbackSlot>({ url: '', visible: false, handle: null });
const fallbackB = ref<FallbackSlot>({ url: '', visible: false, handle: null });
let activeFallbackSlot: 'A' | 'B' = 'A';
let fallbackCleanupTimer: ReturnType<typeof setTimeout> | null = null;

// Tier 1 Canvas Engine state
interface ActiveCanvasTrack {
  state: SpriteState;
  track: DecodedSpriteTrack;
  frameIndex: number;
  lastFrameAt: number;
  currentFrame: DecodedFrameHandle | null;
  decoding: boolean;
  completed: boolean;
}

let ctx: CanvasRenderingContext2D | null = null;
let rafId: number | null = null;
let activeTrack: ActiveCanvasTrack | null = null;
let fadingOutFrame: DecodedFrameHandle | null = null;
let fadeStartedAt = 0;
let switchSeq = 0;
let hasReadyEmitted = false;
let disposed = false;

function markReadyOnce(): void {
  initialLoading.value = false;
  if (!hasReadyEmitted) {
    hasReadyEmitted = true;
    emit('ready');
    prefetchCommonAnimations();
  }
}

function drawComposite(now: number): void {
  if (!ctx) return;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  let fadeProgress = 1;
  if (fadingOutFrame && fadeStartedAt > 0) {
    fadeProgress = Math.min(1, Math.max(0, (now - fadeStartedAt) / CROSSFADE_MS));
    if (fadeProgress < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - fadeProgress;
      ctx.drawImage(fadingOutFrame.image, 0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();
    } else {
      fadingOutFrame.close();
      fadingOutFrame = null;
      fadeStartedAt = 0;
    }
  }

  if (activeTrack?.currentFrame) {
    ctx.save();
    ctx.globalAlpha = fadingOutFrame ? fadeProgress : 1;
    ctx.drawImage(activeTrack.currentFrame.image, 0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }
}

function stopRaf(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function scheduleFrameAdvance(slot: ActiveCanvasTrack, nextIndex: number): void {
  if (slot.decoding || disposed || activeTrack !== slot) return;
  slot.decoding = true;
  void slot.track.decodeFrame(nextIndex).then((decoded) => {
    slot.decoding = false;
    if (disposed || activeTrack !== slot) {
      decoded?.close();
      return;
    }
    if (decoded) {
      slot.currentFrame?.close();
      slot.currentFrame = decoded;
      slot.frameIndex = nextIndex;
      drawComposite(performance.now());
    }
  });
}

function tick(now: number): void {
  if (disposed || usingFallback.value || !props.isVisible) {
    rafId = null;
    return;
  }

  const slot = activeTrack;
  if (slot) {
    const frameInterval = 1000 / slot.track.fps;
    if (now - slot.lastFrameAt >= frameInterval && !slot.decoding) {
      slot.lastFrameAt = now;
      const nextIndex = slot.frameIndex + 1;

      if (nextIndex < slot.track.frameCount) {
        scheduleFrameAdvance(slot, nextIndex);
      } else if (slot.track.loop) {
        scheduleFrameAdvance(slot, 0);
      } else if (!slot.completed) {
        slot.completed = true;
        emit('ended', slot.state);
      }
    }

    if (fadingOutFrame) {
      drawComposite(now);
    }
  }

  rafId = requestAnimationFrame(tick);
}

function ensureRafRunning(): void {
  if (disposed || usingFallback.value || !props.isVisible) return;
  if (rafId === null) {
    if (activeTrack) {
      activeTrack.lastFrameAt = performance.now();
    }
    rafId = requestAnimationFrame(tick);
  }
}

async function switchToFallback(nextState: SpriteState, seq: number): Promise<void> {
  usingFallback.value = true;
  stopRaf();

  const meta = SPRITE_STATE_META[nextState];
  const handle = await acquireFallbackUrl(nextState, !meta.loop);
  if (disposed || seq !== switchSeq) {
    releaseFallbackUrl(handle);
    return;
  }

  const nextSlotKey = activeFallbackSlot === 'A' ? 'B' : 'A';
  const prevSlotRef = activeFallbackSlot === 'A' ? fallbackA : fallbackB;
  const nextSlotRef = nextSlotKey === 'A' ? fallbackA : fallbackB;

  const oldHandle = nextSlotRef.value.handle;
  if (oldHandle) {
    releaseFallbackUrl(oldHandle);
  }

  nextSlotRef.value = {
    url: handle.url,
    visible: false,
    handle,
  };

  requestAnimationFrame(() => {
    if (disposed || seq !== switchSeq) return;
    nextSlotRef.value.visible = true;
    prevSlotRef.value.visible = false;
    activeFallbackSlot = nextSlotKey;
    markReadyOnce();

    if (fallbackCleanupTimer !== null) {
      clearTimeout(fallbackCleanupTimer);
    }
    fallbackCleanupTimer = setTimeout(() => {
      if (prevSlotRef.value.handle) {
        releaseFallbackUrl(prevSlotRef.value.handle);
        prevSlotRef.value = { url: '', visible: false, handle: null };
      }
      fallbackCleanupTimer = null;
    }, CROSSFADE_MS + 60);
  });
}

async function loadState(nextState: SpriteState): Promise<void> {
  const seq = ++switchSeq;

  const canDecode = await detectImageDecoderSupport();
  if (disposed || seq !== switchSeq) return;

  if (!canDecode || !ctx) {
    await switchToFallback(nextState, seq);
    return;
  }

  const newTrack = await createDecodedTrack(nextState);
  if (disposed || seq !== switchSeq) {
    newTrack?.dispose();
    return;
  }

  if (!newTrack) {
    // Browser supports ImageDecoder; avoid switching to <img> which would flash a broken image icon on transient fetch errors
    initialLoading.value = false;
    return;
  }

  const frame0 = await newTrack.decodeFrame(0);
  if (disposed || seq !== switchSeq || !frame0) {
    frame0?.close();
    newTrack.dispose();
    if (!disposed && seq === switchSeq) {
      initialLoading.value = false;
    }
    return;
  }

  // Promote previous active frame to crossfade background
  if (activeTrack) {
    fadingOutFrame?.close();
    fadingOutFrame = activeTrack.currentFrame;
    activeTrack.currentFrame = null;
    activeTrack.track.dispose();
    fadeStartedAt = performance.now();
  } else {
    fadingOutFrame?.close();
    fadingOutFrame = null;
    fadeStartedAt = 0;
  }

  usingFallback.value = false;
  activeTrack = {
    state: nextState,
    track: newTrack,
    frameIndex: 0,
    lastFrameAt: performance.now(),
    currentFrame: frame0,
    decoding: false,
    completed: false,
  };

  drawComposite(performance.now());
  markReadyOnce();
  ensureRafRunning();
}

watch(
  () => [props.state, props.replayToken] as const,
  ([nextState]) => {
    void loadState(nextState);
  }
);

watch(
  () => props.isVisible,
  (visible) => {
    if (visible) {
      ensureRafRunning();
    } else {
      stopRaf();
    }
  }
);

onMounted(() => {
  const canvas = canvasRef.value;
  if (canvas) {
    ctx = canvas.getContext('2d', { alpha: true });
  }
  void loadState(props.state);
});

onUnmounted(() => {
  disposed = true;
  stopRaf();
  if (fallbackCleanupTimer !== null) {
    clearTimeout(fallbackCleanupTimer);
  }
  fadingOutFrame?.close();
  fadingOutFrame = null;
  if (activeTrack) {
    activeTrack.currentFrame?.close();
    activeTrack.track.dispose();
    activeTrack = null;
  }
  releaseFallbackUrl(fallbackA.value.handle);
  releaseFallbackUrl(fallbackB.value.handle);
});
</script>

<template>
  <div class="pet-renderer">
    <canvas
      v-show="!usingFallback"
      ref="canvasRef"
      class="pet-canvas"
      :width="CANVAS_W"
      :height="CANVAS_H"
      aria-label="赛博桌面小人动画舞台"
    />

    <template v-if="usingFallback">
      <img
        v-if="fallbackA.url"
        :src="fallbackA.url"
        alt="赛博桌面小人"
        class="pet-fallback-img"
        :class="{ 'is-visible': fallbackA.visible }"
        draggable="false"
      />
      <img
        v-if="fallbackB.url"
        :src="fallbackB.url"
        alt="赛博桌面小人"
        class="pet-fallback-img"
        :class="{ 'is-visible': fallbackB.visible }"
        draggable="false"
      />
    </template>

    <div v-if="initialLoading" class="pet-loading" aria-hidden="true">
      <span class="pet-loading-dot" />
    </div>
  </div>
</template>

<style scoped>
.pet-renderer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.pet-canvas,
.pet-fallback-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
}

.pet-fallback-img {
  opacity: 0;
  transition: opacity 260ms ease;
}

.pet-fallback-img.is-visible {
  opacity: 1;
}

.pet-loading {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.pet-loading-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--accent-cyan);
  opacity: 0.7;
  animation: pulseLoad 1s ease-in-out infinite alternate;
}

@keyframes pulseLoad {
  from {
    transform: scale(0.8);
    opacity: 0.35;
  }
  to {
    transform: scale(1.2);
    opacity: 0.9;
  }
}
</style>
