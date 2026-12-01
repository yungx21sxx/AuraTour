<script setup lang="ts">
  import BonusIcon from './Icons/BonusIcon.vue';
      import TransferIcon from '../AboutPage/icons/TransferIcon.vue';
  import useAuthModal from '~/common/auth/useAuthModal';
  import ConsultSubmitModal from '~/common/ui/base/ConsultSubmitModal.vue';
  import ConsultingIcon from './Icons/ConsultingIcon.vue';

  const { openAuthModal } = useAuthModal();

  const consultModal = ref(false);
</script>

<template>
  <div class="promo-wrapper" itemscope itemtype="https://schema.org/ItemList">
    <meta itemprop="name" content="Акции и спецпредложения" />

    <section class="promo" itemscope itemtype="https://schema.org/Offer">
      <ConsultingIcon />
      <h3 itemprop="name" class="text-secondary-700 font-bold mb-3">
        Персональный подбор жилья
      </h3>
      <p itemprop="description">Расскажем о всех доступных предложениях и подберем самое лучшее.</p>
      <UButton color="primary" @click="consultModal = true">
        <span>Оставить заявку</span>
        <UIcon name="i-lucide-chevron-right" class="size-[18px] ml-1" />
      </UButton>
    </section>

    <section class="promo" itemscope itemtype="https://schema.org/Offer">
      <TransferIcon />
      <h3 itemprop="name" class="text-secondary-700 font-bold mb-3">
        Бесплатная экскурсия
      </h3>
      <p itemprop="description">При бронировании жилья на срок от 10 дней, экскурсия в подарок.</p>
      <UButton itemprop="url" class="text-white" color="primary" to="/search" external>
        <span>Смотреть жилье</span>
        <UIcon name="i-lucide-chevron-right" class="size-[18px] ml-1" />
      </UButton>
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
    background-color: var(--color-neutral-200);
    border-radius: 16px;
    padding: 20px;
    color: #fff;

    h3 {
      font-size: 20px;
      margin-bottom: 8px;
    }
    p {
      color: var(--color-secondary-500);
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