import { onScopeDispose, ref } from 'vue';

export function useVisibility() {
  const isVisible = ref<boolean>(
    typeof document !== 'undefined' ? !document.hidden : true
  );

  if (typeof document !== 'undefined') {
    const handleVisibilityChange = () => {
      isVisible.value = !document.hidden;
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    onScopeDispose(() => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    });
  }

  return { isVisible };
}
