<script setup lang="ts">
  import useListing from '~/modules/Listing/composables/useListing';

  const { listingSourceType } = useListing();
</script>

<template>
  <div class="rules listing-block">
    <h2 class="rules__title">Важная информация</h2>
    <div class="rules__cols">
      <div class="rules__col">
        <h3 class="rules__subtitle">Правила проживания</h3>
        <div class="rules__rule">
          <img src="@/assets/icons/check-in.svg" alt="Заезд: после 14:00" class="rules__icon" />
          <div class="rules__text">Заезд: после 14:00</div>
        </div>
        <div class="rules__rule">
          <img src="@/assets/icons/check-out.svg" alt="Выезд: до 12:00" class="rules__icon" />
          <div class="rules__text">Выезд: до 12:00</div>
        </div>
        <div class="rules__rule">
          <img
            src="@/assets/icons/with-pets.svg"
            alt="С питомцами: по согласованию"
            class="rules__icon"
          />
          <div class="rules__text">С питомцами: по согласованию</div>
        </div>
        <div class="rules__rule">
          <img
            src="@/assets/icons/with-children.svg"
            alt="Размещение детей: любого возраста"
            class="rules__icon"
          />
          <div class="rules__text">Размещение детей: любого возраста</div>
        </div>
      </div>
      <div class="rules__col">
        <h3 class="rules__subtitle">Правила бронирования</h3>
        <div class="rules__rule">
          <img
            src="@/assets/icons/prepay.svg"
            alt="Предоплата: 20% от стоимости бронирования"
            class="rules__icon"
          />
          <div v-if="listingSourceType === 'MANUAL'" class="rules__text">
            Предоплата: 20% от стоимости бронирования
          </div>
          <div v-else class="rules__text">Предоплата по согласованию</div>
        </div>
        <div class="rules__rule">
          <img
            src="@/assets/icons/cancel-rules.svg"
            alt="Условия бесплатной отмены брони: за 30 дней"
            class="rules__icon"
          />
          <div class="rules__text">Условия бесплатной отмены брони: за 30 дней</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .rules {
    margin-top: 16px;
    &__cols {
      display: grid;
      margin-top: 16px;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      @media screen and (max-width: 750px) {
        grid-template-columns: 1fr !important;
      }
    }
    &__text {
      @apply text-md3-onSurfaceVariant;
    }

    &__rule {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-top: 16px;
    }
  }
</style>
