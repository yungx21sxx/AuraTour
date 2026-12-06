<script setup lang="ts">
import useFavorites from '~/common/stores/useFavorites'
import { useListingGallery } from '~/modules/Listing/features/listing-gallery'
import ListingShareMenu from '~/modules/Listing/widgets/listing-page/ui/ListingShareMenu.vue'

const emits = defineEmits(['onClose'])
const { isMobile } = useDevice()
const { listingId } = useListingGallery()
const shareOpen = ref(false)

const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites()
const inFavorite = computed(() => favoriteListingIDs.value.includes(listingId.value))

const shareUrl = computed(() => {
  if (!import.meta.client)
    return ''
  return window.location.href
})
</script>

<template>
  <header
    class="flex min-h-12 items-center justify-between gap-2 border-b border-neutral-300 bg-neutral-100 px-2"
  >
    <UButton variant="ghost" color="neutral" @click="emits('onClose')">
      <template #leading>
        <UIcon name="i-lucide-chevron-left" class="size-5" />
      </template>
      Назад
    </UButton>

    <div class="flex items-center gap-1">
      <template v-if="isMobile">
        <UButton
          v-if="!inFavorite"
          color="neutral"
          variant="ghost"
          square
          aria-label="Сохранить"
          @click="addToFavorites(listingId)"
        >
          <UIcon name="i-lucide-heart" class="size-[22px]" />
        </UButton>
        <UButton
          v-else
          color="neutral"
          variant="ghost"
          square
          aria-label="В избранном"
          @click="removeFromFavorites(listingId)"
        >
          <UIcon name="i-lucide-heart" class="size-[22px] [&_path]:fill-current" />
        </UButton>
      </template>
      <template v-else>
        <UButton
          v-if="!inFavorite"
          variant="ghost"
          color="neutral"
          @click="addToFavorites(listingId)"
        >
          <template #leading>
            <UIcon name="i-lucide-heart" class="size-5" />
          </template>
          Сохранить
        </UButton>
        <UButton v-else variant="ghost" color="neutral" @click="removeFromFavorites(listingId)">
          <template #leading>
            <UIcon name="i-lucide-heart" class="size-5 [&_path]:fill-current" />
          </template>
          Сохранено
        </UButton>
      </template>

      <UPopover v-model:open="shareOpen" :ui="{ content: 'p-1' }">
        <UButton
          :variant="isMobile ? 'ghost' : 'ghost'"
          :color="isMobile ? 'neutral' : 'neutral'"
          :square="isMobile"
          :aria-label="isMobile ? 'Поделиться' : undefined"
        >
          <template v-if="isMobile" #default>
            <UIcon name="i-lucide-share-2" class="size-[22px]" />
          </template>
          <template v-else #leading>
            <UIcon name="i-lucide-share-2" class="size-5" />
          </template>
          <template v-if="!isMobile" #default>
            Поделиться
          </template>
        </UButton>
        <template #content>
          <ListingShareMenu :url="shareUrl" @close="shareOpen = false" />
        </template>
      </UPopover>
    </div>
  </header>
</template>
