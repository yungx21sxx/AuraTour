<script setup lang="ts">
  import { mdiClose, mdiRotateLeft, mdiRotateRight } from '@mdi/js';
  import { VueDraggableNext } from 'vue-draggable-next';
  import type { PhotoUploadResponse } from '#shared/types/response/listing-update-data.response';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';

  defineProps<{
    preview?: boolean;
  }>();

  const photos = defineModel<PhotoUploadResponse[]>({
    required: true,
  });

  const filesLoading = ref(false);
  const files = ref<File[]>([]);

  async function uploadPhotos() {
    const formData = new FormData();
    if (files.value.length === 0) {
      alert('Необходимо загрузить фотографии');
      return;
    }
    for (let i = 0; i < files.value.length; i++) {
      const file = files.value[i];
      if (!file) {
        continue;
      }
      formData.append(`photo${i}`, file);
    }
    try {
      filesLoading.value = true;

      const photosResponse = await $fetch<PhotoUploadResponse[]>(`/api/photo/upload-photos`, {
        method: 'POST',
        body: formData,
      });

      filesLoading.value = false;
      files.value = [];

      photos.value.push(...photosResponse);
    } catch (e) {
      console.log(e);
    }
  }

  interface rotateDTO {
    target: 'left' | 'right';
    photoId: number;
  }

  const rotate = async (dto: rotateDTO) => {
    try {
      await $fetch('/api/photo/rotate', {
        method: 'POST',
        body: {
          target: dto.target,
          photoId: dto.photoId,
        },
      });
      const index = photos.value.findIndex((p) => p.photoId === dto.photoId);
      if (index !== -1) {
        const targetPhoto = photos.value[index];
        // Добавляем метку времени для обновления кэшированного изображения
        if (targetPhoto) {
          targetPhoto.urlMin = `${targetPhoto.urlMin}?t=${new Date().getTime()}`;
        }
      }
    } catch (error: unknown) {
      let message: unknown = error;

      if (typeof error === 'object' && error !== null && 'data' in error) {
        const data = (error as { data?: unknown }).data;

        if (typeof data === 'object' && data !== null && 'message' in data) {
          const errorMessage = data.message;

          if (typeof errorMessage === 'string') {
            message = errorMessage;
          }
        }
      }

      console.log(message);
    }
  };

  const deletePhoto = async (id: number) => {
    try {
      await $fetch(`/api/photo/${id}`, {
        method: 'DELETE',
      });
      photos.value = photos.value.filter((photo) => photo.photoId !== id);
    } catch (e) {
      console.log(e);
    }
  };
</script>

<template>
  <v-card class="mt-4">
    <v-card-title v-if="!preview">Загрузка фотографии</v-card-title>
    <v-card-text>Загрузка фотографий обязательна</v-card-text>
    <v-card-item>
      <v-file-input
        v-if="!preview"
        v-model="files"
        color="deep-purple-accent-4"
        counter
        label="Фотографии объекта"
        multiple
        placeholder="Select your files"
        variant="outlined"
        :show-size="1000"
      >
        <template #selection="{ fileNames }">
          <template v-for="(fileName, index) in fileNames" :key="fileName">
            <v-chip v-if="index < 2" color="deep-purple-accent-4" label size="small" class="me-2">
              {{ fileName }}
            </v-chip>
          </template>
        </template>
      </v-file-input>
      <BtnPrimary
        v-if="!preview"
        :loading="filesLoading"
        :disabled="filesLoading"
        class="mb-4"
        @click="uploadPhotos()"
      >
        Загрузить
      </BtnPrimary>
      <div v-if="photos && photos.length > 0" class="overflow mt-4">
        <v-card-title>Загруженные фотки</v-card-title>
        <p>Фотографии можно менять местами и переворачивать.</p>
        <VueDraggableNext v-model="photos" class="gallery-img mt-4">
          <transition-group>
            <v-img
              v-for="photo of photos"
              :key="photo.photoId"
              class="pa-2"
              aspect-ratio="1"
              cover
              :src="photo.urlMin"
            >
              <div class="image-control">
                <v-btn
                  class="delete-btn"
                  color="red"
                  :icon="mdiClose"
                  density="compact"
                  @click="deletePhoto(photo.photoId)"
                ></v-btn>
                <div class="rotate-btns">
                  <v-btn
                    class="delete-btn"
                    :icon="mdiRotateLeft"
                    density="compact"
                    color="#fff"
                    @click="rotate({ target: 'left', photoId: photo.photoId })"
                  ></v-btn>
                  <v-btn
                    class="delete-btn"
                    :icon="mdiRotateRight"
                    density="compact"
                    color="#fff"
                    @click="rotate({ target: 'right', photoId: photo.photoId })"
                  ></v-btn>
                </div>
              </div>
            </v-img>
          </transition-group>
        </VueDraggableNext>
      </div>
    </v-card-item>
  </v-card>
</template>

<style scoped lang="scss">
  .hint {
    color: #6a6d81;
  }

  .image-control {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    justify-content: space-between;
    .rotate-btns {
      display: flex;
      justify-content: space-between;
    }
  }

  .gallery-img {
    display: grid;

    width: 100%;
    max-width: 100% !important;
    grid-template-columns: repeat(auto-fit, minmax(120px, 200px));
    gap: 8px;

    @media screen and (max-width: 700px) {
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    }
  }
</style>
