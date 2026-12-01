<script setup lang="ts">
  import type { ListingReviewsPage, ReviewSource } from '#shared/types/response/review.response';
  import { getWordWithProperEnding } from '#shared/utils/wordForms';
  import { ApiError, apiFetch } from '~/common/api/client';
  import useAuthModal from '~/common/auth/useAuthModal';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const sourceLabel: Record<ReviewSource, string> = {
    USER: 'Гость',
    ADMIN: 'Сотрудник',
    ALEAN: 'Алеан',
  };

  const PREVIEW_LENGTH = 200;

  const { document: listingDocument, mainListingData, listingSourceType } = useListing();
  const authUser = useAuthUser();
  const { openAuthModal } = useAuthModal();
  const page = ref(1);
  const expanded = ref<Record<number, boolean>>({});
  const formOpen = ref(false);
  const text = ref('');
  const rating = ref(0);
  const serviceLiked = ref<boolean | null>(null);
  const authorName = ref('');
  const submitting = ref(false);
  const formError = ref('');
  const listingId = computed(() => mainListingData.value?.id ?? 0);
  const isManual = computed(() => listingSourceType.value === 'MANUAL');
  const isAdmin = computed(() => authUser.value?.role === 'ADMIN');
  const { isMobile } = useDevice();

  const { data, status, refresh } = await useAsyncData(
    () => `listing-reviews:${listingId.value}:${page.value}:${authUser.value?.id ?? 0}`,
    () => {
      if (!listingId.value) {
        return Promise.resolve(null);
      }

      return apiFetch<ListingReviewsPage>(`/api/listing/${listingId.value}/reviews`, {
        query: { page: page.value },
      });
    },
    { watch: [page, listingId, () => authUser.value?.id] },
  );

  const items = computed(() => data.value?.items ?? []);
  const total = computed(() => data.value?.total ?? 0);
  const hasOwnReview = computed(() => data.value?.hasOwnReview ?? false);
  const pageSize = computed(() => data.value?.pageSize ?? 10);
  const nameRequired = computed(() => isAdmin.value && hasOwnReview.value);
  const canSubmit = computed(() => {
    if (!text.value.trim() || submitting.value) {
      return false;
    }

    if (isManual.value && rating.value < 1) {
      return false;
    }

    if (!isManual.value && serviceLiked.value == null) {
      return false;
    }

    return !nameRequired.value || authorName.value.trim().length > 0;
  });

  function isLong(value: string) {
    return value.length > PREVIEW_LENGTH;
  }

  function visibleText(id: number, value: string) {
    if (!isLong(value) || expanded.value[id]) {
      return value;
    }

    const slice = value.slice(0, PREVIEW_LENGTH);
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace > 160 ? slice.slice(0, lastSpace) : slice;

    return `${cut.trimEnd()}…`;
  }

  function toggle(id: number) {
    expanded.value = { ...expanded.value, [id]: !expanded.value[id] };
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function formatScore(value: number) {
    return value.toLocaleString('ru-RU', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  }

  function openForm() {
    if (!authUser.value) {
      openAuthModal();
      return;
    }

    formError.value = '';
    formOpen.value = true;
  }

  function onPage(next: number) {
    if (next === page.value) {
      return;
    }

    page.value = next;
    expanded.value = {};
    window.document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function submit() {
    if (!canSubmit.value || !listingId.value) {
      return;
    }

    submitting.value = true;
    formError.value = '';

    try {
      const result = await apiFetch<{
        averageRating: number | null;
        total: number;
      }>(`/api/listing/${listingId.value}/reviews`, {
        method: 'POST',
        body: {
          text: text.value.trim(),
          ...(isManual.value ? { rating: rating.value } : { serviceLiked: serviceLiked.value }),
          ...(isAdmin.value && authorName.value.trim()
            ? { userName: authorName.value.trim() }
            : {}),
        },
      });
      const current = listingDocument.value;

      if (current?.source === 'MANUAL') {
        current.listing.averageRating = result.averageRating;
        current.listing.reviewCount = result.total;
      }

      text.value = '';
      rating.value = 0;
      serviceLiked.value = null;
      authorName.value = '';
      formOpen.value = false;

      if (page.value !== 1) {
        page.value = 1;
      } else {
        await refresh();
      }
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.statusMessage : 'Не удалось отправить отзыв';
    } finally {
      submitting.value = false;
    }
  }
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-baseline gap-3">
        <h2 class="text-2xl font-semibold text-secondary-900">Отзывы</h2>
        <span v-if="total" class="text-sm text-secondary-500">
          {{ getWordWithProperEnding(total, 'отзыв') }}
        </span>
      </div>
      <UButton v-if="!hasOwnReview || isAdmin" color="primary" class="rounded-full" @click="openForm">
        Оставить отзыв
      </UButton>
    </div>

    <form
      v-if="formOpen"
      class="mb-4 rounded-2xl border border-neutral-200 bg-white p-4"
      @submit.prevent="submit"
    >
      <label v-if="isAdmin" class="mb-3 block">
        <span class="mb-1 block text-sm text-secondary-500">
          {{ nameRequired ? 'Имя автора' : 'Имя автора, если отзыв не от вас' }}
        </span>
        <UInput v-model="authorName" maxlength="80" class="w-full" />
      </label>

      <div v-if="!isManual" class="mb-3">
        <div class="mb-1 text-sm text-secondary-500">Понравился отдых?</div>
        <div class="flex items-center gap-2" role="radiogroup" aria-label="Понравился отдых">
          <UButton
            type="button"
            role="radio"
            color="neutral"
            variant="soft"
            class="rounded-full"
            :class="serviceLiked === true ? 'bg-primary-100 text-primary-800' : ''"
            :aria-checked="serviceLiked === true"
            aria-label="Понравилось"
            icon="i-lucide-thumbs-up"
            @click="serviceLiked = true"
          >
            Да
          </UButton>
          <UButton
            type="button"
            role="radio"
            color="neutral"
            variant="soft"
            class="rounded-full"
            :class="serviceLiked === false ? 'bg-red-100 text-red-700' : ''"
            :aria-checked="serviceLiked === false"
            aria-label="Не понравилось"
            icon="i-lucide-thumbs-down"
            @click="serviceLiked = false"
          >
            Нет
          </UButton>
        </div>
      </div>

      <div v-if="isManual" class="mb-3">
        <div class="mb-1 text-sm text-secondary-500">Оценка</div>
        <div class="flex items-center gap-1" role="radiogroup" aria-label="Оценка">
          <button
            v-for="star in 5"
            :key="star"
            type="button"
            class="text-primary-700"
            :aria-label="`${star} из 5`"
            :aria-checked="rating === star"
            role="radio"
            @click="rating = star"
          >
            <UIcon
              name="i-lucide-star"
              class="size-7"
              :class="star <= rating ? 'fill-primary-700' : 'text-primary-200'"
            />
          </button>
        </div>
      </div>

      <UTextarea
        v-model="text"
        :rows="4"
        :maxlength="5000"
        placeholder="Как прошёл отдых"
        class="w-full"
      />
      <p v-if="formError" class="m-0 mt-2 text-sm text-red-600">{{ formError }}</p>
      <div class="mt-3 flex items-center gap-3">
        <UButton type="submit" color="primary" class="rounded-full" :disabled="!canSubmit">
          Отправить
        </UButton>
        <UButton type="button" color="neutral" variant="ghost" @click="formOpen = false">
          Отмена
        </UButton>
      </div>
    </form>

    <p v-else-if="hasOwnReview && !isAdmin" class="mb-4 text-sm text-secondary-500">
      Вы уже оставили отзыв
    </p>

    <div v-if="status === 'pending' && !items.length" class="flex justify-center py-8">
      <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-primary-700" />
    </div>
    <p v-else-if="!items.length" class="m-0 text-secondary-500">Отзывов пока нет</p>

    <div v-else class="flex flex-col gap-3" :class="status === 'pending' ? 'opacity-60' : ''">
      <article
        v-for="review in items"
        :key="review.id"
        class="rounded-2xl border border-neutral-200 bg-white p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <div
              class="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-800"
            >
              {{ review.userName.trim().charAt(0) }}
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <div class="font-medium text-secondary-900">{{ review.userName }}</div>
                <UBadge v-if="isAdmin" color="neutral" variant="soft">
                  {{ sourceLabel[review.source] }}
                </UBadge>
              </div>
              <div class="text-sm text-secondary-500">
                {{ formatDate(review.reviewedAt) }}
              </div>
            </div>
          </div>

          <div class="flex shrink-0 flex-col items-end gap-2">
            <div v-if="review.rating != null" class="flex items-center gap-0.5 text-primary-700">
              <UIcon
                v-for="star in 5"
                :key="star"
                name="i-lucide-star"
                class="size-4"
                :class="star <= review.rating / 2 ? 'fill-primary-700' : 'text-primary-200'"
              />
              <span class="ml-1 text-sm font-semibold text-secondary-900">
                {{ formatScore(review.rating) }}
              </span>
            </div>
            <span
              v-if="review.serviceLiked != null"
              class="inline-flex size-9 items-center justify-center rounded-full"
              :class="
                review.serviceLiked ? 'bg-primary-100 text-primary-800' : 'bg-red-100 text-red-700'
              "
              :title="review.serviceLiked ? 'Сервис понравился' : 'Сервис не понравился'"
              :aria-label="review.serviceLiked ? 'Сервис понравился' : 'Сервис не понравился'"
            >
              <UIcon
                :name="review.serviceLiked ? 'i-lucide-thumbs-up' : 'i-lucide-thumbs-down'"
                class="size-[18px]"
              />
            </span>
          </div>
        </div>

        <p class="m-0 mt-3 whitespace-pre-line leading-6 text-secondary-900">
          {{ visibleText(review.id, review.text) }}
        </p>
        <button
          v-if="isLong(review.text)"
          type="button"
          class="mt-2 cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-primary-700"
          @click="toggle(review.id)"
        >
          {{ expanded[review.id] ? 'Скрыть' : 'Читать дальше' }}
        </button>
      </article>
    </div>

    <UPagination
      v-if="total > pageSize"
      :page="page"
      :total="total"
      :items-per-page="pageSize"
      :sibling-count="isMobile ? 0 : 1"
      class="mt-4"
      @update:page="onPage"
    />
  </div>
</template>
