<script setup lang="ts">
      import ListingAncors from '~/modules/Listing/widgets/listing-page/ui/ListingAncors.vue';
  import useFavorites from '~/common/stores/useFavorites';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const { isMobile } = useDevice();
  const { mainListingData } = useListing();
  const shareOpen = ref(false);
  const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites();
  const listingId = computed(() => mainListingData.value?.id ?? 0);
  const inFavorite = computed(() => listingId.value > 0 && favoriteListingIDs.value.includes(listingId.value));

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert('Ссылка скопирована в буфер обмена');
      shareOpen.value = false;
    } catch (err) {
      console.error('Ошибка при копировании: ', err);
    }
  }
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
          <UButton variant="ghost" color="neutral" class="w-full justify-start" @click="copyToClipboard">
            Скопировать ссылку
          </UButton>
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