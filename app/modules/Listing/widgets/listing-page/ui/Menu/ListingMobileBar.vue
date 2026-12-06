<script setup lang="ts">
import useFavorites from '~/common/stores/useFavorites'
import { useListingFromCatalog } from '~/common/navigation/listingFromCatalog'
import useListing from '~/modules/Listing/entities/listing/model/useListing'
import ListingShareMenu from '~/modules/Listing/widgets/listing-page/ui/ListingShareMenu.vue'

const router = useRouter()
const fromCatalog = useListingFromCatalog()
const { mainListingData } = useListing()
const shareOpen = ref(false)
const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites()

const listingId = computed(() => mainListingData.value?.id ?? 0)
const inFavorite = computed(() =>
  listingId.value > 0 && favoriteListingIDs.value.includes(listingId.value)
)

function goBack() {
  if (!fromCatalog.value)
    return
  router.back()
}

const shareUrl = computed(() => {
  if (!import.meta.client)
    return ''
  return window.location.href
})
const shareTitle = computed(() => mainListingData.value?.title ?? '')
</script>

<template>
  <header
    class="flex min-h-12 items-center justify-between gap-2 bg-white px-2"
  >
    <UButton
      variant="ghost"
      color="neutral"
      :disabled="!fromCatalog"
      @click="goBack"
    >
      <template #leading>
        <UIcon name="i-lucide-chevron-left" class="size-5" />
      </template>
      Назад
    </UButton>

    <div class="flex items-center gap-1">
      <UButton
        v-if="!inFavorite"
        color="neutral"
        variant="ghost"
        square
        aria-label="Сохранить"
        :disabled="listingId === 0"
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

      <UPopover v-model:open="shareOpen" :ui="{ content: 'p-1' }">
        <UButton variant="ghost" color="neutral" square aria-label="Поделиться">
          <UIcon name="i-lucide-share-2" class="size-[22px]" />
        </UButton>
        <template #content>
          <ListingShareMenu :url="shareUrl" :title="shareTitle" @close="shareOpen = false" />
        </template>
      </UPopover>
    </div>
  </header>
</template>
