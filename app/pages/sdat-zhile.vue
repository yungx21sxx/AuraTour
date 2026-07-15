<script setup lang="ts">
  import {
    mdiArrowRight,
    mdiCheckCircleOutline,
    mdiHomePlusOutline,
    mdiShieldCheckOutline,
  } from '@mdi/js';
  import useAuthModal from '~/modules/Auth/composables/useAuthModal';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const authUser = useAuthUser();
  const { openAuthModal } = useAuthModal();

  const breadcrumbs = [
    {
      title: 'Главная',
      disabled: false,
      href: '/',
    },
    {
      title: 'Сдать жилье',
      disabled: true,
      href: '/sdat-zhile',
    },
  ];

  const canonicalUrl = 'https://aura-tour-abkhazia.ru/sdat-zhile';
  const pageTitle = 'Сдать жилье в Абхазии через Аура Тур';
  const pageDescription =
    'SEO-лендинг для владельцев жилья в Абхазии: как зарегистрироваться, загрузить объект через личный кабинет, отправить его на модерацию и разместить на Аура Тур.';

  const steps = [
    {
      title: '1. Зарегистрируйтесь',
      text: 'Сначала создайте аккаунт на сайте. После регистрации вы получите доступ к личному кабинету владельца.',
    },
    {
      title: '2. Загрузите объект через личный кабинет',
      text: 'Перейдите в личный кабинет, заполните карточку объекта, добавьте описание, фотографии, адрес, цены и правила проживания.',
    },
    {
      title: '3. Отправьте объект на модерацию',
      text: 'После заполнения карточки отправьте объект на проверку. Мы смотрим корректность данных и качество оформления.',
    },
    {
      title: '4. Дождитесь размещения',
      text: 'После успешной модерации объект публикуется на сайте и становится доступен гостям для бронирования.',
    },
  ];

  const benefits = [
    'Размещение на площадке, ориентированной на отдых в Абхазии',
    'Понятный путь публикации: регистрация, загрузка, модерация, размещение',
    'Прозрачная проверка объекта перед публикацией',
    'Удобное управление карточкой объекта через личный кабинет',
  ];

  const faqItems = [
    {
      question: 'Что нужно сделать перед добавлением объекта?',
      answer:
        'Перед добавлением объекта нужно зарегистрироваться на сайте. Без аккаунта доступ к личному кабинету и созданию карточки объекта недоступен.',
    },
    {
      question: 'Куда загружать объект после регистрации?',
      answer:
        'После регистрации перейдите в личный кабинет, откройте раздел с объектами и загрузите новый объект, заполнив всю необходимую информацию.',
    },
    {
      question: 'Когда объект появится на сайте?',
      answer:
        'Объект появляется на сайте после прохождения модерации. Сначала он отправляется на проверку, затем размещается после одобрения.',
    },
  ];

  useSeoMeta({
    title: `${pageTitle} | Аура Тур`,
    ogTitle: `${pageTitle} | Аура Тур`,
    description: pageDescription,
    ogDescription: pageDescription,
    ogUrl: canonicalUrl,
    ogType: 'website',
  });

  useHead({
    link: [
      {
        rel: 'canonical',
        href: canonicalUrl,
      },
    ],
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              '@id': `${canonicalUrl}#webpage`,
              url: canonicalUrl,
              name: pageTitle,
              description: pageDescription,
              breadcrumb: {
                '@id': `${canonicalUrl}#breadcrumbs`,
              },
            },
            {
              '@type': 'BreadcrumbList',
              '@id': `${canonicalUrl}#breadcrumbs`,
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Главная',
                  item: 'https://aura-tour-abkhazia.ru/',
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Сдать жилье',
                  item: canonicalUrl,
                },
              ],
            },
            {
              '@type': 'Service',
              name: 'Размещение жилья на Аура Тур',
              description:
                'Услуга для владельцев жилья: регистрация, загрузка объекта через личный кабинет, модерация и размещение на сайте.',
              provider: {
                '@type': 'Organization',
                name: 'Аура Тур',
                url: 'https://aura-tour-abkhazia.ru/',
              },
              areaServed: 'Абхазия',
            },
            {
              '@type': 'HowTo',
              name: 'Как разместить жилье на Аура Тур',
              description:
                'Пошаговая инструкция для владельцев жилья: зарегистрироваться, загрузить объект, отправить на модерацию и дождаться размещения.',
              step: steps.map((step, index) => ({
                '@type': 'HowToStep',
                position: index + 1,
                name: step.title,
                text: step.text,
                url: canonicalUrl,
              })),
            },
            {
              '@type': 'FAQPage',
              mainEntity: faqItems.map((item) => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: item.answer,
                },
              })),
            },
          ],
        }),
      },
    ],
  });

  const handlePrimaryAction = async () => {
    if (authUser.value) {
      await navigateTo('/lk/listings');
      return;
    }

    openAuthModal();
  };
</script>

<template>
  <header class="hero">
    <MenuMain variant="light" class="hero__menu" />
    <div class="wrapper hero__wrapper">
      <div class="hero__content">
        <v-breadcrumbs :items="breadcrumbs" class="hero__breadcrumbs" />
        <div class="hero__badge">Для владельцев жилья в Абхазии</div>
        <h1 class="hero__title">Сдайте жилье через Аура Тур</h1>
        <p class="hero__text">
          Начните с регистрации, затем загрузите объект через личный кабинет, отправьте его на
          модерацию и дождитесь размещения на сайте.
        </p>
        <div class="hero__actions">
          <v-btn
            color="primary"
            size="large"
            class="hero__btn"
            :append-icon="mdiArrowRight"
            @click="handlePrimaryAction"
          >
            {{ authUser ? 'Перейти в личный кабинет' : 'Зарегистрироваться' }}
          </v-btn>
          <v-btn
            variant="outlined"
            size="large"
            class="hero__btn"
            href="/lk/create-listing"
            :disabled="!authUser"
          >
            Загрузить объект
          </v-btn>
        </div>
      </div>
    </div>
  </header>

  <main class="pb-16 mt-8 space-y-6">
    <section class="wrapper mt-8">
      <div class="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div class="panel">
          <h2 class="section-title">Как разместить объект</h2>
          <div class="steps">
            <article v-for="step in steps" :key="step.title" class="step-card">
              <div class="step-card__icon">
                <v-icon :icon="mdiCheckCircleOutline" color="primary" />
              </div>
              <div>
                <h3 class="step-card__title">{{ step.title }}</h3>
                <p class="step-card__text">{{ step.text }}</p>
              </div>
            </article>
          </div>
        </div>

        <div class="stack">
          <section class="panel">
            <div class="panel__head">
              <v-icon :icon="mdiHomePlusOutline" color="primary" />
              <h2 class="section-title mb-0">Что подготовить для публикации</h2>
            </div>
            <ul class="feature-list">
              <li>Название и тип объекта</li>
              <li>Точный адрес и описание</li>
              <li>Фотографии хорошего качества</li>
              <li>Цены, условия проживания и правила размещения</li>
              <li>Контактные данные для связи</li>
            </ul>
          </section>

          <section class="panel panel_accent">
            <div class="panel__head">
              <v-icon :icon="mdiShieldCheckOutline" color="primary" />
              <h2 class="section-title mb-0">Почему это удобно</h2>
            </div>
            <ul class="feature-list">
              <li v-for="benefit in benefits" :key="benefit">{{ benefit }}</li>
            </ul>
          </section>
        </div>
      </div>
    </section>

    <section class="wrapper mt-8">
      <div class="panel cta">
        <div>
          <h2 class="section-title mb-2">Коротко о процессе</h2>
          <p class="cta__text">
            Зарегистрируйтесь, откройте личный кабинет, загрузите объект, отправьте его на модерацию
            и после одобрения он будет размещен на сайте.
          </p>
        </div>
        <div class="cta__actions">
          <v-btn color="primary" size="large" @click="handlePrimaryAction">
            {{ authUser ? 'Открыть личный кабинет' : 'Создать аккаунт' }}
          </v-btn>
          <v-btn
            v-if="authUser"
            variant="outlined"
            size="large"
            href="/lk/create-listing"
            :append-icon="mdiArrowRight"
          >
            Перейти к загрузке
          </v-btn>
        </div>
      </div>
    </section>

    <section class="wrapper mt-8">
      <div class="panel">
        <h2 class="section-title">Частые вопросы</h2>
        <v-expansion-panels variant="accordion">
          <v-expansion-panel v-for="item in faqItems" :key="item.question">
            <v-expansion-panel-title>{{ item.question }}</v-expansion-panel-title>
            <v-expansion-panel-text>{{ item.answer }}</v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </div>
    </section>
  </main>
</template>

<style scoped lang="scss">
  .hero {
    background-image:
      linear-gradient(to bottom, rgba(12, 16, 31, 0.55), rgba(12, 16, 31, 0.28)),
      url('/main-page/pass-background.webp');
    background-position: center;
    background-repeat: no-repeat;
    background-size: cover;
    min-height: 560px;
    position: relative;
    display: flex;
    align-items: center;

    &__menu {
      position: absolute;
      top: 10px;
      width: 100%;
    }

    &__wrapper {
      width: 100%;
      padding-top: 96px;
      padding-bottom: 48px;
    }

    &__content {
      max-width: 760px;
      border-radius: 28px;
      padding: 28px;
      background: color-mix(in srgb, var(--md3-surface) 88%, transparent);
      border: 1px solid color-mix(in srgb, var(--md3-outlineVariant) 70%, transparent);
      backdrop-filter: blur(10px);
      box-shadow:
        0 24px 60px rgba(0, 0, 0, 0.3),
        0 4px 16px rgba(0, 0, 0, 0.15);
    }

    &__breadcrumbs {
      margin-bottom: 12px;
    }

    &__badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      background: color-mix(in srgb, var(--md3-primaryContainer) 75%, transparent);
      color: var(--md3-onPrimaryContainer);
      font-size: 13px;
      font-weight: 600;
      padding: 8px 14px;
    }

    &__title {
      margin-top: 18px;
      font-size: 42px;
      line-height: 1.15;
      font-weight: 800;
      color: var(--md3-onSurface);
    }

    &__text {
      margin-top: 18px;
      max-width: 620px;
      font-size: 18px;
      line-height: 1.6;
      color: var(--md3-onSurfaceVariant);
    }

    &__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 24px;
    }

    &__btn {
      min-height: 48px;
      border-radius: 14px;
      padding-inline: 20px;
    }
  }

  .panel {
    border: 1px solid var(--md3-outlineVariant);
    border-radius: 28px;
    background: var(--md3-surface);
    padding: 24px;
    box-shadow: 0 8px 24px rgba(0, 36, 70, 0.05);

    &_accent {
      background: color-mix(in srgb, var(--md3-primaryContainer) 28%, var(--md3-surface));
    }

    &__head {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
    }
  }

  .section-title {
    margin: 0 0 20px;
    font-size: 30px;
    line-height: 1.2;
    color: var(--md3-onSurface);
  }

  .steps {
    display: grid;
    gap: 14px;
  }

  .step-card {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 14px;
    padding: 18px;
    border-radius: 22px;
    border: 1px solid var(--md3-outlineVariant);
    background: color-mix(in srgb, var(--md3-surfaceVariant) 42%, white);

    &__icon {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 999px;
      background: var(--md3-primaryContainer);
      flex-shrink: 0;
    }

    &__title {
      margin: 0 0 8px;
      font-size: 20px;
      color: var(--md3-onSurface);
    }

    &__text {
      margin: 0;
      font-size: 16px;
      line-height: 1.6;
      color: var(--md3-onSurfaceVariant);
    }
  }

  .stack {
    display: grid;
    gap: 16px;
  }

  .feature-list {
    margin: 0;
    padding-left: 20px;
    display: grid;
    gap: 10px;
    color: var(--md3-onSurfaceVariant);
    line-height: 1.6;
    font-size: 16px;
  }

  .cta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;

    &__text {
      margin: 0;
      max-width: 720px;
      font-size: 17px;
      line-height: 1.6;
      color: var(--md3-onSurfaceVariant);
    }

    &__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
  }

  @media screen and (max-width: 960px) {
    .hero {
      min-height: auto;

      &__wrapper {
        padding-top: 100px;
      }

      &__content {
        padding: 22px;
      }

      &__title {
        font-size: 34px;
      }
    }

    .section-title {
      font-size: 26px;
    }

    .cta {
      flex-direction: column;
      align-items: flex-start;
    }
  }

  @media screen and (max-width: 640px) {
    .hero {
      &__title {
        font-size: 28px;
      }

      &__text {
        font-size: 16px;
      }

      &__actions {
        flex-direction: column;
      }

      &__btn {
        width: 100%;
      }
    }

    .panel {
      padding: 18px;
      border-radius: 22px;
    }

    .step-card {
      grid-template-columns: 1fr;
    }

    .section-title {
      font-size: 22px;
    }
  }
</style>
