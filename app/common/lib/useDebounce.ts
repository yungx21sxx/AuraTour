export function useDebounce<T extends (...args: unknown[]) => unknown>(fn: T, delay = 500) {
  const debounceTimer = ref<ReturnType<typeof setTimeout> | null>(null);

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
