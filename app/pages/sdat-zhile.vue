<script setup lang="ts">
import useAuthModal from '~/common/auth/useAuthModal'
import { useAuthUser } from '~/common/auth/useAuthUser'
import MenuMain from '~/common/ui/menu/components/MenuMain.vue'

const authUser = useAuthUser()
const { openAuthModal } = useAuthModal()

const breadcrumbs = [
  {
    title: 'Главная',
    disabled: false,
    href: '/'
  },
  {
    title: 'Сдать жилье',
    disabled: true,
    href: '/sdat-zhile'
  }
]

const breadcrumbItems = breadcrumbs.map(item => ({
  label: item.title,
  to: item.disabled ? undefined : item.href,
  disabled: item.disabled
}))

const canonicalUrl = 'https://aura-tour-abkhazia.ru/sdat-zhile'
const pageTitle = 'Сдать жилье в Абхазии через Аура Тур'
const pageDescription
  = 'SEO-лендинг для владельцев жилья в Абхазии: как зарегистрироваться, загрузить объект через личный кабинет, отправить его на модерацию и разместить на Аура Тур.'

const steps = [
  {
    title: 'Зарегистрируйтесь',
    text: 'Сначала создайте аккаунт на сайте. После регистрации вы получите доступ к личному кабинету владельца.'
  },
  {
    title: 'Загрузите объект через личный кабинет',
    text: 'Перейдите в личный кабинет, заполните карточку объекта, добавьте описание, фотографии, адрес, цены и правила проживания.'
  },
  {
    title: 'Отправьте объект на модерацию',
    text: 'После заполнения карточки отправьте объект на проверку. Мы смотрим корректность данных и качество оформления.'
  },
  {
    title: 'Дождитесь размещения',
    text: 'После успешной модерации объект публикуется на сайте и становится доступен гостям для бронирования.'
  }
]

const prepare = [
  'Название и тип объекта',
  'Точный адрес и описание',
  'Фотографии хорошего качества',
  'Цены, условия проживания и правила размещения',
  'Контактные данные для связи'
]

const benefits = [
  'Размещение на площадке, ориентированной на отдых в Абхазии',
  'Понятный путь публикации: регистрация, загрузка, модерация, размещение',
  'Прозрачная проверка объекта перед публикацией',
  'Удобное управление карточкой объекта через личный кабинет'
]

const faqItems = [
  {
    question: 'Что нужно сделать перед добавлением объекта?',
    answer:
        'Перед добавлением объекта нужно зарегистрироваться на сайте. Без аккаунта доступ к личному кабинету и созданию карточки объекта недоступен.'
  },
  {
    question: 'Куда загружать объект после регистрации?',
    answer:
        'После регистрации перейдите в личный кабинет, откройте раздел с объектами и загрузите новый объект, заполнив всю необходимую информацию.'
  },
  {
    question: 'Когда объект появится на сайте?',
    answer:
        'Объект появляется на сайте после прохождения модерации. Сначала он отправляется на проверку, затем размещается после одобрения.'
  }
]

const faqAccordionItems = faqItems.map(item => ({
  label: item.question,
  content: item.answer
}))

useSeoMeta({
  title: `${pageTitle} | Аура Тур`,
  ogTitle: `${pageTitle} | Аура Тур`,
  description: pageDescription,
  ogDescription: pageDescription,
  ogUrl: canonicalUrl,
  ogType: 'website'
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl
    }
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
            'url': canonicalUrl,
            'name': pageTitle,
            'description': pageDescription,
            'breadcrumb': {
              '@id': `${canonicalUrl}#breadcrumbs`
            }
          },
          {
            '@type': 'BreadcrumbList',
            '@id': `${canonicalUrl}#breadcrumbs`,
            'itemListElement': [
              {
                '@type': 'ListItem',
                'position': 1,
                'name': 'Главная',
                'item': 'https://aura-tour-abkhazia.ru/'
              },
              {
                '@type': 'ListItem',
                'position': 2,
                'name': 'Сдать жилье',
                'item': canonicalUrl
              }
            ]
          },
          {
            '@type': 'Service',
            'name': 'Размещение жилья на Аура Тур',
            'description':
                'Услуга для владельцев жилья: регистрация, загрузка объекта через личный кабинет, модерация и размещение на сайте.',
            'provider': {
              '@type': 'Organization',
              'name': 'Аура Тур',
              'url': 'https://aura-tour-abkhazia.ru/'
            },
            'areaServed': 'Абхазия'
          },
          {
            '@type': 'HowTo',
            'name': 'Как разместить жилье на Аура Тур',
            'description':
                'Пошаговая инструкция для владельцев жилья: зарегистрироваться, загрузить объект, отправить на модерацию и дождаться размещения.',
            'step': steps.map((step, index) => ({
              '@type': 'HowToStep',
              'position': index + 1,
              'name': step.title,
              'text': step.text,
              'url': canonicalUrl
            }))
          },
          {
            '@type': 'FAQPage',
            'mainEntity': faqItems.map(item => ({
              '@type': 'Question',
              'name': item.question,
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': item.answer
              }
            }))
          }
        ]
      })
    }
  ]
})

async function handlePrimaryAction() {
  if (authUser.value) {
    await navigateTo('/lk/listings')
    return
  }

  openAuthModal()
}
</script>

<template>
  <header
    class="relative flex min-h-[560px] items-center bg-cover bg-center bg-no-repeat max-[960px]:min-h-dvh"
    style="background-image: linear-gradient(to bottom, rgba(12, 16, 31, 0.55), rgba(12, 16, 31, 0.28)), url('/main-page/pass-background.webp')"
  >
    <MenuMain variant="light" class="absolute top-2.5 w-full" />
    <div class="wrapper w-full pt-24 pb-12 max-[960px]:pt-[100px]">
      <div class="max-w-[760px] rounded-[28px] border border-neutral-300/70 bg-neutral-50/90 p-7 shadow-[0_24px_60px_rgba(0,0,0,0.3),0_4px_16px_rgba(0,0,0,0.15)] backdrop-blur-[10px] max-[960px]:p-[22px]">
        <UBreadcrumb :items="breadcrumbItems" class="mb-3" />
      
        <h1 class="mt-[18px] text-[42px] leading-[1.1] font-bold tracking-[-0.02em] text-secondary-900 max-[960px]:text-[34px] max-[640px]:text-[28px]">
          Сдайте жилье через Аура Тур
        </h1>
        <p class="mt-4 max-w-[38rem] text-[17px] leading-[1.7] text-secondary-500 max-[640px]:text-base">
          Начните с регистрации, затем загрузите объект через личный кабинет, отправьте его на
          модерацию и дождитесь размещения на сайте.
        </p>
        <div class="mt-6 flex flex-wrap gap-3 max-[640px]:flex-col">
          <UButton color="primary" size="lg" class="min-h-12 rounded-[14px] px-5 max-[640px]:w-full" @click="handlePrimaryAction">
            {{ authUser ? 'Перейти в личный кабинет' : 'Зарегистрироваться' }}
            <template #trailing>
              <UIcon name="i-lucide-arrow-right" class="size-6" />
            </template>
          </UButton>
          <UButton
            variant="outline"
            size="lg"
            class="min-h-12 rounded-[14px] px-5 max-[640px]:w-full"
            href="/lk/create-listing"
            :disabled="!authUser"
          >
            Загрузить объект
          </UButton>
        </div>
      </div>
    </div>
  </header>

  <main class="flex flex-col gap-16 py-16">
    <section class="wrapper">
      <div class="grid gap-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
        <div>
          <p class="mb-2 text-[13px] font-semibold tracking-[0.08em] text-primary-700 uppercase">
            Шаги
          </p>
          <h2 class="mb-8 text-[30px] leading-[1.2] font-semibold tracking-[-0.02em] text-secondary-900 max-[960px]:text-[26px] max-[640px]:text-[22px]">
            Как разместить объект
          </h2>
          <div>
            <article
              v-for="(step, index) in steps"
              :key="step.title"
              class="grid grid-cols-[2.75rem_1fr] gap-x-4 border-b border-neutral-200 py-6 first:pt-0 last:border-b-0 last:pb-0 max-[640px]:grid-cols-1 max-[640px]:gap-y-2"
            >
              <span class="text-[15px] leading-[1.35] font-semibold text-primary-700 tabular-nums">
                {{ String(index + 1).padStart(2, '0') }}
              </span>
              <div>
                <h3 class="text-lg leading-[1.35] font-semibold text-secondary-900">
                  {{ step.title }}
                </h3>
                <p class="mt-2 max-w-[38rem] text-[15px] leading-[1.65] text-secondary-500">
                  {{ step.text }}
                </p>
              </div>
            </article>
          </div>
        </div>

        <div class="lg:pt-9">
          <section class="border-b border-neutral-200 pb-10">
            <h2 class="mb-5 text-xl leading-snug font-semibold tracking-[-0.02em] text-secondary-900">
              Что подготовить
            </h2>
            <ul class="m-0 grid gap-3.5">
              <li v-for="item in prepare" :key="item" class="grid grid-cols-[0.5rem_1fr] gap-3 text-[15px] leading-[1.6] text-secondary-600">
                <span class="mt-[0.55rem] size-1.5 rounded-full bg-primary-600" />
                {{ item }}
              </li>
            </ul>
          </section>

          <section class="pt-10">
            <h2 class="mb-5 text-xl leading-snug font-semibold tracking-[-0.02em] text-secondary-900">
              Почему это удобно
            </h2>
            <ul class="m-0 grid gap-3.5">
              <li v-for="benefit in benefits" :key="benefit" class="grid grid-cols-[0.5rem_1fr] gap-3 text-[15px] leading-[1.6] text-secondary-600">
                <span class="mt-[0.55rem] size-1.5 rounded-full bg-primary-600" />
                {{ benefit }}
              </li>
            </ul>
          </section>
        </div>
      </div>
    </section>

    <section class="wrapper">
      <div class="flex items-center justify-between gap-8 max-[960px]:flex-col max-[960px]:items-start">
        <div>
          <p class="mb-2 text-[13px] font-semibold tracking-[0.08em] text-primary-700 uppercase">
            Дальше
          </p>
          <h2 class="text-[30px] leading-[1.2] font-semibold tracking-[-0.02em] text-secondary-900 max-[960px]:text-[26px] max-[640px]:text-[22px]">
            Коротко о процессе
          </h2>
          <p class="mt-3 max-w-[36rem] text-[17px] leading-[1.6] text-secondary-500">
            Зарегистрируйтесь, откройте личный кабинет, загрузите объект и отправьте его на модерацию.
          </p>
        </div>
        <div class="flex shrink-0 flex-wrap gap-3">
          <UButton color="primary" size="lg" @click="handlePrimaryAction">
            {{ authUser ? 'Открыть личный кабинет' : 'Создать аккаунт' }}
          </UButton>
          <UButton
            v-if="authUser"
            variant="outline"
            size="lg"
            href="/lk/create-listing"
          >
            Перейти к загрузке
            <template #trailing>
              <UIcon name="i-lucide-arrow-right" class="size-6" />
            </template>
          </UButton>
        </div>
      </div>
    </section>

    <section class="wrapper">
      <p class="mb-2 text-[13px] font-semibold tracking-[0.08em] text-primary-700 uppercase">
        Вопросы
      </p>
      <h2 class="mb-7 text-[30px] leading-[1.2] font-semibold tracking-[-0.02em] text-secondary-900 max-[960px]:text-[26px] max-[640px]:text-[22px]">
        Частые вопросы
      </h2>
      <UAccordion :items="faqAccordionItems" />
    </section>
  </main>
</template>
