<script setup lang="ts">
import type { IListingItemResponse } from '#shared/types/response/listing.response'

const props = defineProps<{
  listing: IListingItemResponse
  modal?: boolean
  external?: boolean
}>()

const route = useRoute()

const linkPath
  = props.listing.sourceType === 'MANUAL'
    ? `/listing/${props.listing.id}`
    : `/hotel/${props.listing.CID}`

const link = computed(() => ({
  path: linkPath,
  query: { ...route.query }
}))
</script>

<template>
  <NuxtLink class="w-[280px] text-secondary-900 cursor-pointer" :href="link">
    <img
      v-if="listing.photos.length"
      class="h-[170px] rounded-2xl object-cover w-full"
      loading="lazy"
      :alt="listing.title"
      :src="listing.photos[0]"
    >

    <div class="mt-2">
      <div class="text-base font-semibold mb-2 overflow-hidden whitespace-nowrap text-ellipsis">
        {{ listing.title }}
      </div>

      <div class="flex mt-1 items-center gap-1 text-sm text-secondary-500 -ml-1 mb-4">
        <UIcon name="i-lucide-map-pin" class="size-5 text-primary-700" />
        <div>{{ listing.city }}, {{ listing.seaDistance }}</div>
      </div>

      <div class="flex mb-2 gap-0.5">
        <span class="font-semibold text-secondary-500">
          {{ listing.minPrice > 0 ? `от ${listing.minPrice.toLocaleString('ru-RU')} ₽` : 'по запросу' }}
        </span>
        <template v-if="listing.minPrice > 0">
          <UIcon name="i-lucide-dot" class="size-6 text-secondary-500" />
          <span class="text-secondary-500 font-normal leading-6 flex items-center">в сутки</span>
        </template>
      </div>
    </div>
  </NuxtLink>
</template>
