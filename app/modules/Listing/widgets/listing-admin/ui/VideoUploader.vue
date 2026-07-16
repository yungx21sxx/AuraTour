<script setup lang="ts">
  import type { VideoUploadResponse } from '#shared/types/response/listing-update-data.response';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';

  type FormValidationResult = {
    valid: boolean;
  };

  type FormInstance = {
    validate: () => Promise<FormValidationResult>;
  };

  const { listing, initListingData } = useListing();

  const loaded = ref(false);
  const videoTitle = ref<string | null>(null);
  const videoFile = ref<File | null>(null);
  const formRef = ref<FormInstance | null>(null);
  const videoUploading = ref(false);
  const videoProcessing = ref(false);
  const uploadProgress = ref(0);
  const deleteLoading = ref(false);
  const currentVideos = computed(() => listing.value?.videos ?? []);

  const formRules = {
    title: [(value: string) => !!value || 'Введите заголовок.'],
    video: [(value: File) => !!value || 'Загрузите видео.'],
  };

  onMounted(() => {
    loaded.value = true;
  });

  async function reloadListing() {
    if (!listing.value?.id) {
      return;
    }

    const updatedListing = await $fetch(`/api/listing/${listing.value.id}`);
    initListingData(updatedListing);
  }

  async function onSubmit() {
    if (!formRef.value) {
      console.error('Form ref is not defined');
      return;
    }

    const { valid } = await formRef.value.validate();
    if (!valid) {
      return;
    }

    if (!videoFile.value || !listing.value?.id || !videoTitle.value) {
      alert('Заполните форму и выберите файл для загрузки.');
      return;
    }

    const formData = new FormData();
    formData.append('video', videoFile.value);
    formData.append('title', videoTitle.value);
    formData.append('listingId', String(listing.value.id));

    try {
      videoUploading.value = true;
      uploadProgress.value = 0;

      const response = await new Promise<VideoUploadResponse>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/video/upload');
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            uploadProgress.value = Math.round((event.loaded / event.total) * 100);
          }
        };
        xhr.onload = () => {
          if (xhr.status === 200) {
            resolve(JSON.parse(xhr.response));
            return;
          }

          reject(new Error(`Ошибка загрузки: ${xhr.statusText}`));
        };
        xhr.onerror = () => reject(new Error('Ошибка сети.'));
        xhr.send(formData);
      });

      if (!response) {
        throw new Error('Видео не было загружено');
      }

      videoProcessing.value = true;
      await reloadListing();
      alert('Видео успешно загружено и обработано.');
    } catch (error: unknown) {
      const message =
        typeof error === 'object' &&
        error !== null &&
        'data' in error &&
        typeof error.data === 'object' &&
        error.data !== null &&
        'message' in error.data &&
        typeof error.data.message === 'string'
          ? error.data.message
          : 'Ошибка загрузки видео.';

      alert(message);
    } finally {
      videoUploading.value = false;
      videoProcessing.value = false;
      uploadProgress.value = 0;
      videoTitle.value = null;
      videoFile.value = null;
    }
  }

  async function deleteVideo(videoId: number) {
    if (!listing.value?.id) {
      return;
    }

    try {
      deleteLoading.value = true;
      await $fetch(`/api/video/${videoId}`, {
        method: 'DELETE',
      });
      await reloadListing();
    } catch (error) {
      const message =
        typeof error === 'object' &&
        error !== null &&
        'data' in error &&
        typeof error.data === 'object' &&
        error.data !== null &&
        'message' in error.data &&
        typeof error.data.message === 'string'
          ? error.data.message
          : 'Ошибка удаления видео.';

      alert(message);
    } finally {
      deleteLoading.value = false;
    }
  }
</script>

<template>
  <v-card v-if="loaded && listing" class="mb-4">
    <v-card-title>Загрузка видео</v-card-title>
    <v-card-text>
      Видео загружать не обязательно. Введите заголовок для видео, затем загрузите сам файл. Видео
      добавляются по одному. Максимальный размер файла 500 МБ. Пока видео не обработалось, больше
      ничего не загружайте, это замедлит обработку в разы. Не спешите, когда оно обработается,
      просто само появится на странице, можете периодически ее перезагружать.
    </v-card-text>
    <v-card-item>
      <v-form ref="formRef" @submit.prevent="onSubmit">
        <v-text-field
          v-model="videoTitle"
          :rules="formRules.title"
          required
          class="mt-2"
          label="Заголовок"
          variant="outlined"
        />
        <v-file-input
          v-model="videoFile"
          :rules="formRules.video"
          show-size
          required
          label="Видео"
          variant="outlined"
          accept="video/*"
        />
        <div v-if="uploadProgress > 0" class="progress mt-2">
          <v-progress-linear :model-value="uploadProgress" color="blue" />
          <p>{{ uploadProgress }}% Загружено</p>
        </div>
        <div v-if="uploadProgress === 100" class="mt-2 text-info">
          <p>Видео обрабатывается... Можете пока покинуть страницу</p>
        </div>
        <BtnPrimary :loading="videoUploading || videoProcessing" type="submit">
          Загрузить
        </BtnPrimary>
      </v-form>
    </v-card-item>
    <div v-if="currentVideos.length > 0">
      <v-card v-for="video of currentVideos" :key="video.id">
        <v-card-title>{{ video.title }}</v-card-title>
        <v-card-text>Длина: {{ video.formatedDuration }}</v-card-text>

        <video class="player" controls preload="metadata" playsinline>
          <source :src="video.url" type="video/mp4" />
          Ваш браузер не поддерживает HTML5-видео.
        </video>

        <v-card-actions>
          <v-btn :loading="deleteLoading" color="red" @click="deleteVideo(video.id)">
            Удалить
          </v-btn>
        </v-card-actions>
      </v-card>
    </div>
  </v-card>
</template>

<style scoped lang="scss">
  .player {
    width: 100%;
    aspect-ratio: 16 / 9;
  }

  .progress {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
</style>
