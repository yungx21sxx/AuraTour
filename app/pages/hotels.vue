<script setup lang="ts">
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';
  import TelegaIcon from '~/modules/MainPage/Icons/TelegaIcon.vue';
  import VkIcon from '~/modules/MainPage/Icons/VkIcon.vue';

  const isLoading = ref(true);

  useHead({
    title: 'Бронирование отелей и гостиниц в Абхазии | Аура Тур',
    meta: [
      {
        name: 'description',
        content:
          'Бронирование отелей и гостиниц в Абхазии. Широкий выбор вариантов размещения с удобной системой поиска и бронирования.',
      },
      {
        name: 'keywords',
        content:
          'отели Абхазия, гостиницы Абхазия, бронирование отелей, забронировать отель в Абхазии',
      },
      { property: 'og:title', content: 'Бронирование отелей и гостиниц в Абхазии | Аура Тур' },
      {
        property: 'og:description',
        content:
          'Бронирование отелей и гостиниц в Абхазии. Широкий выбор вариантов размещения с удобной системой поиска и бронирования.',
      },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: 'https://aura-tour-abkhazia.ru/hotels' },
    ],
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Бронирование отелей и гостиниц в Абхазии',
          description:
            'Бронирование отелей и гостиниц в Абхазии. Широкий выбор вариантов размещения с удобной системой поиска и бронирования.',
          url: 'https://aura-tour-abkhazia.ru/hotels',
        }),
      },
    ],
  });

  onBeforeMount(() => {
    const script = document.createElement('script');
    script.src = '//www.delfin-tour.ru/export/frame';
    script.defer = true;
    script.async = true;
    script.setAttribute('data-delfin', '12979');
    const dolphinNode = document.querySelector('#dolphin');
    if (dolphinNode) {
      dolphinNode.appendChild(script);

      script.onload = () => {
        isLoading.value = false;
      };
    }
  });
</script>

<template>
  <header class="banner">
    <div class="banner__body">
      <MenuMain variant="light" class="banner__menu" />
      <div class="banner__wrapper wrapper">
        <h1 class="banner__title">Отели в Абхазии</h1>
        <p class="banner__text">
          Мы предлагаем широкий выбор комфортабельных отелей по всей Абхазии. У нас вы найдете
          идеальное место для отдыха.
        </p>
        <div class="share">
          <p class="share__title">Новости и лучшие предложения</p>
          <div class="share__links">
            <NuxtLink target="_blank" external to="https://vk.com/aura_tourr" class="share__link">
              <VkIcon class="vk-icon" />
              <span>ВКонтакте</span>
            </NuxtLink>
            <div class="divider"></div>
            <NuxtLink target="_blank" external to="https://t.me/laura_tour" class="share__link">
              <TelegaIcon />
              <span>Telegram</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </header>
  <div class="booking-container">
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-content">
        <span
          class="inline-block size-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-700"
          role="status"
          aria-label="Загрузка"
        />
        <div class="loading-text">Загрузка модуля бронирования...</div>
      </div>
    </div>
    <div id="dolphin" class="dolphin-wrapper wrapper"></div>
  </div>
</template>

<style scoped lang="scss">
  .dolphin-wrapper {
    padding: 0 !important;
    min-height: 300px;
  }

  .booking-container {
    position: relative;
  }

  .loading-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(255, 255, 255, 0.95);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 10;
    min-height: 300px;
    backdrop-filter: blur(3px);
  }

  .loading-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    padding: 30px;
    background-color: white;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  }

  .loading-text {
    font-size: 18px;
    color: #333d46;
    font-weight: 500;
    text-align: center;
    margin-top: 5px;
  }

  .vk-icon {
    height: 14px;
  }
  .banner {
    padding: 150px 0;
    background-image:
      linear-gradient(to bottom, rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.2)),
      url('/main-page/banner.webp');
    background-size: cover;
    background-position: center;
    &__menu {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
    }

    .share__title {
      color: rgba(white, 0.9);
      margin-bottom: 16px;
      font-weight: 500;
      font-size: 18px;
    }

    .share__link {
      display: flex;
      gap: 10px;
      color: #ffffff;
      align-items: center;
    }

    .divider {
      width: 1px;
      height: 24px;
      background: rgba(white, 0.8);
    }

    .share__links {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 32px;
    }

    &__title {
      font-size: 56px;
      color: #ffffff;
      /* line-height: 56px; */
      font-weight: 600;
      margin-bottom: 16px;
    }

    &__text {
      background: linear-gradient(to right, rgba(232, 116, 44, 0.7), rgba(255, 255, 255, 0.2));
      backdrop-filter: blur(16px);
      border-radius: 12px;
      padding: 16px;
      font-size: 20px;
      line-height: 1.5;
      color: white;
      margin-bottom: 32px;
      max-width: 600px;

      transition:
        transform 0.2s ease,
        box-shadow 0.2s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 25px rgba(0, 0, 0, 0.2);
      }
    }
    &__info {
      border-left: 3px solid var(--primary-700);
      padding: 4px 0 4px 12px;
      margin-bottom: 32px;

      p {
        font-size: 20px;
        color: #fff;
        margin-bottom: 8px;
      }

      button {
        color: var(--primary-700);
      }
    }
    &__body {
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    &__cities {
      color: white;
      margin-top: 24px;
    }

    @media screen and (max-width: 750px) {
      height: 100svh;
      &__title {
        font-size: 36px;
        margin-bottom: 16px;
      }

      &__text {
        font-size: 18px;
      }

      &__info {
        padding: 2px 0 2px 8px;
        p {
          font-size: 16px;
          margin-bottom: 4px;
        }
      }
    }

    @media screen and (max-height: 620px) {
      padding: 64px 0;
      height: auto;
    }
  }
</style>
