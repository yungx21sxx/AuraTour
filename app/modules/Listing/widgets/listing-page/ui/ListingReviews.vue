<script setup lang="ts">
  import { mdiCalendarMonthOutline, mdiDeleteForeverOutline, mdiPencil } from '@mdi/js';
  import useAuthModal from '~/modules/Auth/composables/useAuthModal';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import { ReviewsApi } from '~/modules/Listing/api/reviews.api';
  import type { ReviewCreateDTO } from '~/modules/Listing/entities/listing/model/dto.types';
  import type { IReviewResponse } from '~/modules/Listing/entities/listing/model/response.types';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import ReviewCreateModal from '~/modules/Listing/widgets/listing-page/ui/ReviewCreateModal.vue';
  import BtnPrimary from '~/shared/ui/base/BtnPrimary.vue';

  const { listing, mainListingData } = useListing();
  const authUser = useAuthUser();
  const { openAuthModal } = useAuthModal();
  const { data: reviews, refresh } = await useAsyncData('reviews', () =>
    ReviewsApi.fetchReviews(mainListingData.value.id),
  );

  const isAdmin = computed(() => {
    if (authUser.value) {
      return ['MANAGER', 'ADMIN'].includes(authUser.value.role);
    }
    return false;
  });

  const reviewsParams = computed(() =>
    reviews.value
      ? {
          averageRating:
            reviews.value.reduce((acc, review) => acc + review.rating, 0) / reviews.value.length,
          reviewsCount: reviews.value.length,
        }
      : null,
  );

  const isReviewCreateModalOpen = ref(false);
  const reviewToUpdateData = ref<ReviewCreateDTO | null>(null);
  const reviewToUpdateId = ref<number | null>(null);

  // 👈 NEW
  const showAllReviews = ref(false);
  const visibleReviews = computed(() => {
    if (!reviews.value) return [];
    return showAllReviews.value ? reviews.value : reviews.value.slice(0, 3);
  });

  function formatDate(date: Date) {
    return new Date(date).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function formatDateRange(date1: Date, date2: Date) {
    if (date1 > date2) [date1, date2] = [date2, date1];
    const timeDifference = date2.getTime() - date1.getTime();
    const daysDifference = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));
    const month1 = date1.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
    const month2 = date2.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
    const chosenMonth = month1 === month2 ? month1 : daysDifference > 15 ? month2 : month1;
    return `${chosenMonth.charAt(0).toUpperCase() + chosenMonth.slice(1)}, ${daysDifference} суток`;
  }

  function startEditReview(review: IReviewResponse) {
    if (!authUser.value || authUser.value.id !== review.user?.id) {
      return;
    }
    reviewToUpdateId.value = review.id;
    reviewToUpdateData.value = {
      userName: review.userName,
      rating: review.rating,
      text: review.text,
      listingCheckIn: review.listingCheckIn,
      listingCheckOut: review.listingCheckOut,
      createdAt: review.createdAt,
      listingId: listing.value.id,
    };
    isReviewCreateModalOpen.value = true;
  }

  function createReview() {
    reviewToUpdateData.value = null;
    isReviewCreateModalOpen.value = true;
  }

  async function onReviewSave() {
    await refresh();
    isReviewCreateModalOpen.value = false;
  }

  const deleteReviewSnackBar = ref(false);
  const reviewToDeleteId = ref<number | null>(null);

  function openDeleteConfirmSnackBar(reviewID: number) {
    deleteReviewSnackBar.value = true;
    reviewToDeleteId.value = reviewID;
  }

  async function deleteReview() {
    await ReviewsApi.deleteReview(reviewToDeleteId.value);
    deleteReviewSnackBar.value = false;
    reviewToDeleteId.value = null;
    await refresh();
  }
</script>

<template>
  <div>
    <ReviewCreateModal
      v-model:is-open="isReviewCreateModalOpen"
      :is-admin="isAdmin"
      :review-to-update="reviewToUpdateData"
      :review-id="reviewToUpdateId"
      @on-save="onReviewSave"
    />
    <div class="reviews mt-12">
      <div class="rating mb-6">
        <h2>Отзывы гостей</h2>
        <div v-if="reviews && reviews.length > 0" class="reviews-info">
          <!--					<span class="average bg-primary">{{reviewsParams.averageRating}}</span>-->
          <span class="count">{{
            getWordWithProperEnding(reviewsParams?.reviewsCount ?? 0, 'отзыв')
          }}</span>
        </div>
        <span v-else class="count">Нет отзывов</span>
      </div>
      <div class="header mt-4 mb-4">
        <p v-if="authUser">Отдыхали здесь? Поделитесь впечатлениями!</p>
        <p v-else>Войдите или зарегестрируйтесь, чтобы оставить отзыв.</p>
        <BtnPrimary v-if="authUser" @click="createReview"> Оставить отзыв </BtnPrimary>
        <BtnPrimary v-else @click="openAuthModal">Войти</BtnPrimary>
      </div>
      <div
        v-for="review of visibleReviews"
        :key="review.id"
        class="review bg-md3-surface p-4 rounded-2xl mb-4"
      >
        <v-avatar color="primary" size="large">
          {{ review.isAdminCreated ? review.userName[0] : review.user?.name?.[0] }}
        </v-avatar>
        <div class="review__main">
          <v-chip v-if="isAdmin && review.isAdminCreated">Не настоящий</v-chip>
          <v-chip-group v-if="isAdmin || (authUser && authUser.id === review?.user?.id)">
            <v-chip :prepend-icon="mdiPencil" @click="startEditReview(review)"
              >Редактировать</v-chip
            >
            <v-chip
              :prepend-icon="mdiDeleteForeverOutline"
              @click="openDeleteConfirmSnackBar(review.id)"
              >Удалить</v-chip
            >
            <!--						<v-chip v-if="isAdmin && !review.isAdminCreated" :prepend-icon="mdiAccountOutline">Профиль пользователя</v-chip>-->
          </v-chip-group>
          <div class="review__header review__header_desktop">
            <div class="review__info">
              <div class="review__name">
                {{ review.isAdminCreated ? review.userName : review.user?.name }}
              </div>
              <div class="review__period mt-1">
                <v-icon color="#6A6D81FF" size="16px" :icon="mdiCalendarMonthOutline" />
                <span>
                  {{
                    formatDateRange(
                      new Date(review.listingCheckIn),
                      new Date(review.listingCheckOut),
                    )
                  }}
                </span>
              </div>
            </div>
            <div class="review__rating">
              <!--							<v-rating-->
              <!--								color="yellow-darken-3"-->
              <!--								v-model="review.rating"-->
              <!--								density="compact"-->
              <!--								half-increments-->
              <!--								readonly-->
              <!--							></v-rating>-->
              <span>{{ formatDate(review.createdAt) }}</span>
            </div>
          </div>
          <div class="review__header review__header_mobile">
            <div class="review__info">
              <div class="review__name">
                {{ review.isAdminCreated ? review.userName : review.user?.name }}
              </div>
              <span class="review__date">{{ formatDate(review.createdAt) }}</span>
              <div class="review__period mt-2">
                <v-icon color="#6A6D81FF" size="16px" :icon="mdiCalendarMonthOutline" />
                <span>
                  {{
                    formatDateRange(
                      new Date(review.listingCheckIn),
                      new Date(review.listingCheckOut),
                    )
                  }}
                </span>
              </div>
            </div>
            <!--						<div class="review__rating">-->
            <!--							<span class="average" style="width: fit-content">{{review.rating.toFixed(1)}}</span>-->
            <!--						</div>-->
          </div>
          <p class="review__text mt-4 text-base text-gray-900">
            {{ review.text }}
          </p>
        </div>
      </div>
      <v-btn
        v-if="reviews && reviews.length > 3"
        variant="tonal"
        class="mb-8"
        @click="showAllReviews = true"
        >Показать все отзывы</v-btn
      >
    </div>
    <v-snackbar v-model="deleteReviewSnackBar" multi-line>
      Точно хотите удалить?

      <template #actions>
        <v-btn color="red" variant="text" class="mr-5" @click="deleteReview"> Да </v-btn>
        <v-btn variant="text" @click="deleteReviewSnackBar = false"> Нет </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<style scoped lang="scss">
  .review {
    display: flex;
    gap: 16px;

    &__main {
      width: 100%;
    }
    &__name {
      font-size: 20px;
      font-weight: 500;
    }

    &__period {
      display: flex;
      gap: 8px;
      align-items: center;
      font-size: 14px;
      color: #6a6d81;
    }

    &__rating {
      display: flex;
      flex-direction: column;
      flex-wrap: wrap;
      gap: 8px;
      span {
        font-size: 14px;
        color: #6a6d81;
      }
    }

    &__header_desktop {
      display: flex;
      justify-content: space-between;
    }
    &__header_mobile {
      display: none;
      .review__info {
        display: flex;
        flex-direction: column;
      }
      .review__name {
        font-size: 16px;
        font-weight: bold;
      }
      .review__date {
        font-size: 14px;
      }
    }
    @media screen and (max-width: 600px) {
      &__header_desktop {
        display: none;
      }
      &__header_mobile {
        display: flex;
        justify-content: space-between;
      }
    }
  }

  .reviews {
    h3 {
      font-size: 24px;
    }
    .rating,
    .header {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .reviews-info {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .average {
      background: #7059ff;
      padding: 0 16px;
      border-radius: 4px;
      color: #fff;
    }

    @media screen and (max-width: 450px) {
      .header {
        flex-direction: column;
        gap: 16px;
        align-items: flex-start;
      }
    }
  }
</style>
