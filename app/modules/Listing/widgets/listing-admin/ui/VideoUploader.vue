<script setup lang="ts">
  import type { VideoUploadResponse } from '#shared/types/response/listing-update-data.response';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { apiFetch, readApiErrorMessage } from '~/common/api/client';

  const { listing, initListingData } = useListing();

  const loaded = ref(false);
  const uploadForm = reactive({
    title: null as string | null,
    file: null as File | null,
  });
  function validate(form: { title: string | null; file: File | null }) {
    const errors: { name: string; message: string }[] = [];
    if (!form.title?.trim()) errors.push({ name: 'title', message: 'Введите заголовок.' });
    if (!(form.file instanceof File)) errors.push({ name: 'file', message: 'Загрузите видео.' });
    return errors;
  }
  const videoUploading = ref(false);
  const videoProcessing = ref(false);
  const uploadProgress = ref(0);
  const deleteLoading = ref(false);
  const currentVideos = computed(() => listing.value?.videos ?? []);

  onMounted(() => {
    loaded.value = true;
  });

  async function reloadListing() {
    if (!listing.value?.id) {
      return;
    }

    const updatedListing = await apiFetch(`/api/listing/${listing.value.id}`);
    initListingData(updatedListing);
  }

  async function onSubmit() {
    if (!listing.value?.id) {
      alert('Заполните форму и выберите файл для загрузки.');
      return;
    }

    const file = uploadForm.file;
    const title = uploadForm.title;
    if (!(file instanceof File) || !title) {
      return;
    }

    const formData = new FormData();
    formData.append('video', file);
    formData.append('title', title);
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
        error instanceof Error && error.message ? error.message : 'Ошибка загрузки видео.';

      alert(message);
    } finally {
      videoUploading.value = false;
      videoProcessing.value = false;
      uploadProgress.value = 0;
      uploadForm.title = null;
      uploadForm.file = null;
    }
  }

  async function deleteVideo(videoId: number) {
    if (!listing.value?.id) {
      return;
    }

    try {
      deleteLoading.value = true;
      await apiFetch(`/api/video/${videoId}`, {
        method: 'DELETE',
      });
      await reloadListing();
    } catch (error: unknown) {
      alert(readApiErrorMessage(error, 'Ошибка удаления видео.'));
    } finally {
      deleteLoading.value = false;
    }
  }
</script>

<template>
  <section v-if="loaded && listing" class="mb-8">
    <h3 class="m-0 text-lg font-semibold text-secondary-900">Загрузка видео</h3>
    <p class="mt-2 max-w-prose text-sm leading-6 text-secondary-500">
      Видео загружать не обязательно. Введите заголовок, затем выберите файл. Видео добавляются по
      одному, максимум 500 МБ. Пока файл обрабатывается, ничего больше не загружайте. Готовое видео
      само появится на странице.
    </p>

    <UForm
      :validate="validate"
      :state="uploadForm"
      class="mt-4 flex max-w-xl flex-col gap-4"
      @submit="onSubmit"
    >
      <UFormField name="title" label="Заголовок" required>
        <UInput
          :model-value="uploadForm.title ?? undefined"
          color="neutral"
          variant="outline"
          size="md"
          :ui="{ root: 'w-full' }"
          @update:model-value="uploadForm.title = $event == null ? null : String($event)"
        />
      </UFormField>
      <UFormField name="file" label="Видео" required>
        <UFileUpload v-model="uploadForm.file" accept="video/*" class="w-full" />
      </UFormField>
      <div v-if="uploadProgress > 0">
        <div class="h-1.5 overflow-hidden rounded-full bg-neutral-200">
          <div
            class="h-full rounded-full bg-primary-700"
            role="progressbar"
            :style="{ width: `${uploadProgress}%` }"
          />
        </div>
        <p class="mt-1 text-sm text-secondary-500">{{ uploadProgress }}% загружено</p>
      </div>
      <p v-if="uploadProgress === 100" class="text-sm text-secondary-500">
        Видео обрабатывается. Можно покинуть страницу.
      </p>
      <BtnPrimary :loading="videoUploading || videoProcessing" type="submit" class="w-full sm:w-auto">
        Загрузить
      </BtnPrimary>
    </UForm>

    <div v-if="currentVideos.length" class="mt-6 flex max-w-xl flex-col gap-6">
      <article v-for="video of currentVideos" :key="video.id" class="border-t border-neutral-200 pt-6">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="m-0 text-base font-semibold text-secondary-900">{{ video.title }}</p>
            <p class="mt-1 text-sm text-secondary-500">Длина: {{ video.formatedDuration }}</p>
          </div>
          <UButton
            :loading="deleteLoading"
            color="error"
            variant="ghost"
            @click="deleteVideo(video.id)"
          >
            Удалить
          </UButton>
        </div>
        <video class="mt-3 aspect-video w-full rounded-xl" controls preload="metadata" playsinline>
          <source :src="video.url" type="video/mp4" />
          Ваш браузер не поддерживает HTML5-видео.
        </video>
      </article>
    </div>
  </section>
</template>
