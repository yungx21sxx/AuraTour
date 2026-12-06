<script setup lang="ts">
import useSearch from '~/common/stores/useSearchInitData'
import CallBackForm from '~/common/ui/base/CallBackForm.vue'
import MenuMain from '~/common/ui/menu/components/MenuMain.vue'
import IpDetailsCard from '~/modules/AboutPage/IpDetailsCard.vue'
import MainPageServices from '~/modules/MainPage/MainPageServices.vue'
import PassListingBanner from '~/modules/MainPage/PassListingBanner.vue'

const breadcrumbs = [
  {
    title: 'Главная',
    disabled: false,
    href: '/'
  },
  {
    title: 'О нас',
    disabled: true,
    href: '/'
  }
]

const breadcrumbItems = breadcrumbs.map(item => ({
  label: item.title,
  to: item.disabled ? undefined : item.href,
  disabled: item.disabled
}))

const { listingTypes } = useSearch()

useSeoMeta({
  title: 'Аура Тур — ваш гид по незабываемому отдыху в Абхазии',
  description:
      'Более 800 вариантов жилья, персональный подход и полный спектр услуг для вашего идеального отпуска.'
})
</script>

<template>
  <header class="relative flex h-[100svh] flex-col justify-center lg:h-[700px]">
    <!-- Background -->
    <div
      class="absolute inset-0 z-0 bg-[url('/main-page/banner.webp')] bg-cover bg-center bg-no-repeat"
    >
      <div class="absolute inset-0 bg-[#0C101F]/50" />
    </div>

    <MenuMain variant="light" class="absolute left-0 right-0 top-2 z-20" />

    <div class="wrapper relative z-10 mt-12 md:mt-0">
      <div class="max-w-3xl">
        <UBreadcrumb
          :items="breadcrumbItems"
          class="mb-4 px-0 [&_a]:!text-white/80 [&_li]:!text-white/60 hover:[&_a]:!text-white"
        />
        <h1
          class="text-4xl font-extrabold leading-tight text-white max-w-[500px] sm:text-5xl lg:text-[46px]"
        >
          Ваш идеальный отдых в Абхазии
          <span class="bg-gradient-to-b bg-clip-text text-transparent from-[#a5f3e2] via-[#c0ddff] to-[#dfc6ff]">без лишних забот</span>
        </h1>
        <p class="mt-6 max-w-2xl text-lg text-white/90 sm:text-xl">
          Мы берем на себя всю организацию: от подбора уютного жилья до комфортного трансфера и
          авторских экскурсий. Просто наслаждайтесь морем и горами.
        </p>

        <div class="mt-10">
          <div class="mb-4 text-sm font-medium uppercase tracking-wider text-white">
            Найти жилье
          </div>
          <div class="flex flex-wrap gap-2 text-white">
            <UBadge
              v-for="type of listingTypes"
              :key="type.id"
              as="a"
              variant="outline"
              color="neutral"
              size="sm"
              class="!border-white/30 !bg-transparent !px-3 !py-1.5 !text-sm rounded-2xl !text-white hover:!bg-white/10"
              :href="`/search/type/${type.slug}`"
            >
              {{ type.name }}
            </UBadge>
          </div>
        </div>
      </div>
    </div>
  </header>

  <main class="mt-6 lg:mt-12">
    <section class="mb-20">
      <div class="wrapper">
        <div class="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <!-- Left side -->
          <div>
            <div
              class="inline-flex items-center gap-2 rounded-full bg-primary-100/50 py-2 text-sm font-medium text-primary-700"
            >
              <span class="relative flex h-2 w-2">
                <span
                  class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-700 opacity-75"
                />
                <span class="relative inline-flex h-2 w-2 rounded-full bg-primary-700" />
              </span>
              Создаем впечатления с 2015 года
            </div>
            <h2
              class="text-3xl font-bold leading-tight tracking-tight text-secondary-900 sm:text-4xl"
            >
              Мы знаем об Абхазии всё, <br>
              чтобы ваша поездка <span class="text-primary-700">прошла безупречно</span>
            </h2>
            <p class="mt-6 text-lg leading-relaxed text-secondary-500">
              «Аура Тур» — это команда местных экспертов, влюбленных в свой край. Мы лично проверяем
              объекты размещения, выстраиваем логистику и всегда остаемся на связи.
            </p>

            <div class="mt-10 grid gap-6 sm:grid-cols-2">
              <div class="flex gap-4">
                <div
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-xl text-primary-700"
                >
                  🎯
                </div>
                <div>
                  <div class="font-semibold text-secondary-900">
                    Точный подбор
                  </div>
                  <div class="mt-1 text-sm text-secondary-500">
                    Варианты, на 100% соответствующие бюджету и ожиданиям.
                  </div>
                </div>
              </div>
              <div class="flex gap-4">
                <div
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-xl text-primary-700"
                >
                  🤝
                </div>
                <div>
                  <div class="font-semibold text-secondary-900">
                    Поддержка 24/7
                  </div>
                  <div class="mt-1 text-sm text-secondary-500">
                    Быстро решаем любые вопросы на каждом этапе отдыха.
                  </div>
                </div>
              </div>
              <div class="flex gap-4">
                <div
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-xl text-primary-700"
                >
                  💎
                </div>
                <div>
                  <div class="font-semibold text-secondary-900">
                    Честные цены
                  </div>
                  <div class="mt-1 text-sm text-secondary-500">
                    Лучшее соотношение цены и качества без переплат.
                  </div>
                </div>
              </div>
              <div class="flex gap-4">
                <div
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-xl text-primary-700"
                >
                  🚗
                </div>
                <div>
                  <div class="font-semibold text-secondary-900">
                    Всё под ключ
                  </div>
                  <div class="mt-1 text-sm text-secondary-500">
                    Трансферы от границы и авторские маршруты.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right side -->
          <div class="grid gap-4 sm:gap-6">
            <div class="rounded-[32px] bg-neutral-200/30 p-8">
              <div class="text-sm font-semibold uppercase tracking-wider text-secondary-500">
                Бронирование жилья
              </div>
              <div class="mt-2 text-3xl font-bold text-secondary-900">
                от 1000 ₽ <span class="text-lg font-medium text-secondary-500">/ сутки</span>
              </div>
              <div class="mt-6 flex flex-wrap gap-2">
                <span
                  class="rounded-xl bg-neutral-50 px-4 py-2 text-sm font-medium text-secondary-900 shadow-sm"
                >Квартиры</span>
                <span
                  class="rounded-xl bg-neutral-50 px-4 py-2 text-sm font-medium text-secondary-900 shadow-sm"
                >Отели</span>
                <span
                  class="rounded-xl bg-neutral-50 px-4 py-2 text-sm font-medium text-secondary-900 shadow-sm"
                >Гостевые дома</span>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2 sm:gap-6">
              <div class="rounded-[32px] bg-primary-100/30 p-6">
                <div class="mb-4 text-3xl">
                  🚐
                </div>
                <div class="text-lg font-semibold text-secondary-900">
                  Трансферы
                </div>
                <p class="mt-2 text-sm leading-relaxed text-secondary-500">
                  Встретим в Адлере или Сочи и с комфортом довезем до дверей.
                </p>
              </div>
              <div class="rounded-[32px] bg-neutral-200/30 p-6">
                <div class="mb-4 text-3xl">
                  🏔️
                </div>
                <div class="text-lg font-semibold text-secondary-900">
                  Экскурсии
                </div>
                <p class="mt-2 text-sm leading-relaxed text-secondary-500">
                  Покажем нетуристические локации Абхазии в вашем темпе.
                </p>
              </div>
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
