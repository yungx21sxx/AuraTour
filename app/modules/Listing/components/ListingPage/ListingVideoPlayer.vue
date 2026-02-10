<script setup lang="ts">
  import useListing from '~/modules/Listing/composables/useListing';
  import { mdiVideo } from '@mdi/js';
  import { VVideo } from 'vuetify/labs/components';

  const { listing } = useListing();
  const loaded = ref(false);

  onMounted(() => {
    loaded.value = true;
  });

  const hasError = ref(false);

  function onVideoError(e: Event) {
    hasError.value = true;

    const el = e.target as HTMLVideoElement;
    console.error('Video error:', el.error);
  }
</script>

<template>
  <div class="listing-block">
    <h2 class="info__title mb-4">Видео объекта</h2>
    <v-expansion-panels>
      <v-expansion-panel v-for="video of listing.videos" :key="video.id" elevation="0">
        <v-expansion-panel-title>
          <div>
            <div class="mb-2 text-xl font-500">{{ video.title }}</div>
            <p class="mb-4">{{ video.formatedDuration }}</p>
            <v-btn :prepend-icon="mdiVideo" variant="outlined">Смотреть</v-btn>
          </div>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <video class="player" controls preload="metadata" playsinline>
            <source :src="video.url" type="video/mp4" @error="onVideoError" />
            Ваш браузер не поддерживает HTML5-видео.
          </video>
          <v-alert v-if="hasError" type="error" class="video-error">
            Видео не удалось загрузить
          </v-alert>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>

<style scoped lang="scss">
  .player {
    width: 100%;
    aspect-ratio: 16 / 9;
  }
</style>
