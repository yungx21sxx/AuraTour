<script setup lang="ts">
  import type { PhotoUploadResponse } from '#shared/types/response/listing-update-data.response';
    import { VueDraggableNext } from 'vue-draggable-next';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
    import { apiFetch, readApiErrorMessage } from '~/common/api/client';

  defineProps<{
    preview?: boolean;
  }>();

  const photos = defineModel<PhotoUploadResponse[]>({
    required: true,
  });

  const filesLoading = ref(false);
  const files = ref<File[] | null>([]);

  const selectedSummary = computed(() => {
    const selected = files.value ?? [];
    if (!selected.length) return '';
    const bytes = selected.reduce((sum, file) => sum + file.size, 0);
    return `Выбрано ${selected.length}, размер ${formatSize(bytes)}`;
  });

  function formatSize(bytes: number) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
  }

  async function uploadPhotos() {
    const selectedFiles = files.value ?? [];
    const formData = new FormData();
    if (selectedFiles.length === 0) {
      alert('Необходимо загрузить фотографии');
      return;
    }
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      if (!file) {
        continue;
      }
      formData.append(`photo${i}`, file);
    }
    try {
      filesLoading.value = true;

      const photosResponse = await apiFetch<PhotoUploadResponse[]>(`/api/photo/upload-photos`, {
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
      await apiFetch('/api/photo/rotate', {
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
      console.log(readApiErrorMessage(error, 'Не удалось повернуть фотографию'));
    }
  };

  const deletePhoto = async (id: number) => {
    try {
      await apiFetch(`/api/photo/${id}`, {
        method: 'DELETE',
      });
      photos.value = photos.value.filter((photo) => photo.photoId !== id);
    } catch (e) {
      console.log(e);
    }
  };
</script>

<template>
  <section class="mt-6 flex flex-col gap-3">
    <div v-if="!preview" class="mb-2 flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
      >
        <UIcon name="i-lucide-images" class="size-[21px]" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">
        Загрузка фотографий
      </h3>
    </div>
    <p class="mb-0 text-sm leading-relaxed text-[#6a6d81]">Загрузка фотографий обязательна</p>
    <div class="space-y-3">
      <UFileUpload
        v-if="!preview"
        v-model="files"
        multiple
        :preview="false"
        label="Фотографии объекта"
        description="Можно выбрать несколько файлов"
        class="w-full"
      />
      <p v-if="!preview && selectedSummary" class="m-0 text-sm text-secondary-700">
        {{ selectedSummary }}
      </p>
      <UButton
        v-if="!preview"
        :loading="filesLoading"
        :disabled="filesLoading"
        @click="uploadPhotos()"
      >
        Загрузить
      </UButton>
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
            <div
              v-for="photo of photos"
              :key="photo.photoId"
              class="relative aspect-square overflow-hidden"
            >
              <img :src="photo.urlMin" alt="" class="absolute inset-0 h-full w-full object-cover" />
              <div class="relative z-10 flex h-full w-full flex-col justify-between p-2">
                <UButton
                  type="button"
                  color="error"
                  square
                  size="xs"
                  aria-label="Удалить фотографию"
                  @click="deletePhoto(photo.photoId)"
                >
                  <UIcon name="i-lucide-x" class="size-4" />
                </UButton>
                <div class="flex justify-between">
                  <UButton
                    type="button"
                    color="neutral"
                    square
                    size="xs"
                    class="bg-white text-neutral-900"
                    aria-label="Повернуть влево"
                    @click="rotate({ target: 'left', photoId: photo.photoId })"
                  >
                    <UIcon name="i-lucide-rotate-ccw" class="size-4" />
                  </UButton>
                  <UButton
                    type="button"
                    color="neutral"
                    square
                    size="xs"
                    class="bg-white text-neutral-900"
                    aria-label="Повернуть вправо"
                    @click="rotate({ target: 'right', photoId: photo.photoId })"
                  >
                    <UIcon name="i-lucide-rotate-cw" class="size-4" />
                  </UButton>
                </div>
              </div>
            </div>
          </transition-group>
        </VueDraggableNext>
      </div>
    </div>
  </section>
</template>
