import { onScopeDispose, ref } from 'vue';
import type { ParticleItem, ParticleMotion, ParticleSpriteName } from '@/types/pet';
import { particleUrl } from '@/utils/assets';

const MAX_ACTIVE_PARTICLES = 32;

export interface SpawnParticleOptions {
  size?: number;
  motion?: ParticleMotion;
  driftX?: number;
  rotateDeg?: number;
  durationMs?: number;
}

export function useParticles() {
  const particles = ref<ParticleItem[]>([]);
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  let nextId = 1;

  function removeParticle(id: number): void {
    const timer = timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.delete(id);
    }
    particles.value = particles.value.filter((item) => item.id !== id);
  }

  function spawn(
    sprite: ParticleSpriteName,
    x: number,
    y: number,
    options: SpawnParticleOptions = {}
  ): number {
    const id = nextId++;
    const durationMs = options.durationMs ?? 960;
    const item: ParticleItem = {
      id,
      src: particleUrl(sprite),
      x,
      y,
      size: options.size ?? 72,
      driftX: options.driftX ?? (Math.random() - 0.5) * 34,
      rotateDeg: options.rotateDeg ?? (Math.random() - 0.5) * 18,
      durationMs,
      motion: options.motion ?? 'float',
    };

    const nextList = [...particles.value, item];
    if (nextList.length > MAX_ACTIVE_PARTICLES) {
      const dropped = nextList.shift();
      if (dropped) {
        const droppedTimer = timers.get(dropped.id);
        if (droppedTimer !== undefined) {
          clearTimeout(droppedTimer);
          timers.delete(dropped.id);
        }
      }
    }
    particles.value = nextList;

    const timer = setTimeout(() => {
      removeParticle(id);
    }, durationMs + 40);
    timers.set(id, timer);
    return id;
  }

  function burst(
    sprites: ParticleSpriteName[],
    x: number,
    y: number,
    count = 4,
    spreadPx = 42
  ): void {
    if (sprites.length === 0) return;
    for (let i = 0; i < count; i++) {
      const sprite = sprites[i % sprites.length]!;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = spreadPx * (0.4 + Math.random() * 0.7);
      const px = x + Math.cos(angle) * dist * 0.65;
      const py = y + Math.sin(angle) * dist * 0.45;
      spawn(sprite, px, py, {
        size: 52 + Math.round(Math.random() * 20),
        motion: 'burst',
        driftX: Math.cos(angle) * 44,
        rotateDeg: (Math.random() - 0.5) * 28,
        durationMs: 880 + Math.round(Math.random() * 220),
      });
    }
  }

  function clear(): void {
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
    particles.value = [];
  }

  onScopeDispose(clear);

  return {
    particles,
    spawn,
    burst,
    clear,
  };
}
