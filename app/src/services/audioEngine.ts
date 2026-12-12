import type { SfxName } from '@/types/pet';
import { sfxUrl } from '@/utils/assets';

const STORAGE_KEY = 'cyber-pet:audio';
const PREWARM_SFX: SfxName[] = ['muyu-knock', 'boing', 'pop'];

interface AudioSettings {
  muted: boolean;
  volume: number;
}

type AudioListener = (settings: AudioSettings) => void;

function readSavedSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { muted: false, volume: 0.8 };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : 0.8;
    const muted = typeof parsed.muted === 'boolean' ? parsed.muted : false;
    return { muted, volume };
  } catch {
    return { muted: false, volume: 0.8 };
  }
}

function saveSettings(settings: AudioSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bufferCache = new Map<SfxName, AudioBuffer>();
  private loadingBuffers = new Map<SfxName, Promise<AudioBuffer | null>>();
  private settings: AudioSettings =
    typeof window !== 'undefined' ? readSavedSettings() : { muted: false, volume: 0.8 };
  private listeners = new Set<AudioListener>();
  private prewarmed = false;
  private currentVoice: HTMLAudioElement | null = null;
  private voiceNotify: ((playing: boolean) => void) | null = null;

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitSettings(): void {
    const snapshot = this.getSettings();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private syncGain(): void {
    if (!this.masterGain || !this.ctx) return;
    const target = this.settings.muted ? 0 : this.settings.volume;
    this.masterGain.gain.setValueAtTime(target, this.ctx.currentTime);
  }

  setMuted(muted: boolean): void {
    this.settings.muted = muted;
    saveSettings(this.settings);
    this.syncGain();
    if (muted) {
      this.stopVoice();
    }
    this.emitSettings();
  }

  toggleMute(): boolean {
    this.setMuted(!this.settings.muted);
    return this.settings.muted;
  }

  setVolume(volume: number): void {
    const clamped = Math.min(1, Math.max(0, volume));
    this.settings.volume = clamped;
    if (clamped > 0 && this.settings.muted) {
      this.settings.muted = false;
    }
    saveSettings(this.settings);
    this.syncGain();
    if (this.currentVoice) {
      this.currentVoice.volume = clamped;
    }
    this.emitSettings();
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = getAudioContextConstructor();
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      const gain = ctx.createGain();
      gain.gain.value = this.settings.muted ? 0 : this.settings.volume;
      gain.connect(ctx.destination);
      this.ctx = ctx;
      this.masterGain = gain;
      return ctx;
    } catch {
      return null;
    }
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (!this.prewarmed) {
      this.prewarmed = true;
      for (const name of PREWARM_SFX) {
        void this.loadSfxBuffer(name);
      }
    }
  }

  private async loadSfxBuffer(name: SfxName): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(name);
    if (cached) return cached;

    const existing = this.loadingBuffers.get(name);
    if (existing) return existing;

    const task = (async (): Promise<AudioBuffer | null> => {
      const ctx = this.ensureContext();
      if (!ctx) return null;
      try {
        const res = await fetch(sfxUrl(name));
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.bufferCache.set(name, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loadingBuffers.delete(name);
      }
    })();

    this.loadingBuffers.set(name, task);
    return task;
  }

  private playFallbackElement(url: string): void {
    if (typeof Audio === 'undefined' || this.settings.muted || this.settings.volume <= 0) {
      return;
    }
    try {
      const audio = new Audio(url);
      audio.volume = this.settings.volume;
      void audio.play().catch(() => {});
    } catch {
      // Ignore autoplay blocks
    }
  }

  playSfx(name: SfxName): void {
    if (this.settings.muted || this.settings.volume <= 0) return;
    this.unlock();

    const ctx = this.ensureContext();
    const gain = this.masterGain;
    const cached = this.bufferCache.get(name);

    if (ctx && gain && cached) {
      try {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        const source = ctx.createBufferSource();
        source.buffer = cached;
        source.connect(gain);
        source.start(0);
        return;
      } catch {
        // Fallback below
      }
    }

    // Play immediately via HTMLAudioElement on cold cache, while warming WebAudio buffer
    this.playFallbackElement(sfxUrl(name));
    void this.loadSfxBuffer(name);
  }

  stopVoice(): void {
    if (this.currentVoice) {
      try {
        this.currentVoice.pause();
        this.currentVoice.currentTime = 0;
      } catch {
        // Ignore
      }
      this.currentVoice = null;
    }
    if (this.voiceNotify) {
      this.voiceNotify(false);
      this.voiceNotify = null;
    }
  }

  playVoice(url: string, onPlayingChange?: (playing: boolean) => void): void {
    this.stopVoice();
    if (typeof Audio === 'undefined' || this.settings.muted || this.settings.volume <= 0) {
      onPlayingChange?.(false);
      return;
    }

    try {
      const audio = new Audio(url);
      audio.volume = this.settings.volume;
      this.currentVoice = audio;
      this.voiceNotify = onPlayingChange ?? null;

      const finish = () => {
        if (this.currentVoice === audio) {
          this.currentVoice = null;
          this.voiceNotify?.(false);
          this.voiceNotify = null;
        }
      };

      audio.addEventListener('ended', finish, { once: true });
      audio.addEventListener('error', finish, { once: true });
      onPlayingChange?.(true);
      void audio.play().catch(() => finish());
    } catch {
      onPlayingChange?.(false);
    }
  }
}

export const audioEngine = new AudioEngine();
