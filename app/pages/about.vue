<script setup lang="ts">
  import useSearch from '~/modules/Booking/composables/useSearch';
  import CallBackForm from '~/modules/Common/CallBackForm.vue';
  import MenuMain from '~/modules/Menu/components/MenuMain.vue';
  import IpDetailsCard from '~/modules/Pages/About/IpDetailsCard.vue';
  import MainPageServices from '~/modules/Pages/MainPage/MainPageServices.vue';
  import PassListingBanner from '~/modules/Pages/MainPage/PassListingBanner.vue';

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
    },
  ];

  const { searchData } = useSearch();

  useSeoMeta({
    title: 'Аура Тур — ваш гид по незабываемому отдыху в Абхазии',
    description:
      'Более 800 вариантов жилья, персональный подход и полный спектр услуг для вашего идеального отпуска.',
  });
</script>

<template>
  <header class="header">
    <MenuMain variant="light" class="header__menu" />
    <div class="wrapper header__wrapper">
      <div class="header__content">
        <v-breadcrumbs :items="breadcrumbs" class="header__breadcrumbs" />
        <h1 class="header__title">
          <span class="header__title-accent">Аура Тур</span> — ваш гид по отдыху в Абхазии
        </h1>
        <p class="header__text">
          Подбор жилья, трансферы и экскурсии — быстро, удобно, под ваш бюджет.
        </p>
        <div class="header__actions">
          <div class="header__actions-label">Смотреть жилье</div>
          <v-chip-group class="header__chips" show-arrow>
            <v-chip
              v-for="type of searchData.listingTypes"
              :key="type.id"
              variant="outlined"
              :href="`/search/type/${type.slug}`"
              >{{ type.name }}</v-chip
            >
          </v-chip-group>
        </div>
      </div>
    </div>
  </header>
  <main class="mt-8">
    <section class="mb-10">
      <div class="wrapper">
        <div
          class="relative overflow-hidden rounded-3xl border border-md3-outlineVariant bg-gradient-to-br from-md3-primaryContainer via-md3-surface to-md3-surfaceVariant p-6 md:p-10"
        >
          <div class="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-start">
            <div class="text-left">
              <div
                class="inline-flex items-center gap-2 rounded-full border border-md3-outlineVariant bg-md3-surface px-4 py-2 text-sm font-medium text-md3-onSurfaceVariant"
              >
                <span class="text-md3-primary">●</span>
                На рынке с 2015 года
              </div>
              <h2
                class="mt-4 text-[28px] md:text-[36px] font-bold leading-tight tracking-tight text-md3-onSurface"
              >
                Организуем отдых в Абхазии <br class="hidden sm:block" />
                <span class="text-md3-primary">так, будто для себя</span>
              </h2>
              <p class="mt-4 text-base md:text-lg leading-relaxed text-md3-onSurfaceVariant">
                Берем на себя подбор жилья, трансферы и экскурсии, чтобы вы просто наслаждались
                поездкой. Подбираем варианты под ваш бюджет и формат отдыха.
              </p>

              <div class="mt-6 grid gap-3">
                <div
                  class="flex items-start gap-3 rounded-2xl border border-md3-outlineVariant bg-md3-surface p-4"
                >
                  <span
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
                    >✔</span
                  >
                  <div>
                    <div class="font-semibold text-md3-onSurface">Персональный подбор</div>
                    <div class="text-sm text-md3-onSurfaceVariant">
                      Учитываем даты, бюджет и пожелания к локации
                    </div>
                  </div>
                </div>
                <div
                  class="flex items-start gap-3 rounded-2xl border border-md3-outlineVariant bg-md3-surface p-4"
                >
                  <span
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
                    >✔</span
                  >
                  <div>
                    <div class="font-semibold text-md3-onSurface">Сопровождение 24/7</div>
                    <div class="text-sm text-md3-onSurfaceVariant">
                      Быстро решаем вопросы на каждом этапе поездки
                    </div>
                  </div>
                </div>
                <div
                  class="flex items-start gap-3 rounded-2xl border border-md3-outlineVariant bg-md3-surface p-4"
                >
                  <span
                    class="flex h-8 w-8 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
                    >✔</span
                  >
                  <div>
                    <div class="font-semibold text-md3-onSurface">Честные цены</div>
                    <div class="text-sm text-md3-onSurfaceVariant">
                      Лучшее соотношение цены и качества без лишних переплат
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="space-y-4">
              <div
                class="rounded-2xl border border-md3-outlineVariant bg-md3-surface p-5 transition-transform hover:-translate-y-0.5"
              >
                <div class="text-sm text-md3-onSurfaceVariant">Бронирование жилья</div>
                <div class="mt-1 text-lg font-semibold text-md3-onSurface">от 1000₽/сутки</div>
                <div class="mt-3 flex flex-wrap gap-2 text-sm">
                  <span
                    class="rounded-full bg-md3-primaryContainer px-3 py-1 font-medium text-md3-onPrimaryContainer"
                    >Квартиры</span
                  >
                  <span
                    class="rounded-full bg-md3-primaryContainer px-3 py-1 font-medium text-md3-onPrimaryContainer"
                    >Отели</span
                  >
                  <span
                    class="rounded-full bg-md3-primaryContainer px-3 py-1 font-medium text-md3-onPrimaryContainer"
                    >Гостевые дома</span
                  >
                </div>
              </div>
              <div
                class="rounded-2xl border border-md3-outlineVariant bg-md3-surface p-5 transition-transform hover:-translate-y-0.5"
              >
                <div class="text-sm text-md3-onSurfaceVariant">Комфортные трансферы</div>
                <div class="mt-1 text-lg font-semibold text-md3-onSurface">Из Адлера и Сочи</div>
                <p class="mt-2 text-sm text-md3-onSurfaceVariant">
                  Встреча в удобное время и доставка до жилья
                </p>
              </div>
              <div
                class="rounded-2xl border border-md3-outlineVariant bg-md3-surface p-5 transition-transform hover:-translate-y-0.5"
              >
                <div class="text-sm text-md3-onSurfaceVariant">Экскурсии и туры</div>
                <div class="mt-1 text-lg font-semibold text-md3-onSurface">
                  Авторские маршруты по Абхазии
                </div>
                <p class="mt-2 text-sm text-md3-onSurfaceVariant">
                  Персональные программы под интересы и темп
                </p>
              </div>
            </div>
          </div>

          <div
            class="mt-8 flex flex-col gap-3 rounded-2xl border border-md3-outlineVariant bg-md3-surface p-5 md:flex-row md:items-center md:justify-between"
          >
            <div class="text-lg font-semibold text-md3-onSurface">
              Наша гарантия — круглосуточная поддержка и лучший сервис
            </div>
            <div class="text-sm text-md3-onSurfaceVariant">
              Помогаем на каждом шаге — от выбора жилья до возвращения домой
            </div>
          </div>
        </div>
      </div>
    </section>



    <!-- Форма обратной связи -->
    <div class="wrapper">
      <CallBackForm class="mb-16" />
    </div>

    <div class="wrapper">
      <PassListingBanner />
      <MainPageServices />
      <IpDetailsCard />
    </div>
  </main>
</template>

<style scoped lang="scss">
  .header {
    background-image:
      linear-gradient(to bottom, rgba(12, 16, 31, 0.55), rgba(12, 16, 31, 0.25)),
      url('/main-page/banner.webp');
    display: flex;
    flex-direction: column;
    justify-content: center;
    height: 600px;
    padding-top: 0;
    padding-bottom: 0;
    background-position: center center;
    background-repeat: no-repeat;
    background-size: cover;
    position: relative;

    &__menu {
      position: absolute;
      top: 10px;
      width: 100%;
    }

    &__breadcrumbs {
      margin-bottom: 24px;
    }

    &__title {
      font-size: 32px;
      line-height: 1.5;
      font-weight: 700;
      color: var(--md3-onSurface);
    }

    &__title-accent {
      color: var(--md3-primary);
    }

    &__text {
      color: var(--md3-onSurfaceVariant);
      max-width: 560px;
      font-size: 18px;
      margin-top: 24px;
      margin-bottom: 28px;
    }

    &__wrapper {
      display: flex;
      flex-direction: column;
      justify-content: center;
      height: 100%;
    }

    &__content {
      max-width: 720px;
      border-radius: 28px;
      padding: 28px;
      background: color-mix(in srgb, var(--md3-surface) 85%, transparent);
      border: 1px solid color-mix(in srgb, var(--md3-outlineVariant) 70%, transparent);
      backdrop-filter: blur(10px);
      box-shadow:
        0 24px 60px rgba(0, 0, 0, 0.35),
        0 4px 16px rgba(0, 0, 0, 0.2);
    }

    &__badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--md3-outlineVariant) 60%, transparent);
      background: color-mix(in srgb, var(--md3-surface) 90%, transparent);
      color: var(--md3-onSurfaceVariant);
      font-size: 12px;
      font-weight: 600;
      padding: 6px 12px;
    }

    &__actions {
      margin-top: 18px;
      display: grid;
      gap: 10px;
    }

    &__actions-label {
      color: var(--md3-onSurfaceVariant);
      font-weight: 600;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    &__chips {
      color: var(--md3-onSurface);
    }

    @media screen and (max-width: 950px) {
      height: fit-content;
      padding-top: 100px;
      padding-bottom: 64px;

      &__title {
        font-size: 27px;
      }

      &__text {
        font-size: 16px;
        margin-bottom: 28px;
      }

      &__content {
        padding: 22px;
        border-radius: 24px;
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
    box-shadow: 0 4px 12px 0 rgba(#002446, 0.06);

    background: #ffffff;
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
      color: #111016ff;
    }
  }

  .about-text {
    text-align: center;
    max-width: 800px;
    font-size: 18px;
    font-weight: 500;
    color: #111016ff;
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
    color: #111016ff;

    &__desc {
      font-size: 12px;
      color: #6a6d81;
    }
  }
</style>
