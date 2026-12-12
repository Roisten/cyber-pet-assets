import { onScopeDispose, readonly, ref } from 'vue';
import { audioEngine } from '@/services/audioEngine';

export function useAudioSettings() {
  const initial = audioEngine.getSettings();
  const muted = ref<boolean>(initial.muted);
  const volume = ref<number>(initial.volume);

  const unsubscribe = audioEngine.subscribe((next) => {
    muted.value = next.muted;
    volume.value = next.volume;
  });

  onScopeDispose(unsubscribe);

  return {
    muted: readonly(muted),
    volume: readonly(volume),
    toggleMute: () => audioEngine.toggleMute(),
    setMuted: (val: boolean) => audioEngine.setMuted(val),
    setVolume: (val: number) => audioEngine.setVolume(val),
    unlock: () => audioEngine.unlock(),
  };
}
