import { getCurrentScope, onScopeDispose, ref } from 'vue';

export function useDebounce<T extends (...args: unknown[]) => unknown>(fn: T, delay = 500) {
  const debounceTimer = ref<ReturnType<typeof setTimeout> | null>(null);

  if (getCurrentScope()) {
    onScopeDispose(() => {
      if (!debounceTimer.value) return;
      clearTimeout(debounceTimer.value);
      debounceTimer.value = null;
    });
  }

  return (...args: Parameters<T>) => {
    if (debounceTimer.value) {
      clearTimeout(debounceTimer.value);
    }

    debounceTimer.value = setTimeout(() => {
      fn(...args);
      debounceTimer.value = null;
    }, delay);
  };
}
