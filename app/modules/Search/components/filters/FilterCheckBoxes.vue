<script setup lang="ts">
  import type { IFilterProperty } from '~/modules/Search/types/response.types';
    import useShowListingCount from '~/common/lib/useShowListingCount';
  
  const showListingCount = useShowListingCount();
  const modelValue = defineModel<number[] | string[]>();

  const { show = true, variants } = defineProps<{
    title: string;
    variants: IFilterProperty[] | null;
    show?: boolean;
  }>();

  const open = ref(show);

  const items = computed(() =>
    (variants ?? []).map((variant) => ({
      label: variant.name,
      value: variant.id,
      count: variant.count,
      disabled: variant.count === 0,
    })),
  );

  function isChecked(value: number | string) {
    return (modelValue.value ?? []).some((item) => item === value);
  }

  function toggle(value: number | string, checked: boolean | 'indeterminate') {
    const current = modelValue.value ?? [];
    const next =
      checked === true
        ? current.some((item) => item === value)
          ? current
          : [...current, value]
        : current.filter((item) => item !== value);

    modelValue.value = next as number[] | string[];
  }
</script>

<template>
  <section class="border-b border-neutral-200 py-3">
    <button
      type="button"
      class="flex w-full items-center justify-between gap-3 py-1 text-left"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span class="text-sm font-semibold text-secondary-900">{{ title }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="size-[18px] shrink-0 text-secondary-400 transition-transform"
        :class="open ? 'rotate-180' : ''"
      />
    </button>

    <ul v-show="open" class="mt-1 flex flex-col">
      <li v-for="item in items" :key="String(item.value)">
        <label
          class="flex items-center gap-2.5 rounded-lg px-1 py-1.5"
          :class="item.disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:bg-neutral-100'"
        >
          <UCheckbox
            :model-value="isChecked(item.value)"
            :disabled="item.disabled"
            color="primary"
            size="sm"
            @update:model-value="toggle(item.value, $event)"
          />
          <span class="min-w-0 flex-1 truncate text-sm text-secondary-900">{{ item.label }}</span>
          <span
            v-if="showListingCount"
            class="shrink-0 text-xs tabular-nums text-secondary-500"
          >
            {{ item.count }}
          </span>
        </label>
      </li>
    </ul>
  </section>
</template>
