<script setup lang="ts">
  import { mdiHeart, mdiHeartOutline, mdiShareVariant } from '@mdi/js';
  import ListingAncors from '~/modules/Listing/widgets/listing-page/ui/ListingAncors.vue';
  import useFavorites from '~/common/stores/useFavorites';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const { isMobile } = useDevice();
  const { mainListingData } = useListing();
  const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites();
  const listingId = computed(() => mainListingData.value?.id ?? 0);
  const inFavorite = computed(() => {
    return listingId.value > 0 && favoriteListingIDs.value.includes(listingId.value);
  });

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert('Ссылка скопирована в буфер обмена');
    } catch (err) {
      console.error('Ошибка при копировании: ', err);
    }
  }
</script>

<template>
  <div class="nav">
    <ListingAncors />
    <div v-if="!isMobile" class="nav__actions">
      <v-btn
        v-if="!inFavorite"
        variant="text"
        :prepend-icon="mdiHeartOutline"
        @click="addToFavorites(listingId)"
        >Сохранить</v-btn
      >
      <v-btn v-else variant="text" :prepend-icon="mdiHeart" @click="removeFromFavorites(listingId)"
        >Сохранено</v-btn
      >
      <v-menu>
        <template #activator="{ props }">
          <v-btn v-bind="props" variant="text" :prepend-icon="mdiShareVariant">Поделиться</v-btn>
        </template>
        <v-list>
          <v-list-item>
            <v-btn @click="copyToClipboard">Скопировать ссылку</v-btn>
          </v-list-item>
        </v-list>
      </v-menu>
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
      //@media screen and (max-width: 770px){
      //	display: none;
      //}
    }
  }
</style>
