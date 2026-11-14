import type { WatchSource } from 'vue';

// Селектор гостей меняет возраст по шагам. Ждём паузу, чтобы не слать расчёт на каждый шаг.
export function watchCheckoutInput(source: WatchSource | WatchSource[], effect: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(
    source,
    () => {
      if (timer) {
        clearTimeout(timer);
      }

      timer = setTimeout(() => {
        effect();
      }, 300);
    },
    { deep: true },
  );

  onScopeDispose(() => {
    if (timer) {
      clearTimeout(timer);
    }
  });
}
