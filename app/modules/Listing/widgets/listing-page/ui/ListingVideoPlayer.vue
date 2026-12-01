<script setup lang="ts">
  import type { AccordionItem } from '@nuxt/ui';
  import VTitle from '~/common/ui/base/VTitle.vue';
  import { useListingStore } from '~/modules/Listing/entities/listing/model/useListingStore';

  type VideoItem = AccordionItem & {
    duration: string;
    url: string;
  };

  const listingStore = useListingStore();
  const hasError = ref(false);

  const items = computed<VideoItem[]>(() => {
    const videos = listingStore.listing?.videos ?? [];

    return videos.map((video) => ({
      label: video.title,
      value: String(video.id),
      icon: 'i-lucide-video',
      duration: video.formatedDuration,
      url: video.url,
    }));
  });

  function onVideoError(event: Event) {
    hasError.value = true;
    const element = event.target as HTMLVideoElement;
    console.error('Video error:', element.error);
  }
</script>

<template>
  <div>
    <VTitle title="Видео объекта" align="left" />
    <UAccordion
      type="multiple"
      :items="items"
      :unmount-on-hide="false"
      :ui="{
        root: 'flex flex-col gap-2',
        item: 'overflow-hidden rounded-xl border border-neutral-300 bg-neutral-50 last:border-b',
        trigger: 'rounded-none items-start gap-3 px-4 py-4 text-left',
        leadingIcon: 'mt-1 size-5 text-primary-700',
        trailingIcon: 'mt-1 size-5 text-secondary-500',
        label: 'min-w-0 flex-1',
        body: 'border-t border-neutral-300 px-4 pt-4 pb-4',
      }"
    >
      <template #default="{ item }">
        <span class="block text-xl font-medium text-secondary-900">{{ item.label }}</span>
        <span class="mt-1 block text-sm font-normal text-secondary-500">{{ item.duration }}</span>
      </template>
      <template #body="{ item }">
        <video class="aspect-video w-full" controls preload="metadata" playsinline>
          <source :src="item.url" type="video/mp4" @error="onVideoError" />
          Ваш браузер не поддерживает HTML5-видео.
        </video>
        <UAlert
          v-if="hasError"
          color="error"
          class="mt-2"
          description="Видео не удалось загрузить"
        />
      </template>
    </UAccordion>
  </div>
</template>
