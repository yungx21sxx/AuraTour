<script setup lang="ts">
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const { listingPhotos } = useListing();

  const currentPhoto = ref(0);
</script>

<template>
  <div class="gallery">
    <v-carousel v-model="currentPhoto" class="gallery__slider" hide-delimiter-background>
      <v-carousel-item v-for="photo of listingPhotos" :key="photo.id" :value="photo.id">
        <v-img :src="photo.urlFull" cover height="100%" />
      </v-carousel-item>
    </v-carousel>
    <div class="gallery__thumbs">
      <v-slide-group v-model="currentPhoto" show-arrows>
        <v-slide-group-item
          v-for="photo of listingPhotos"
          :key="photo.id"
          v-slot="{ isSelected }"
          :value="photo.id"
        >
          <v-card
            v-ripple
            :class="[
              'thumb',
              {
                thumb_active: isSelected,
              },
            ]"
            @click="currentPhoto = photo.id"
          >
            <v-img :src="photo.urlMin" aspect-ratio="1" cover height="60px" width="60px"></v-img>
          </v-card>
        </v-slide-group-item>
      </v-slide-group>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .gallery {
    &__slider {
      border-radius: 12px;
      margin-bottom: 16px;
      @media screen and (max-width: 630px) {
        height: 320px !important;
      }
    }

    &__thumbs {
      max-width: 750px;
      margin-bottom: 16px;
    }
  }

  .thumb {
    overflow: hidden;
    margin: 6px;
    border: 2px solid rgba(0, 0, 0, 0);
    transition: 0.3s ease;
    &_active {
      border: 2px solid #f2a30f;
    }
  }
</style>
