<script setup lang="ts">
  import type { PhotoUploadResponse } from '#shared/types/response/listing-update-data.response';
  import { mdiClose, mdiImageMultipleOutline, mdiRotateLeft, mdiRotateRight } from '@mdi/js';
  import { VueDraggableNext } from 'vue-draggable-next';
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
  <section
    class="mt-6 flex flex-col gap-3 [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-0.5"
  >
    <div v-if="!preview" class="mb-2 flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
      >
        <v-icon :icon="mdiImageMultipleOutline" size="21" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">
        Загрузка фотографий
      </h3>
    </div>
    <p class="mb-0 text-sm leading-relaxed text-[#6a6d81]">Загрузка фотографий обязательна</p>
    <div class="flex flex-col gap-3">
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
        @click="uploadPhotos()"
      >
        Загрузить
      </BtnPrimary>
      <div v-if="photos && photos.length > 0" class="min-w-0">
        <h3 class="mb-2 mt-4 text-lg font-semibold leading-tight">Загруженные фотографии</h3>
        <p class="mb-6 text-sm leading-relaxed text-[#6a6d81]">
          Фотографии можно менять местами и переворачивать.
        </p>
        <VueDraggableNext
          v-model="photos"
          class="grid w-full max-w-full grid-cols-[repeat(auto-fit,minmax(120px,200px))] gap-2 max-[700px]:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]"
        >
          <transition-group>
            <v-img
              v-for="photo of photos"
              :key="photo.photoId"
              class="p-2"
              aspect-ratio="1"
              cover
              :src="photo.urlMin"
            >
              <div class="flex h-full w-full flex-col justify-between">
                <v-btn
                  color="red"
                  :icon="mdiClose"
                  density="compact"
                  @click="deletePhoto(photo.photoId)"
                ></v-btn>
                <div class="flex justify-between">
                  <v-btn
                    :icon="mdiRotateLeft"
                    density="compact"
                    color="#fff"
                    @click="rotate({ target: 'left', photoId: photo.photoId })"
                  ></v-btn>
                  <v-btn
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
    </div>
  </section>
</template>
