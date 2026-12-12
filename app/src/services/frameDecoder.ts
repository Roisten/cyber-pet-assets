import { SPRITE_STATE_META } from '@/data/petStates';
import type { SpriteState } from '@/types/pet';
import { animatedWebpUrl } from '@/utils/assets';

export interface DecodedFrameHandle {
  image: CanvasImageSource;
  close: () => void;
}

export interface DecodedSpriteTrack {
  state: SpriteState;
  frameCount: number;
  fps: number;
  loop: boolean;
  decodeFrame: (frameIndex: number) => Promise<DecodedFrameHandle | null>;
  dispose: () => void;
}

export interface FallbackAssetHandle {
  url: string;
  ephemeral: boolean;
}

interface ImageDecoderTrackInfo {
  frameCount?: number;
}

interface ImageDecoderLike {
  tracks: {
    ready: Promise<void>;
    selectedTrack: ImageDecoderTrackInfo | null;
  };
  decode: (options: {
    frameIndex: number;
    completeFramesOnly?: boolean;
  }) => Promise<{ image: CanvasImageSource & { close?: () => void } }>;
  close: () => void;
}

interface ImageDecoderCtorLike {
  new (init: {
    data: ArrayBuffer;
    type: string;
    preferAnimation?: boolean;
  }): ImageDecoderLike;
  isTypeSupported?: (type: string) => Promise<boolean>;
}

interface CachedAnimationBytes {
  arrayBuffer: ArrayBuffer;
  blob: Blob;
}

const bytesCache = new Map<SpriteState, CachedAnimationBytes>();
const inFlightBytes = new Map<SpriteState, Promise<CachedAnimationBytes | null>>();
const sharedObjectUrls = new Map<SpriteState, string>();
let imageDecoderSupportPromise: Promise<boolean> | null = null;
let prefetchedCommon = false;

function getImageDecoderCtor(): ImageDecoderCtorLike | null {
  const g = globalThis as typeof globalThis & {
    ImageDecoder?: ImageDecoderCtorLike;
  };
  return typeof g.ImageDecoder === 'function' ? g.ImageDecoder : null;
}

export function detectImageDecoderSupport(): Promise<boolean> {
  if (imageDecoderSupportPromise) return imageDecoderSupportPromise;

  imageDecoderSupportPromise = (async () => {
    const Ctor = getImageDecoderCtor();
    if (!Ctor || typeof Ctor.isTypeSupported !== 'function') {
      return false;
    }
    try {
      return await Ctor.isTypeSupported('image/webp');
    } catch {
      return false;
    }
  })();

  return imageDecoderSupportPromise;
}

export async function getAnimationBytes(
  state: SpriteState
): Promise<CachedAnimationBytes | null> {
  const cached = bytesCache.get(state);
  if (cached) return cached;

  const existing = inFlightBytes.get(state);
  if (existing) return existing;

  const task = (async (): Promise<CachedAnimationBytes | null> => {
    try {
      const res = await fetch(animatedWebpUrl(state));
      if (!res.ok) return null;
      const arrayBuffer = await res.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: 'image/webp' });
      const entry: CachedAnimationBytes = { arrayBuffer, blob };
      bytesCache.set(state, entry);
      return entry;
    } catch {
      return null;
    } finally {
      inFlightBytes.delete(state);
    }
  })();

  inFlightBytes.set(state, task);
  return task;
}

export async function createDecodedTrack(
  state: SpriteState
): Promise<DecodedSpriteTrack | null> {
  const supported = await detectImageDecoderSupport();
  const Ctor = getImageDecoderCtor();
  if (!supported || !Ctor) return null;

  const bytes = await getAnimationBytes(state);
  if (!bytes) return null;

  const meta = SPRITE_STATE_META[state];
  let decoder: ImageDecoderLike;
  try {
    // Pass a copy so browser decoding never detaches the cached ArrayBuffer
    decoder = new Ctor({
      data: bytes.arrayBuffer.slice(0),
      type: 'image/webp',
      preferAnimation: true,
    });
    await decoder.tracks.ready;
  } catch {
    return null;
  }

  const trackFrameCount = decoder.tracks.selectedTrack?.frameCount;
  const frameCount =
    typeof trackFrameCount === 'number' && trackFrameCount > 0
      ? trackFrameCount
      : meta.frameCount;

  let disposed = false;
  let decodeQueue: Promise<DecodedFrameHandle | null> = Promise.resolve(null);

  return {
    state,
    frameCount,
    fps: meta.fps,
    loop: meta.loop,
    decodeFrame(frameIndex: number): Promise<DecodedFrameHandle | null> {
      const next = decodeQueue.then(async () => {
        if (disposed) return null;
        try {
          const safeIndex = ((frameIndex % frameCount) + frameCount) % frameCount;
          const result = await decoder.decode({
            frameIndex: safeIndex,
            completeFramesOnly: true,
          });
          const frame = result.image;
          if (disposed) {
            frame.close?.();
            return null;
          }
          return {
            image: frame,
            close: () => {
              try {
                frame.close?.();
              } catch {
                // Ignore double-close
              }
            },
          };
        } catch {
          return null;
        }
      });
      decodeQueue = next.catch(() => null);
      return next;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      try {
        decoder.close();
      } catch {
        // Ignore close errors
      }
    },
  };
}

export async function acquireFallbackUrl(
  state: SpriteState,
  freshOneShot: boolean
): Promise<FallbackAssetHandle> {
  const bytes = await getAnimationBytes(state);
  if (!bytes || typeof URL.createObjectURL !== 'function') {
    return { url: animatedWebpUrl(state), ephemeral: false };
  }

  if (freshOneShot) {
    return {
      url: URL.createObjectURL(bytes.blob),
      ephemeral: true,
    };
  }

  let shared = sharedObjectUrls.get(state);
  if (!shared) {
    shared = URL.createObjectURL(bytes.blob);
    sharedObjectUrls.set(state, shared);
  }
  return { url: shared, ephemeral: false };
}

export function releaseFallbackUrl(handle: FallbackAssetHandle | null): void {
  if (!handle || !handle.ephemeral) return;
  if (typeof URL.revokeObjectURL === 'function') {
    try {
      URL.revokeObjectURL(handle.url);
    } catch {
      // Ignore revoke errors
    }
  }
}

export function prefetchCommonAnimations(): void {
  if (prefetchedCommon) return;
  prefetchedCommon = true;

  const warm = () => {
    const targets: SpriteState[] = ['poke', 'pat', 'hype', 'sad'];
    for (const s of targets) {
      void getAnimationBytes(s);
    }
  };

  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (
      window as Window & { requestIdleCallback: (cb: () => void) => number }
    ).requestIdleCallback(warm);
  } else {
    setTimeout(warm, 600);
  }
}
