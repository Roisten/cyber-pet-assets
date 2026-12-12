import type { ParticleSpriteName, SfxName, SpriteState } from '@/types/pet';

function getBaseUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `${getBaseUrl()}assets/${clean}`;
}

export function animatedWebpUrl(state: SpriteState): string {
  return assetUrl(`animated-webp/${state}.webp`);
}

export function spriteJsonUrl(state: SpriteState): string {
  return assetUrl(`sprite/${state}.json`);
}

export function layerUrl(filename: string): string {
  return assetUrl(`layers/${filename}`);
}

export function particleUrl(name: ParticleSpriteName): string {
  return assetUrl(`extras/sprites/${name}.png`);
}

export function sfxUrl(name: SfxName): string {
  return assetUrl(`extras/sfx/${name}.wav`);
}
