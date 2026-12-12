export type SpriteState =
  | 'idle'
  | 'angry'
  | 'hype'
  | 'sad'
  | 'sleep'
  | 'poke'
  | 'pat'
  | 'dizzy';

export type PetState = SpriteState | 'breathe' | 'muyu';

export type RenderMode = 'sprite' | 'breathe' | 'muyu';

export type BreathePreset = '4-6' | '4-7-8';

export type BreathePhase = 'inhale' | 'hold' | 'exhale';

export type MuyuTextMode = 'gongde' | 'huiben' | 'mixed';

export type AutoKnockSpeed = 1200 | 750 | 450;

export type SfxName =
  | 'muyu-knock'
  | 'pop'
  | 'boing'
  | 'sparkle'
  | 'descend'
  | 'snore';

export type ParticleSpriteName =
  | 'anger'
  | 'beitao'
  | 'exclaim'
  | 'gongde'
  | 'heart'
  | 'huiben'
  | 'question'
  | 'star-cyan'
  | 'star-gold'
  | 'star-pink'
  | 'sweat'
  | 'zhangting'
  | 'zzz';

export type ParticleMotion = 'float' | 'burst' | 'drift';

export type QuoteCategory = PetState | 'wakeup' | 'any';

export interface QuoteItem {
  id: string;
  text: string;
  states: QuoteCategory[];
  /**
   * 预留原声音频字段：例如 '/assets/extras/voice/quote-01.mp3' 或同源路径，
   * 当音频到位后，系统将优先播放该原声替代默认气泡音效。
   */
  audio?: string;
}

export interface SpriteStateMeta {
  name: SpriteState;
  label: string;
  hint: string;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  rows: number;
  frameCount: number;
  fps: number;
  loop: boolean;
  durationMs: number;
  auraRgb: string;
}

export interface ParticleItem {
  id: number;
  src: string;
  x: number;
  y: number;
  size: number;
  driftX: number;
  rotateDeg: number;
  durationMs: number;
  motion: ParticleMotion;
}

export interface BreatheFrame {
  k: number;
  phase: BreathePhase;
  label: '吸气' | '屏息' | '呼气';
  remainSeconds: number;
  phaseProgress: number;
  cycleCount: number;
  haloScale: number;
  haloOpacity: number;
  haloBrightness: number;
  bodyTranslateY: number;
  bodyScale: number;
  bodyBrightness: number;
  shadowScale: number;
}
