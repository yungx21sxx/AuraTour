<script setup lang="ts">
  import {
    mdiMapMarker,
    mdiTrendingUp,
    mdiHomeCity,
    mdiAccountGroup,
    mdiArrowRight,
    mdiStar,
  } from '@mdi/js';
  import { ref, onMounted, onUnmounted } from 'vue';
  import { getWordWithProperEnding } from '~/utils/utils';
  import { numberToVariantsString } from '~/modules/Listing/utils/stringTransformers';

  // Список городов с фотографиями
  const popularCitiesWithPhotoList = [
    { cityName: 'Гагра', photo: '/popular/gagra.jpg' },
    { cityName: 'Пицунда', photo: '/popular/picunda.jpg' },
    { cityName: 'Цандрипш', photo: '/popular/can.jpg' },
    { cityName: 'Гудаута', photo: '/popular/gudauta.jpg' },
    { cityName: 'Новый Афон', photo: '/popular/afon.jpg' },
    { cityName: 'Сухум', photo: '/popular/suhum.jpg' },
  ];

  // Функция для получения фото города
  const getCityPhoto = (cityName: string) => {
    const city = popularCitiesWithPhotoList.find((c) => c.cityName === cityName);
    return city ? city.photo : null;
  };

  // Данные из cities-with-types.json с MD3 цветами и фоновыми изображениями
  const popularCities = [
    {
      name: 'Гагра',
      slug: 'gagra',
      path: '/search/city/gagra',
      listingCount: 247,
      icon: '🏖️',
      photo: getCityPhoto('Гагра'),
      types: [
        {
          name: 'Квартиры, апартаменты',
          listingCount: 95,
          slug: 'flat',
          path: '/search/city/gagra/flat',
          emoji: '🏢',
        },
        {
          name: 'Гостиницы и отели',
          listingCount: 93,
          slug: 'hotels',
          path: '/search/city/gagra/hotels',
          emoji: '🏨',
        },
        {
          name: 'Гостевые дома',
          listingCount: 43,
          slug: 'guest-house',
          path: '/search/city/gagra/guest-house',
          emoji: '🏠',
        },
        {
          name: 'Коттеджи',
          listingCount: 13,
          slug: 'cottages',
          path: '/search/city/gagra/cottages',
          emoji: '🏘️',
        },
        {
          name: 'Дома под ключ',
          listingCount: 3,
          slug: 'house',
          path: '/search/city/gagra/house',
          emoji: '🏡',
        },
      ],
    },
    {
      name: 'Гудаута',
      slug: 'gudauta',
      path: '/search/city/gudauta',
      listingCount: 184,
      icon: '🏔️',
      photo: getCityPhoto('Гудаута'),
      types: [
        {
          name: 'Гостевые дома',
          listingCount: 41,
          slug: 'guest-house',
          path: '/search/city/gudauta/guest-house',
          emoji: '🏠',
        },
        {
          name: 'Гостиницы и отели',
          listingCount: 40,
          slug: 'hotels',
          path: '/search/city/gudauta/hotels',
          emoji: '🏨',
        },
        {
          name: 'Коттеджи',
          listingCount: 39,
          slug: 'cottages',
          path: '/search/city/gudauta/cottages',
          emoji: '🏘️',
        },
        {
          name: 'Квартиры, апартаменты',
          listingCount: 38,
          slug: 'flat',
          path: '/search/city/gudauta/flat',
          emoji: '🏢',
        },
        {
          name: 'Дома под ключ',
          listingCount: 25,
          slug: 'house',
          path: '/search/city/gudauta/house',
          emoji: '🏡',
        },
      ],
    },
    {
      name: 'Сухум',
      slug: 'suhum',
      path: '/search/city/suhum',
      listingCount: 149,
      icon: '🏛️',
      photo: getCityPhoto('Сухум'),
      types: [
        {
          name: 'Гостиницы и отели',
          listingCount: 60,
          slug: 'hotels',
          path: '/search/city/suhum/hotels',
          emoji: '🏨',
        },
        {
          name: 'Квартиры, апартаменты',
          listingCount: 49,
          slug: 'flat',
          path: '/search/city/suhum/flat',
          emoji: '🏢',
        },
        {
          name: 'Гостевые дома',
          listingCount: 20,
          slug: 'guest-house',
          path: '/search/city/suhum/guest-house',
          emoji: '🏠',
        },
        {
          name: 'Коттеджи',
          listingCount: 10,
          slug: 'cottages',
          path: '/search/city/suhum/cottages',
          emoji: '🏘️',
        },
      ],
    },
    {
      name: 'Пицунда',
      slug: 'picunda',
      path: '/search/city/picunda',
      listingCount: 109,
      icon: '🌲',
      photo: getCityPhoto('Пицунда'),
      types: [
        {
          name: 'Гостиницы и отели',
          listingCount: 50,
          slug: 'hotels',
          path: '/search/city/picunda/hotels',
          emoji: '🏨',
        },
        {
          name: 'Гостевые дома',
          listingCount: 24,
          slug: 'guest-house',
          path: '/search/city/picunda/guest-house',
          emoji: '🏠',
        },
        {
          name: 'Коттеджи',
          listingCount: 19,
          slug: 'cottages',
          path: '/search/city/picunda/cottages',
          emoji: '🏘️',
        },
        {
          name: 'Квартиры, апартаменты',
          listingCount: 12,
          slug: 'flat',
          path: '/search/city/picunda/flat',
          emoji: '🏢',
        },
      ],
    },
    {
      name: 'Новый Афон',
      slug: 'novyy-afon',
      path: '/search/city/novyy-afon',
      listingCount: 71,
      icon: '⛪',
      photo: getCityPhoto('Новый Афон'),
      types: [
        {
          name: 'Гостиницы и отели',
          listingCount: 34,
          slug: 'hotels',
          path: '/search/city/novyy-afon/hotels',
          emoji: '🏨',
        },
        {
          name: 'Гостевые дома',
          listingCount: 15,
          slug: 'guest-house',
          path: '/search/city/novyy-afon/guest-house',
          emoji: '🏠',
        },
        {
          name: 'Коттеджи',
          listingCount: 12,
          slug: 'cottages',
          path: '/search/city/novyy-afon/cottages',
          emoji: '🏘️',
        },
      ],
    },
    {
      name: 'Цандрипш',
      slug: 'candripsh',
      path: '/search/city/candripsh',
      listingCount: 69,
      icon: '🌊',
      photo: getCityPhoto('Цандрипш'),
      types: [
        {
          name: 'Гостиницы и отели',
          listingCount: 49,
          slug: 'hotels',
          path: '/search/city/candripsh/hotels',
          emoji: '🏨',
        },
        {
          name: 'Гостевые дома',
          listingCount: 18,
          slug: 'guest-house',
          path: '/search/city/candripsh/guest-house',
          emoji: '🏠',
        },
      ],
    },
  ];

  // Популярные типы жилья по всей Абхазии с MD3 цветами
  const popularTypes = [
    {
      name: 'Отели в Абхазии',
      path: '/search/type/hotels',
      emoji: '🏨',
      gradient: 'blue-purple',
      description: 'Лучшие отели на берегу моря',
    },
    {
      name: 'Коттеджи посуточно',
      path: '/search/type/cottages',
      emoji: '🏘️',
      gradient: 'green-teal',
      description: 'Уютные дома для отдыха',
    },
    {
      name: 'Гостевые дома',
      path: '/search/type/guest-house',
      emoji: '🏠',
      gradient: 'orange-red',
      description: 'Семейная атмосфера',
    },
    {
      name: 'Квартиры посуточно',
      path: '/search/type/flat',
      emoji: '🏢',
      gradient: 'indigo-blue',
      description: 'Современные апартаменты',
    },
    {
      name: 'Дома под ключ',
      path: '/search/type/house',
      emoji: '🏡',
      gradient: 'pink-rose',
      description: 'Полный комфорт',
    },
  ];

  // Animation refs
  const typesRef = ref<HTMLElement | null>(null);
  const citiesRef = ref<HTMLElement | null>(null);

  // Intersection Observer for animations

  onMounted(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fade-in-up');
          }
        });
      },
      { threshold: 0.2 },
    );
    if (typesRef.value) {
      observer.observe(typesRef.value);
    }
    if (citiesRef.value) {
      observer.observe(citiesRef.value);
    }
    onUnmounted(() => {
      observer.disconnect();
    });
  });
</script>

<template>
  <!-- Блок типов жилья -->
  <section ref="typesRef">
    <div class="types-grid">
      <v-card
        v-for="(type, index) in popularTypes"
        :key="type.path"
        class="type-card"
        :class="`gradient-${type.gradient}`"
        elevation="0"
        :to="type.path"
      >
        <v-card-text class="type-content">
          <div class="type-icon-wrapper">
            <div class="type-emoji">{{ type.emoji }}</div>
            <div class="type-glow"></div>
          </div>

          <div class="type-info">
            <h3 class="type-name">{{ type.name }}</h3>
            <p class="type-description">{{ type.description }}</p>
          </div>

          <div class="type-action">
            <v-btn variant="text" :ripple="false" class="explore-btn" :append-icon="mdiArrowRight">
              Посмотреть
            </v-btn>
          </div>
        </v-card-text>
      </v-card>
    </div>
  </section>

  <!-- Блок городов -->
  <section ref="citiesRef">
    <div class="section-header mt-12">
      <div class="w-[60px] h-[4px] bg-primary mx-auto rounded-[2px] mb-4"></div>
      <h2 class="section-title">Популярные города Абхазии</h2>
      <p class="section-subtitle">Откройте для себя лучшие курорты с широким выбором жилья</p>
    </div>

    <div class="cities-grid">
      <v-card v-for="city in popularCities" :key="city.slug" class="city-card" elevation="0">
        <!-- Фоновое изображение города -->
        <div class="city-image" :style="{ backgroundImage: `url(${city.photo})` }">
          <div class="city-overlay"></div>
          <div class="city-header">
            <div class="city-icon">{{ city.icon }}</div>
            <div class="city-main-info">
              <h3 class="city-name">{{ city.name }}</h3>
              <p class="city-count">
                {{ numberToVariantsString(city.listingCount) }}
              </p>
            </div>
          </div>
        </div>

        <!-- Типы жилья в городе -->
        <v-card-text class="city-types">
          <div class="types-list">
            <NuxtLink
              v-for="cityType in city.types.slice(0, 4)"
              :key="cityType.slug"
              :to="cityType.path"
              class="city-type-chip"
              external
            >
              <span class="type-emoji">{{ cityType.emoji }}</span>
              <span class="type-name">{{ cityType.name }}</span>
              <v-chip size="small" class="type-count" variant="tonal" color="primary">
                {{ cityType.listingCount }}
              </v-chip>
            </NuxtLink>
          </div>

          <v-divider class="mt-4 mb-3" />

          <div class="city-actions">
            <NuxtLink :to="city.path" external class="view-all-btn">
              <v-btn
                variant="tonal"
                color="primary"
                block
                :append-icon="mdiArrowRight"
                class="text-none"
              >
                Смотреть все в {{ city.name }}
              </v-btn>
            </NuxtLink>
          </div>
        </v-card-text>
      </v-card>
    </div>
  </section>
</template>

<style scoped lang="scss">
  // Анимации
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(30px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .animate-fade-in-up {
    animation: fadeInUp 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  }

  // Общие стили секций
  .housing-types-section,
  .cities-section {
    padding: 80px 0;

    @media (max-width: 768px) {
      padding: 60px 0;
    }
  }

  .cities-section {
    background: linear-gradient(
      135deg,
      rgb(var(--v-theme-surfaceContainerLowest)) 0%,
      rgb(var(--v-theme-surfaceContainerLow)) 100%
    );
  }

  // Заголовки секций
  .section-header {
    text-align: center;
    margin-bottom: 48px;

    @media (max-width: 768px) {
      margin-bottom: 32px;
    }
  }

  .section-title {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    font-size: 2.5rem;
    font-weight: 600;
    color: rgb(var(--v-theme-onSurface));
    margin-bottom: 16px;

    @media (max-width: 768px) {
      font-size: 2rem;
      gap: 8px;
    }
  }

  .title-icon {
    color: rgb(var(--v-theme-primary));
    font-size: 2.5rem !important;

    @media (max-width: 768px) {
      font-size: 2rem !important;
    }
  }

  .section-subtitle {
    font-size: 1.125rem;
    color: rgb(var(--v-theme-onSurfaceVariant));
    max-width: 600px;
    margin: 0 auto;
    line-height: 1.6;

    @media (max-width: 768px) {
      font-size: 1rem;
      padding: 0 16px;
    }
  }

  // Грид типов жилья
  .types-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 24px;

    @media (max-width: 768px) {
      grid-template-columns: 1fr;
      gap: 16px;
    }
  }

  // Карточки типов жилья
  .type-card {
    position: relative;
    border-radius: 24px !important;
    overflow: hidden;
    cursor: pointer;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    border: 1px solid rgba(var(--v-theme-outline), 0.12);

    &:hover {
      transform: translateY(-8px);
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);

      .type-glow {
        opacity: 1;
        transform: scale(1.2);
      }

      .explore-btn {
        transform: translateX(4px);
      }
    }
  }

  // Градиенты для типов жилья
  .gradient-blue-purple {
    background: linear-gradient(
      135deg,
      rgba(var(--v-theme-primary), 0.1) 0%,
      rgba(var(--v-theme-secondary), 0.05) 100%
    );
  }

  .gradient-green-teal {
    background: linear-gradient(135deg, rgba(76, 175, 80, 0.1) 0%, rgba(0, 150, 136, 0.05) 100%);
  }

  .gradient-orange-red {
    background: linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(244, 67, 54, 0.05) 100%);
  }

  .gradient-indigo-blue {
    background: linear-gradient(135deg, rgba(63, 81, 181, 0.1) 0%, rgba(33, 150, 243, 0.05) 100%);
  }

  .gradient-pink-rose {
    background: linear-gradient(135deg, rgba(233, 30, 99, 0.1) 0%, rgba(156, 39, 176, 0.05) 100%);
  }

  .type-content {
    display: flex;
    flex-direction: column;
    height: 200px;
    padding: 24px !important;
  }

  .type-icon-wrapper {
    position: relative;
    margin-bottom: 20px;
  }

  .type-emoji {
    font-size: 3rem;
    margin-bottom: 8px;
    filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.1));

    @media screen and (max-width: 700px) {
      font-size: 2rem;
      margin-bottom: 4px;
    }
  }

  .type-glow {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) scale(0.8);
    width: 80px;
    height: 80px;
    background: radial-gradient(circle, rgba(var(--v-theme-primary), 0.2) 0%, transparent 70%);
    border-radius: 50%;
    opacity: 0;
    transition: all 0.4s ease;
    z-index: -1;
  }

  .type-info {
    flex: 1;
  }

  .type-name {
    font-size: 1.375rem;
    font-weight: 600;
    color: rgb(var(--v-theme-onSurface));
    margin-bottom: 8px;
    line-height: 1.3;
  }

  .type-description {
    font-size: 0.875rem;
    color: rgb(var(--v-theme-onSurfaceVariant));
    line-height: 1.5;
    margin: 0;
  }

  .type-action {
    margin-top: auto;
  }

  .explore-btn {
    color: rgb(var(--v-theme-primary)) !important;
    font-weight: 500 !important;
    padding: 0 !important;
    min-width: auto !important;
    transition: transform 0.3s ease;

    :deep(.v-btn__append) {
      margin-left: 4px;
    }
  }

  // Грид городов
  .cities-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
    gap: 32px;

    @media (max-width: 768px) {
      grid-template-columns: 1fr;
      gap: 24px;
    }
  }

  // Карточки городов
  .city-card {
    border-radius: 24px !important;
    overflow: hidden;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    background: rgb(var(--v-theme-surface));
    border: 1px solid rgba(var(--v-theme-outline), 0.12);

    &:hover {
      transform: translateY(-6px);
      box-shadow: 0 16px 32px rgba(0, 0, 0, 0.12);
    }
  }

  .city-image {
    position: relative;
    height: 200px;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
  }

  .city-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0.1) 0%, rgba(0, 0, 0, 0.6) 100%);
  }

  .city-header {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 24px;
    display: flex;
    align-items: center;
    gap: 16px;
    z-index: 1;
  }

  .city-icon {
    font-size: 2.5rem;
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
  }

  .city-main-info {
    flex: 1;
  }

  .city-name {
    font-size: 1.5rem;
    font-weight: 600;
    color: white;
    margin: 0 0 4px 0;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  }

  .city-count {
    font-size: 0.875rem;
    color: rgba(255, 255, 255, 0.9);
    margin: 0;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  }

  .city-types {
    padding: 24px !important;
  }

  .types-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .city-type-chip {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: rgb(var(--v-theme-surfaceContainerLow));
    border-radius: 16px;
    text-decoration: none;
    color: inherit;
    transition: all 0.3s ease;
    border: 1px solid rgba(var(--v-theme-outline), 0.08);

    &:hover {
      background: rgb(var(--v-theme-surfaceContainerHigh));
      transform: translateX(4px);
      border-color: rgba(var(--v-theme-primary), 0.2);
    }

    .type-emoji {
      font-size: 1.25rem;
    }

    .type-name {
      flex: 1;
      font-size: 0.875rem;
      font-weight: 500;
      color: rgb(var(--v-theme-onSurface));
    }

    .type-count {
      font-size: 0.75rem;
      font-weight: 600;
    }
  }

  .city-actions {
    .view-all-btn {
      text-decoration: none;
      display: block;
    }
  }

  // Адаптивность
  @media (max-width: 600px) {
    .types-grid {
      grid-template-columns: 1fr;
      gap: 16px;
    }

    .cities-grid {
      grid-template-columns: 1fr;
      gap: 20px;
    }

    .type-content {
      height: auto;
      min-height: 180px;
      padding: 20px !important;
    }

    .city-header {
      padding: 20px;
      gap: 12px;
    }

    .city-icon {
      font-size: 2rem;
    }

    .city-name {
      font-size: 1.25rem;
    }

    .city-types {
      padding: 20px !important;
    }
  }
</style>
