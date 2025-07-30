<script setup lang="ts">


import MenuMain from "~/modules/Menu/components/MenuMain.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import AccessIcon from "~/modules/Pages/About/icons/AccessIcon.vue";
import ConsultIcon from "~/modules/Pages/About/icons/ConsultIcon.vue";
import TransferIcon from "~/modules/Pages/About/icons/TransferIcon.vue";
import {mdiInstagram, mdiMapMarkerOutline, mdiPhoneOutline} from "@mdi/js";
import CallBackForm from "~/modules/Common/CallBackForm.vue";
import TourBanner from "~/modules/Pages/MainPage/TourBanner.vue";
import PassListingBanner from "~/modules/Pages/MainPage/PassListingBanner.vue";
import Advantages from "~/modules/Pages/MainPage/Advantages.vue";
import ReviewsWidget from "~/modules/Pages/MainPage/ReviewsWidget.vue";

const breadcrumbs = [
   {
      title: 'Главная',
      disabled: false,
      href: '/',
   },
   {
      title: 'О нас',
      disabled: true,
      href: '/',
   }
]

const {searchData} = useSearch()

useSeoMeta({
   title: 'Аура Тур — ваш гид по незабываемому отдыху в Абхазии',
   description: 'Более 800 вариантов жилья, персональный подход и полный спектр услуг для вашего идеального отпуска.'
})
</script>

<template>

   <header class="header">
      <MenuMain variant="light" class="header__menu"/>
      <div class="wrapper header__wrapper">
         <v-breadcrumbs :items="breadcrumbs" class="header__breadcrumbs"/>
         <div class="bg-md3-surface bg-opacity-80 p-4 rounded-xl mb-6 max-w-[600px]">
            <h1 class="header__title"><span class="text-md3-primary font-semibold">Аура Тур</span> — ваш гид по незабываемому отдыху в Абхазии</h1>
         </div>
         <p class="header__text">Бронирование жилья в Абхазии с полным сопровождением. Квартиры посуточно, гостевые дома, отели и коттежи у моря.</p>
         <div class="header__types">
            <div class="header__types">
               Смотреть жилье
            </div>
            <v-chip-group show-arrow>
               <v-chip
                   v-for="type of searchData.listingTypes"
                   variant="outlined"
                   :key="type.id"
                   :href="`/search/type/${type.slug}`"
               >{{type.name}}</v-chip>
            </v-chip-group>
         </div>
      </div>
   </header>
   <main class="mt-8">
      <section class="wrapper">
         <h2 class="text-2xl md:text-3xl font-bold text-center mb-10">Почему выбирают нас</h2>
         <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="bg-md3-surface p-6 rounded-xl shadow-md border border-md3-outlineVariant">
               <div class="text-primary text-4xl mb-4">800+</div>
               <h3 class="font-semibold text-lg mb-2">Вариантов жилья</h3>
               <p class="text-md3-onSurfaceVariant">Тщательно отобранные квартиры, гостевые дома и отели с гарантией качества</p>
            </div>
            <div class="bg-md3-surface p-6 rounded-xl shadow-md border border-md3-outlineVariant">
               <div class="text-primary text-4xl mb-4">24/7</div>
               <h3 class="font-semibold text-lg mb-2">Поддержка</h3>
               <p class="text-md3-onSurfaceVariant">Решаем любые вопросы в течение всего вашего отдыха</p>
            </div>
            <div class="bg-md3-surface p-6 rounded-xl shadow-md border border-md3-outlineVariant">
               <div class="text-primary text-4xl mb-4">9 лет</div>
               <h3 class="font-semibold text-lg mb-2">Опыта работы</h3>
               <p class="text-md3-onSurfaceVariant">Знаем все лучшие места и организуем идеальный отдых</p>
            </div>
         </div>
      </section>
      <div class="pb-8"></div>
      <ReviewsWidget/>
      <div class="wrapper">
         <TourBanner/>
      </div>
      <section class="text-center max-w-3xl mx-auto mb-4 px-4">
         <h2 class="text-[28px] md:text-[32px] font-bold tracking-tight text-md3-onSurface mb-6">
            Добро пожаловать в <br> <span class="text-md3-primary">Аура Тур!</span>
         </h2>

         <div class="space-y-5 text-md3-onSurfaceVariant text-base leading-relaxed">
            <p>
               Мы специализируемся на организации комфортного отдыха в Абхазии с 2015 года. Наша миссия —
               сделать ваш отпуск максимально удобным и запоминающимся.
            </p>

            <h3 class="font-semibold mt-8">Предлагаем полный спектр услуг:</h3>

            <ul class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-left max-w-3xl mx-auto mt-4">
               <li class="flex items-start gap-2 bg-md3-surface p-4 rounded-xl">
                  <span class="text-md3-primary mt-0.5">✔</span>
                  <span>Бронирование жилья (от 1000₽/сутки)</span>
               </li>
               <li class="flex items-start gap-2 bg-md3-surface p-4 rounded-xl">
                  <span class="text-md3-primary mt-0.5">✔</span>
                  <span>Трансферы из Адлера/Сочи</span>
               </li>
               <li class="flex items-start gap-2 bg-md3-surface p-4 rounded-xl">
                  <span class="text-md3-primary mt-0.5">✔</span>
                  <span>Персональные экскурсии</span>
               </li>
               <li class="flex items-start gap-2 bg-md3-surface p-4 rounded-xl">
                  <span class="text-md3-primary mt-0.5">✔</span>
                  <span>Авторские туры</span>
               </li>
            </ul>

            <p class="pt-4 font-medium text-[20px]">
               <span class="font-bold text-md3-primary">Наша гарантия</span> — круглосуточная поддержка и лучшее соотношение цены и качества!
            </p>
         </div>
      </section>

      <!-- Форма обратной связи -->
      <div class="bg-md3-surface">
         <CallBackForm class="mb-16"/>
      </div>

      <div class="wrapper">
         <PassListingBanner/>
         <Advantages/>
      </div>



   </main>

</template>

<style scoped lang="scss">

.header {
   background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.2)), url("/main-page/banner.webp");
   display: flex;
   flex-direction: column;
   justify-content: center;
   padding-top: 150px;
   padding-bottom: 120px;
   background-position: center center;
   background-repeat: no-repeat;
   background-size: cover;

   &__types {
      color: #fff;
      margin-bottom: 8px;
      margin-top: 42px;
      font-weight: bold;
   }

   &__text {
      color: #fff;
      max-width: 600px;
      font-size: 20px;
      margin-bottom: 32px;
      margin-top: 32px;
   }

   &__menu {
      position: absolute;
      top: 10px;
      width: 100%;
   }

   &__breadcrumbs {
      color: #fff;
      margin-bottom: 32px;
   }

   &__title {
      font-size: 24px;
      @apply text-md3-onSurfaceVariant font-medium;
   }

   @media screen and (max-width: 950px) {
      padding-top: 100px;
      padding-bottom: 64px;

      &__title {
         font-size: 20px;
      }

      &__text {
         font-size: 16px;
      }
   }



}

.title {
   font-size: 32px;
   margin-top: 32px;
   text-align: center;
}

.services {
   display: grid;
   grid-template-columns: repeat(3, 1fr);
   margin-top: 24px;
   text-align: center;
   gap: 24px;
}
@media screen and (max-width: 710px) {



   .services {
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
   }
   .title {
      font-size: 24px;
   }

}


.service {
   box-shadow: 0 4px 12px 0 rgba(#002446,.06);


   background: #FFFFFF;
   border-radius: 10px;
   padding: 24px 16px;
   &__icon {
      display: block;
   }
   &__text {
      color: #6a6d81;
   }

   &__title {
      font-size: 18px;
      margin-bottom: 8px;
      margin-top: 16px;
      color: #111016FF;
   }
}

.about-text {
   text-align: center;
   max-width: 800px;
   font-size: 18px;
   font-weight: 500;
   color: #111016FF;
}

h2 {
   margin-bottom: 24px;
   margin-top: 32px;
}
.contacts-page {

   max-width: 800px;
   width: 100%;
   margin-top: 48px;
   display: flex;
   gap: 48px;

   .contacts {
      margin-top: 16px;
      width: 400px;
   }
   @media screen and (max-width: 700px) {
      flex-direction: column;

      .contacts {
         width: auto;
      }
   }






}

.map {
   width: 100%;
   height: 400px;

   &__frame {
      border-radius: 10px;
      border: none;
   }
}

.bank p {
   margin-top: 8px;
}

.contact {
   display: flex;
   align-items: center;
   gap: 8px;
   margin-bottom: 24px;
   color: #111016FF;

   &__desc {
      font-size: 12px;
      color: #6a6d81;
   }
}


</style>