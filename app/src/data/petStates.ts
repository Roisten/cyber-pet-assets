import type { PetState, SpriteState, SpriteStateMeta } from '@/types/pet';
import { spriteJsonUrl } from '@/utils/assets';

export const SPRITE_STATE_META: Record<SpriteState, SpriteStateMeta> = {
  idle: {
    name: 'idle',
    label: '待机陪伴',
    hint: '单击互动 · 长按摸头 · 晃动发晕 · 连戳会发火',
    frameWidth: 420,
    frameHeight: 741,
    cols: 8,
    rows: 8,
    frameCount: 60,
    fps: 12,
    loop: true,
    durationMs: 5000,
    auraRgb: '64, 214, 255',
  },
  angry: {
    name: 'angry',
    label: '暴躁训话',
    hint: '哼！别光盯着我戳了，快去看盘！',
    frameWidth: 420,
    frameHeight: 665,
    cols: 8,
    rows: 6,
    frameCount: 48,
    fps: 12,
    loop: true,
    durationMs: 4000,
    auraRgb: '255, 92, 108',
  },
  hype: {
    name: 'hype',
    label: '打鸡血',
    hint: '红盘冲锋！涨停板在招手，心态拉满！',
    frameWidth: 420,
    frameHeight: 713,
    cols: 8,
    rows: 6,
    frameCount: 48,
    fps: 12,
    loop: true,
    durationMs: 4000,
    auraRgb: '255, 118, 178',
  },
  sad: {
    name: 'sad',
    label: '套牢回血',
    hint: '先抱抱自己，熬过寒冬就是春风',
    frameWidth: 420,
    frameHeight: 763,
    cols: 8,
    rows: 8,
    frameCount: 60,
    fps: 12,
    loop: true,
    durationMs: 5000,
    auraRgb: '92, 164, 255',
  },
  sleep: {
    name: 'sleep',
    label: '休眠养神',
    hint: '闭盘休息中…点一下屏幕把她叫醒',
    frameWidth: 420,
    frameHeight: 603,
    cols: 8,
    rows: 8,
    frameCount: 60,
    fps: 12,
    loop: true,
    durationMs: 5000,
    auraRgb: '124, 152, 224',
  },
  poke: {
    name: 'poke',
    label: 'Q弹互动',
    hint: '哎呀，被戳了一下！',
    frameWidth: 420,
    frameHeight: 649,
    cols: 8,
    rows: 4,
    frameCount: 29,
    fps: 12,
    loop: false,
    durationMs: Math.round((29 / 12) * 1000),
    auraRgb: '92, 225, 230',
  },
  pat: {
    name: 'pat',
    label: '摸头安慰',
    hint: '乖乖摸摸头，压力退散~',
    frameWidth: 420,
    frameHeight: 784,
    cols: 8,
    rows: 4,
    frameCount: 31,
    fps: 12,
    loop: false,
    durationMs: Math.round((31 / 12) * 1000),
    auraRgb: '255, 148, 198',
  },
  dizzy: {
    name: 'dizzy',
    label: '晕头转向',
    hint: '晃得 K 线都要转成螺旋桨啦…',
    frameWidth: 420,
    frameHeight: 632,
    cols: 8,
    rows: 6,
    frameCount: 48,
    fps: 12,
    loop: true,
    durationMs: 4000,
    auraRgb: '255, 206, 92',
  },
};

export interface StateDisplayInfo {
  label: string;
  hint: string;
  auraRgb: string;
}

export const PET_STATE_DISPLAY: Record<PetState, StateDisplayInfo> = {
  ...SPRITE_STATE_META,
  breathe: {
    label: '同频深呼吸',
    hint: '跟随光环起落呼吸，把焦虑呼出体外',
    auraRgb: '78, 224, 240',
  },
  muyu: {
    label: '赛博敲木鱼',
    hint: '点击木鱼或按空格键敲击 · 连敲连响',
    auraRgb: '245, 196, 81',
  },
};

const jsonMetaCache = new Map<SpriteState, SpriteStateMeta>();

export async function fetchSpriteMeta(state: SpriteState): Promise<SpriteStateMeta> {
  const cached = jsonMetaCache.get(state);
  if (cached) return cached;

  const fallback = SPRITE_STATE_META[state];
  try {
    const res = await fetch(spriteJsonUrl(state));
    if (!res.ok) {
      jsonMetaCache.set(state, fallback);
      return fallback;
    }
    const raw = (await res.json()) as Partial<SpriteStateMeta>;
    const frameCount = typeof raw.frameCount === 'number' ? raw.frameCount : fallback.frameCount;
    const fps = typeof raw.fps === 'number' && raw.fps > 0 ? raw.fps : fallback.fps;
    const merged: SpriteStateMeta = {
      ...fallback,
      frameWidth: typeof raw.frameWidth === 'number' ? raw.frameWidth : fallback.frameWidth,
      frameHeight: typeof raw.frameHeight === 'number' ? raw.frameHeight : fallback.frameHeight,
      cols: typeof raw.cols === 'number' ? raw.cols : fallback.cols,
      rows: typeof raw.rows === 'number' ? raw.rows : fallback.rows,
      frameCount,
      fps,
      loop: typeof raw.loop === 'boolean' ? raw.loop : fallback.loop,
      durationMs: Math.round((frameCount / fps) * 1000),
    };
    jsonMetaCache.set(state, merged);
    return merged;
  } catch {
    jsonMetaCache.set(state, fallback);
    return fallback;
  }
}
