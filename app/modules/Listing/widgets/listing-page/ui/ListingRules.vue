<script setup lang="ts">
import VTitle from '~/common/ui/base/VTitle.vue'
import useListing from '~/modules/Listing/entities/listing/model/useListing'
import CancelRulesIcon from '~/modules/Listing/widgets/listing-page/ui/icons/CancelRulesIcon.vue'
import CheckInIcon from '~/modules/Listing/widgets/listing-page/ui/icons/CheckInIcon.vue'
import CheckOutIcon from '~/modules/Listing/widgets/listing-page/ui/icons/CheckOutIcon.vue'
import PrepayIcon from '~/modules/Listing/widgets/listing-page/ui/icons/PrepayIcon.vue'
import WithChildrensIcon from '~/modules/Listing/widgets/listing-page/ui/icons/WithChildrensIcon.vue'
import WithPetsIcon from '~/modules/Listing/widgets/listing-page/ui/icons/WithPetsIcon.vue'

const { listingSourceType } = useListing()
</script>

<template>
  <div class="rules">
    <VTitle title="Важная информация" align="left" />
    <div class="rules__cols">
      <div class="rules__col">
        <h3 class="rules__subtitle">
          Правила проживания
        </h3>
        <div class="rules__rule">
          <CheckInIcon />
          <div class="rules__text">
            Заезд: после 14:00
          </div>
        </div>
        <div class="rules__rule">
          <CheckOutIcon />
          <div class="rules__text">
            Выезд: до 12:00
          </div>
        </div>
        <div class="rules__rule">
          <WithPetsIcon />
          <div class="rules__text">
            С питомцами: по согласованию
          </div>
        </div>
        <div class="rules__rule">
          <WithChildrensIcon />
          <div class="rules__text">
            Размещение детей: любого возраста
          </div>
        </div>
      </div>
      <div class="rules__col">
        <h3 class="rules__subtitle">
          Правила бронирования
        </h3>
        <div class="rules__rule">
          <PrepayIcon />
          <div v-if="listingSourceType === 'MANUAL'" class="rules__text">
            Предоплата: 15% от стоимости бронирования
          </div>
          <div v-else class="rules__text">
            Предоплата по согласованию
          </div>
        </div>
        <div class="rules__rule">
          <CancelRulesIcon />
          <div class="rules__text">
            Условия бесплатной отмены брони: за 30 дней
          </div>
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
      color: var(--color-secondary-500);
    }

    &__rule {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-top: 16px;
    }
  }
</style>
