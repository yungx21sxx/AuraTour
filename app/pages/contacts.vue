<script setup lang="ts">
  import { mdiInstagram, mdiMapMarkerOutline, mdiPhoneOutline } from '@mdi/js';
  import MenuMain from '~/modules/Menu/components/MenuMain.vue';
  import CallBackForm from '~/modules/Common/CallBackForm.vue';
  import PassListingBanner from '~/modules/Pages/MainPage/PassListingBanner.vue';
import IpDetailsCard from '~/modules/Pages/About/IpDetailsCard.vue';

  useSeoMeta({
    title: 'Контакты и реквизиты — свяжитесь с нами для бронирования жилья в Абхазии',
    description:
      'Контактная информация и реквизиты. Наши телефоны, электронная почта и адрес для связи. Мы поможем с бронированием жилья, трансферами и ответим на все ваши вопросы. Работаем 24/7!',
  });
</script>

<template>
  <MenuMain class="mt-4"/>
  <div class="wrapper contacts-page mt-8">
     <IpDetailsCard class="mb-8" />
    <CallBackForm />
   

    <PassListingBanner class="pass-listing mt-8" />
    
  </div>
</template>

<style scoped lang="scss">
  .contacts-page {
    margin-top: 32px;
    .contacts {
      margin-top: 16px;
    }

    .map {
      width: 100%;
      height: 500px;

      &__frame {
        border-radius: 10px;
        border: none;
      }
    }
  }

  .bank p {
    margin-top: 8px;
  }

  .contact {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    color: #111016ff;

    &__desc {
      font-size: 12px;
      color: #6a6d81;
    }
  }
</style>
