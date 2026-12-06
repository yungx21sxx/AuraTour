<script setup lang="ts">
import useFavorites from '~/common/stores/useFavorites'
import useListing from '~/modules/Listing/entities/listing/model/useListing'
import ListingAncors from '~/modules/Listing/widgets/listing-page/ui/ListingAncors.vue'
import ListingShareMenu from '~/modules/Listing/widgets/listing-page/ui/ListingShareMenu.vue'

const { isMobile } = useDevice()
const { mainListingData } = useListing()
const shareOpen = ref(false)
const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites()
const listingId = computed(() => mainListingData.value?.id ?? 0)
const inFavorite = computed(() => listingId.value > 0 && favoriteListingIDs.value.includes(listingId.value))

const shareUrl = computed(() => {
  if (!import.meta.client)
    return ''
  return window.location.href
})
const shareTitle = computed(() => mainListingData.value?.title ?? '')
</script>

<template>
  <div class="nav">
    <ListingAncors />
    <div v-if="!isMobile" class="nav__actions">
      <UButton v-if="!inFavorite" variant="ghost" color="neutral" @click="addToFavorites(listingId)">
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
      <UPopover v-model:open="shareOpen" :ui="{ content: 'p-1' }">
        <UButton variant="ghost" color="neutral">
          <template #leading>
            <UIcon name="i-lucide-share-2" class="size-5" />
          </template>
          Поделиться
        </UButton>
        <template #content>
          <ListingShareMenu :url="shareUrl" :title="shareTitle" @close="shareOpen = false" />
        </template>
      </UPopover>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .nav {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: -4px;

    &__actions {
      display: flex;
      align-items: center;
    }
  }
</style>
