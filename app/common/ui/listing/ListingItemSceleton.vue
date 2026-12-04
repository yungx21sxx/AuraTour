<script setup lang="ts">
import type { CatalogKind } from '~/modules/Search/stores/useSearchStore'

withDefaults(
  defineProps<{
    catalogKind?: CatalogKind
  }>(),
  {
    catalogKind: 'housing'
  }
)
</script>

<template>
  <article class="w-full">
    <USkeleton class="h-[170px] w-full rounded-2xl" />

    <div class="mt-3">
      <USkeleton class="mb-2 h-[27px] w-4/5 rounded-md" />

      <div class="-ml-1 mb-3 mt-1 flex items-center gap-1">
        <USkeleton class="size-5 shrink-0 rounded-full" />
        <USkeleton class="h-5 w-2/3 rounded-md" />
      </div>

      <div v-if="catalogKind === 'tours'" class="mb-2">
        <div class="flex items-center justify-between gap-2">
          <USkeleton class="h-6 w-28 rounded-md" />
          <div class="flex shrink-0 items-center gap-1">
            <USkeleton v-for="icon in 3" :key="icon" class="size-[18px] rounded-md" />
          </div>
        </div>
        <USkeleton class="mt-1 h-5 w-40 rounded-md" />
      </div>

      <div v-else class="mb-2 flex h-6 items-center gap-0.5">
        <USkeleton class="h-6 w-24 rounded-md" />
        <USkeleton class="size-6 shrink-0 rounded-full" />
        <USkeleton class="h-6 w-14 rounded-md" />
      </div>
    </div>
  </article>
</template>
