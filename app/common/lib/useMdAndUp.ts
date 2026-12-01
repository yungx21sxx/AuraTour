import { useMediaQuery } from '@vueuse/core';

/** min-width: 960px */
export function useMdAndUp() {
  return useMediaQuery('(min-width: 960px)');
}
