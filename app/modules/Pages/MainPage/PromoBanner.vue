<script setup lang="ts">
  import BonusIcon from '~/modules/Pages/MainPage/Icons/BonusIcon.vue';
  import { mdiChevronRight } from '@mdi/js';
  import TransferIcon from '~/modules/Pages/MainPage/Icons/TransferIcon.vue';
  import useAuthModal from '~/modules/Auth/composables/useAuthModal';
  import ConsultSubmitModal from '~/modules/Common/ConsultSubmitModal.vue';
  import ConsultingIcon from '~/modules/Pages/MainPage/Icons/ConsultingIcon.vue';

  const { openAuthModal } = useAuthModal();

  const consultModal = ref(false);
</script>

<template>
  <div class="promo-wrapper" itemscope itemtype="https://schema.org/ItemList">
    <meta itemprop="name" content="Акции и спецпредложения" />

    <section class="promo" itemscope itemtype="https://schema.org/Offer">
      <ConsultingIcon />
      <h3 itemprop="name" class="text-md3-onSecondaryContainer font-bold mb-3">
        Персональный подбор жилья
      </h3>
      <p itemprop="description">Расскажем о всех доступных предложениях и подберем самое лучшее.</p>
      <v-btn @click="consultModal = true">
        <span>Оставить заявку</span>
        <v-icon :icon="mdiChevronRight" />
      </v-btn>
    </section>

    <section class="promo" itemscope itemtype="https://schema.org/Offer">
      <TransferIcon />
      <h3 itemprop="name" class="text-md3-onSecondaryContainer font-bold mb-3">
        Бесплатная экскурсия
      </h3>
      <p itemprop="description">При бронировании жилья на срок от 10 дней, экскурсия в подарок.</p>
      <v-btn itemprop="url" style="color: white" to="/search" external>
        <span>Смотреть жилье</span>
        <v-icon :icon="mdiChevronRight" />
      </v-btn>
    </section>
  </div>
  <ConsultSubmitModal v-model="consultModal" />
</template>

<style scoped lang="scss">
  .promo-wrapper {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-top: 48px;
  }

  .promo {
    //background: linear-gradient(to bottom, #7059FF, #7E04A9);
    @apply bg-md3-surfaceVariant;
    border-radius: 16px;
    padding: 20px;
    color: #fff;

    h3 {
      font-size: 20px;
      margin-bottom: 8px;
    }
    p {
      @apply text-md3-onSurfaceVariant;
      margin-bottom: 16px;
      font-size: 14px;
    }
    svg {
      height: 32px;
      margin-bottom: 8px;
    }
    .bonus-icon {
      height: 34px;
      width: auto;
    }
  }

  @media screen and (max-width: 910px) {
    .promo-wrapper {
      grid-template-columns: 1fr;
    }
  }
</style>
