<script setup lang="ts">
  import { mdiHeart, mdiHeartOutline, mdiShareVariant } from '@mdi/js';
  import ListingAncors from '~/modules/Listing/widgets/listing-page/ui/ListingAncors.vue';
  import useFavorites from '~/components/pages/Favorites/useFavorites';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const { isMobile } = useDevice();
  const { listing, listingSourceType, aleanListing } = useListing();
  const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites();
  const inFavorite = computed(() => {
    const isManual = listingSourceType.value === 'MANUAL';
    return favoriteListingIDs.value.includes(isManual ? listing.value.id : aleanListing.value.id);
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
        @click="addToFavorites(listing.id)"
        >Сохранить</v-btn
      >
      <v-btn v-else variant="text" :prepend-icon="mdiHeart" @click="removeFromFavorites(listing.id)"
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
