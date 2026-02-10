<script setup lang="ts">
  import BookingBanner from '~/modules/Pages/MainPage/BookingBanner.vue';
  import PassListingBanner from '~/modules/Pages/MainPage/PassListingBanner.vue';
  import CallBackForm from '~/modules/Common/CallBackForm.vue';
  import HousingTypes from '~/modules/Pages/MainPage/HousingTypes.vue';
  import ReviewsWidget from '~/modules/Pages/MainPage/ReviewsWidget.vue';
  import Advantages from '~/modules/Pages/MainPage/Advantages.vue';
  import MetaTags from '~/modules/Pages/MainPage/MetaTags.vue';
  import MainPageServices from '~/modules/Pages/MainPage/MainPageServices.vue';

  useSeoMeta({
    title:
      'Жилье в Абхазии посуточно 2026 по самым выгодным ценам: бронирование с трансфером и экскурсиями',
    ogTitle:
      'Жилье в Абхазии посуточно 2026 по самым выгодным ценам: бронирование с трансфером и экскурсиями',
    description:
      'Аура Тур — сервис бронирования жилья в Абхазии с полным сопровождением. Квартиры посуточно, гостевые дома, отели и коттеджи у моря. Организуем трансферы из Адлера/Сочи, персональные экскурсии, авторские туры. Лучшие цены от 1 000₽/сутки — гарантия качества и поддержка 24/7!',
    ogDescription:
      'Аура Тур — сервис бронирования жилья в Абхазии с полным сопровождением. Квартиры посуточно, гостевые дома, отели и коттеджи у моря. Организуем трансферы из Адлера/Сочи, персональные экскурсии, авторские туры. Лучшие цены от 1 000₽/сутки — гарантия качества и поддержка 24/7!',
    ogImage: 'https://aura-tour-abkhazia.ru/seo/gagra.webp',
    ogImageSecureUrl: 'https://aura-tour-abkhazia.ru/seo/gagra.webp',
    ogImageAlt:
      'Жилье в Абхазии посуточно 2026 по самым выгодным ценам: бронирование с трансфером и экскурсиями',
    ogUrl: 'https://aura-tour-abkhazia.ru',
    ogType: 'website',
  });

  useHead({
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebSite',
              '@id': 'https://aura-tour-abkhazia.ru/#website',
              url: 'https://aura-tour-abkhazia.ru',
              name: 'Аура Тур Абхазия',
              publisher: {
                '@id': 'https://aura-tour-abkhazia.ru/#organization',
              },
              potentialAction: {
                '@type': 'SearchAction',
                target: 'https://aura-tour-abkhazia.ru/search?q={search_term_string}',
                'query-input': 'required name=search_term_string',
              },
            },

            {
              '@type': 'WebPage',
              '@id': 'https://aura-tour-abkhazia.ru/#homepage',
              url: 'https://aura-tour-abkhazia.ru',
              name: 'Жилье в Абхазии посуточно 2026 — бронирование с трансфером и экскурсиями',
              description:
                'Аура Тур — сервис бронирования жилья в Абхазии с полным сопровождением. Квартиры, гостевые дома, отели и коттеджи у моря. Персональный подбор, трансферы и экскурсии.',
              isPartOf: {
                '@id': 'https://aura-tour-abkhazia.ru/#website',
              },
              breadcrumb: {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Главная',
                    item: 'https://aura-tour-abkhazia.ru',
                  },
                ],
              },
              primaryImageOfPage: {
                '@type': 'ImageObject',
                url: 'https://aura-tour-abkhazia.ru/logo.png',
              },
            },

            {
              '@type': 'TravelAgency',
              '@id': 'https://aura-tour-abkhazia.ru/#organization',
              name: 'Аура Тур',
              legalName: 'Аура Тур Абхазия',
              url: 'https://aura-tour-abkhazia.ru',
              logo: 'https://aura-tour-abkhazia.ru/android-chrome-256x256.png',
              image: 'https://aura-tour-abkhazia.ru/logo.png',
              foundingDate: '2022',
              priceRange: 'от 1 000₽/сутки',
              address: {
                '@type': 'PostalAddress',
                addressCountry: 'Abkhazia',
                addressRegion: 'Abkhazia',
                addressLocality: 'Gudauta',
                postalCode: '384850',
                streetAddress: 'Очамчирская 90',
              },
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'customer service',
                telephone: '+7 (940) 997-67-02',
                email: 'lana.2015lana@mail.ru',
                availableLanguage: ['Russian'],
              },
              openingHoursSpecification: {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: [
                  'Monday',
                  'Tuesday',
                  'Wednesday',
                  'Thursday',
                  'Friday',
                  'Saturday',
                  'Sunday',
                ],
                opens: '00:00',
                closes: '23:59',
              },
              sameAs: [
                'https://www.instagram.com/aura_tur_abkhazia',
                'https://vk.com/aura_tourr',
                'https://t.me/laura_tour',
              ],
            },
          ],
        }),
      },
    ],
  });
</script>

<template>
  <BookingBanner />
  <main class="wrapper">
    <MainPageServices />
    <!--    <Advantages hydrate-never class="mt-12 mb-12" />-->
    <!--    <ReviewsWidget class="mb-12" />-->

    <CallBackForm />
    <HousingTypes />

    <!--     <PopularCities class="mt-12" />-->

    <!--     <PromoBanner/>-->
    <!--     <TourBanner/>-->
    <MetaTags hydrate-never class="mb-12" />
    <PassListingBanner hydrate-never />
  </main>
</template>

<style scoped lang="scss">
  .types {
    &__title {
      font-size: 32px;
      margin-top: 42px;
      text-align: center;
    }
    @media screen and (max-width: 650px) {
      &__title {
        font-size: 24px;
      }
    }
  }

  .about-text {
    text-align: center;
    max-width: 800px;
    font-size: 18px;
    font-weight: 500;
    color: #111016ff;
  }
</style>
