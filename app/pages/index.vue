<script setup lang="ts">
  import CallBackForm from '~/common/ui/base/CallBackForm.vue';
  import BookingBanner from '~/modules/MainPage/BookingBanner.vue';
  import HousingTypes from '~/modules/MainPage/HousingTypes.vue';
  import MainPageServices from '~/modules/MainPage/MainPageServices.vue';
  import MetaTags from '~/modules/MainPage/MetaTags.vue';
  import PassListingBanner from '~/modules/MainPage/PassListingBanner.vue';

  useSeoMeta({
    title: 'Жильё в Абхазии посуточно у моря — цены 2026 | Аура Тур',
    ogTitle: 'Жильё в Абхазии посуточно у моря — цены 2026 | Аура Тур',
    description:
      'Аура Тур — подбор жилья в Абхазии у моря: квартиры, гостевые дома, отели и коттеджи. Бронирование на ваши даты, трансфер из Адлера и Сочи, экскурсии.',
    ogDescription:
      'Аура Тур — подбор жилья в Абхазии у моря: квартиры, гостевые дома, отели и коттеджи. Бронирование на ваши даты, трансфер из Адлера и Сочи, экскурсии.',
    ogImage: 'https://aura-tour-abkhazia.ru/seo/gagra.webp',
    ogImageSecureUrl: 'https://aura-tour-abkhazia.ru/seo/gagra.webp',
    ogImageAlt: 'Жильё в Абхазии посуточно у моря — цены 2026 | Аура Тур',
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
  <div>
    <BookingBanner />
    <main class="wrapper">
      <MainPageServices />
      <!--    <Advantages hydrate-never class="mt-12 mb-12" />-->
      <!--    <ReviewsWidget class="mb-12" />-->

      <HousingTypes />
      <MetaTags hydrate-never class="mb-12" />
      <div id="submit" class="scroll-mt-24">
        <CallBackForm />
      </div>

      <!--     <PopularCities class="mt-12" />-->

      <!--     <PromoBanner/>-->
      <!--     <TourBanner/>-->

      <PassListingBanner hydrate-never />
    </main>
  </div>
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
