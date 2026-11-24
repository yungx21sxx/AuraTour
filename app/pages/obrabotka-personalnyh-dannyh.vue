<script setup lang="ts">
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const links = [
    {
      title: 'Главная',
      href: '/',
    },
    {
      title: 'Политика обработки персональных данных',
      disabled: true,
    },
  ];

  useSeoMeta({
    title: 'Политика обработки персональных данных | Аура Тур',
    description:
      'Политика обработки персональных данных сайта Аура Тур: категории данных, цели обработки, основания, порядок передачи и права пользователей.',
  });
</script>

<template>
  <div class="wrapper">
    <v-breadcrumbs :items="links" class="mt-12 mb-6" />

    <article class="space-y-6">
      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p class="text-sm font-semibold uppercase tracking-[0.18em] text-md3-primary">
              Юридическая информация
            </p>
            <h1 class="mt-3 text-3xl font-semibold text-md3-onSurface">
              Политика обработки персональных данных
            </h1>
            <p class="mt-4 max-w-3xl leading-7 text-md3-onSurfaceVariant">
              Настоящая Политика определяет порядок обработки персональных данных на сайте
              `aura-tour-abkhazia.ru` и применяется ко всем данным, которые Оператор получает от
              посетителей сайта, зарегистрированных пользователей, арендодателей, отельеров, гостей,
              направляющих заявки на бронирование, и иных лиц, взаимодействующих с сервисом.
            </p>
          </div>

          <div
            class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-4 text-sm text-md3-onSurface"
          >
            <div class="font-semibold">Оператор</div>
            <div class="mt-2">ИП Капш Лаура Вахтанговна</div>
            <div>ОГРНИП: 326237500064884</div>
            <div>Email: lana.2015lana@mail.ru</div>
          </div>
        </div>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
          <h2 class="text-xl font-semibold text-md3-onSurface">1. Общие положения</h2>
          <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
            <p>
              Политика разработана в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О
              персональных данных», иными нормативными правовыми актами Российской Федерации.
            </p>
            <p>
              Оператор организует обработку персональных данных на принципах законности,
              добросовестности, соразмерности, ограничения целей обработки и недопущения обработки
              избыточных данных.
            </p>
            <p>
              Актуальная редакция Политики постоянно доступна на Сайте. Использование Сайта,
              регистрация, направление заявок, отправка форм и нажатие кнопки согласия на cookie
              означает ознакомление пользователя с настоящей Политикой.
            </p>
          </div>
        </div>

        <div class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
          <h2 class="text-xl font-semibold text-md3-onSurface">2. Кто пользуется сервисом</h2>
          <ul class="mt-4 list-disc space-y-2 pl-5 leading-7 text-md3-onSurfaceVariant">
            <li>посетители сайта и пользователи личного кабинета;</li>
            <li>гости, направляющие заявки на бронирование и обратный звонок;</li>
            <li>арендодатели, собственники жилья, отельеры и их представители;</li>
            <li>
              менеджеры и иные лица, взаимодействующие с сервисом по вопросам размещения объектов;
            </li>
            <li>лица, обратившиеся по телефону, email, в мессенджерах и через формы сайта.</li>
          </ul>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">3. Какие данные обрабатываются</h2>
        <div class="mt-5 grid gap-4 md:grid-cols-2">
          <div class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
              Данные пользователей и гостей
            </div>
            <ul class="mt-3 list-disc space-y-2 pl-5 leading-7 text-md3-onSurface">
              <li>имя, фамилия, отчество;</li>
              <li>номер телефона, адрес электронной почты;</li>
              <li>данные аккаунта и история взаимодействия с сервисом;</li>
              <li>данные заявки: даты поездки, состав гостей, комментарии, выбранный объект;</li>
              <li>переписка и иные сведения, сообщенные добровольно.</li>
            </ul>
          </div>

          <div class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
              Данные туристов при бронировании тура
            </div>
            <ul class="mt-3 list-disc space-y-2 pl-5 leading-7 text-md3-onSurface">
              <li>ФИО, дата рождения, пол, контактный телефон туриста;</li>
              <li>
                сведения документа, удостоверяющего личность: тип документа (паспорт РФ,
                заграничный паспорт, свидетельство о рождении), серия и номер, дата выдачи,
                страна выдачи;
              </li>
              <li>
                иные сведения, необходимые для оформления туристского продукта и передачи заявки в
                систему туроператора «Алеан».
              </li>
            </ul>
            <p class="mt-3 leading-7 text-md3-onSurfaceVariant">
              Указанные документные данные запрашиваются
              <span class="font-medium text-md3-onSurface">только</span> при оформлении заявки на
              тур (пакетный тур с размещением и/или перелётом) и не используются для обычных заявок
              на проживание без тура.
            </p>
          </div>

          <div class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
              Данные арендодателей и отельеров
            </div>
            <ul class="mt-3 list-disc space-y-2 pl-5 leading-7 text-md3-onSurface">
              <li>ФИО, телефон, email, данные учетной записи;</li>
              <li>сведения об объекте размещения, фотографиях, адресе, правилах проживания;</li>
              <li>данные для связи и исполнения договоренностей по размещению объекта на сайте;</li>
              <li>иная информация, добровольно загруженная в карточки объектов и кабинет.</li>
            </ul>
          </div>
        </div>

        <div
          class="mt-4 rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5"
        >
          <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
            Технические данные
          </div>
          <p class="mt-3 leading-7 text-md3-onSurface">
            IP-адрес, cookie-файлы, сведения о браузере и устройстве, дата и время посещения,
            страницы и действия на Сайте, обезличенные аналитические данные и иная техническая
            информация, необходимая для работы сайта, защиты от злоупотреблений и улучшения сервиса.
          </p>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">
          4. Цели и правовые основания обработки
        </h2>
        <div class="mt-5 overflow-hidden rounded-3xl border border-md3-outlineVariant">
          <div
            class="grid border-b border-md3-outlineVariant bg-md3-surfaceContainerLow px-5 py-4 text-sm font-semibold text-md3-onSurface md:grid-cols-[1.1fr_1fr]"
          >
            <div>Цели обработки</div>
            <div>Основания</div>
          </div>
          <div
            class="grid gap-0 divide-y divide-md3-outlineVariant text-sm md:grid-cols-[1.1fr_1fr] md:divide-y-0 md:divide-x"
          >
            <div class="space-y-3 p-5 leading-7 text-md3-onSurfaceVariant">
              <p>регистрация пользователей, авторизация и работа личного кабинета;</p>
              <p>прием и обработка заявок на бронирование, обратную связь и публикацию объектов;</p>
              <p>
                оформление заявки на тур и передача данных туристов туроператору «Алеан» для
                создания бронирования в его системе;
              </p>
              <p>связь с пользователями, арендодателями, отельерами и их представителями;</p>
              <p>
                модерация карточек объектов, сопровождение заявок и передача информации менеджерам;
              </p>
              <p>повышение качества сайта, аналитика, безопасность и техническая поддержка.</p>
            </div>
            <div class="space-y-3 p-5 leading-7 text-md3-onSurfaceVariant">
              <p>согласие субъекта персональных данных;</p>
              <p>исполнение пользовательского соглашения и действий по заявке пользователя;</p>
              <p>заключение и исполнение гражданско-правовых договоров;</p>
              <p>
                действия, предшествующие заключению договора по инициативе субъекта персональных
                данных (оформление тура);
              </p>
              <p>законные интересы Оператора, если это не нарушает права субъектов;</p>
              <p>исполнение обязанностей, предусмотренных законодательством РФ.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
          <h2 class="text-xl font-semibold text-md3-onSurface">5. Передача данных третьим лицам</h2>
          <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
            <p>
              Оператор вправе передавать данные менеджерам сервиса, арендодателям, отельерам,
              представителям объектов размещения и техническим подрядчикам в объеме, необходимом для
              обработки заявки, публикации объекта, связи с пользователем и сопровождения сервиса.
            </p>
            <p>
              При оформлении тура персональные данные туристов, включая сведения документа,
              удостоверяющего личность, передаются туроператору «Алеан» (и при необходимости иным
              уполномоченным лицам туроператора) исключительно для создания, подтверждения и
              сопровождения бронирования туристского продукта. Без передачи указанных данных
              оформление тура в системе туроператора невозможно.
            </p>
            <p>
              Передача осуществляется только в объеме, необходимом для достижения соответствующей
              цели. Оператор не продает персональные данные и не раскрывает их неопределенному кругу
              лиц без надлежащих оснований.
            </p>
          </div>
        </div>

        <div class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
          <h2 class="text-xl font-semibold text-md3-onSurface">
            6. Cookie и техническая аналитика
          </h2>
          <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
            <p>
              На Сайте используются cookie и иные аналогичные технологии для обеспечения
              работоспособности, сохранения пользовательских настроек, статистики посещаемости и
              улучшения интерфейса.
            </p>
            <p>
              Пользователь самостоятельно управляет cookie в настройках браузера. Отключение части
              cookie может привести к некорректной работе отдельных функций сайта.
            </p>
            <p>
              На Сайте может использоваться cookie-баннер для фиксации ознакомления и согласия на
              использование cookie-файлов.
            </p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">
          7. Сроки обработки и защита данных
        </h2>
        <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
          <p>
            Персональные данные хранятся не дольше, чем этого требуют цели обработки, договорные
            отношения или обязательные требования законодательства РФ.
          </p>
          <p>
            Оператор принимает необходимые правовые, организационные и технические меры для защиты
            персональных данных от неправомерного доступа, утраты, изменения, блокирования,
            копирования, распространения и иных неправомерных действий.
          </p>
          <p>
            Оператор вправе привлекать уполномоченных лиц и подрядчиков по договорам поручения
            обработки персональных данных при условии соблюдения ими требований законодательства РФ.
          </p>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">
          8. Права субъекта персональных данных
        </h2>
        <ul class="mt-4 list-disc space-y-2 pl-5 leading-7 text-md3-onSurfaceVariant">
          <li>получать сведения об обработке своих персональных данных;</li>
          <li>
            требовать уточнения, блокирования или удаления неточных либо незаконно обрабатываемых
            данных;
          </li>
          <li>
            отозвать согласие на обработку персональных данных в части, основанной на согласии;
          </li>
          <li>отказаться от рекламных и информационных сообщений;</li>
          <li>обратиться с жалобой в Роскомнадзор или в суд при нарушении своих прав.</li>
        </ul>

        <div
          class="mt-6 rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5"
        >
          <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
            Контакты по вопросам персональных данных
          </div>
          <p class="mt-3 leading-7 text-md3-onSurface">
            Запросы, связанные с обработкой персональных данных, отзывом согласия, уточнением или
            удалением данных, можно направить по адресу:
            <a class="text-md3-primary underline" href="mailto:lana.2015lana@mail.ru">
              lana.2015lana@mail.ru
            </a>
          </p>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
        <h2 class="text-xl font-semibold text-md3-onSurface">9. Заключительные положения</h2>
        <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
          <p>
            Оператор вправе изменять настоящую Политику без предварительного согласия пользователей.
            Новая редакция вступает в силу с момента размещения на Сайте, если иное не предусмотрено
            новой редакцией.
          </p>
          <p>
            Во всем, что не урегулировано настоящей Политикой, Оператор и пользователи
            руководствуются действующим законодательством Российской Федерации.
          </p>
        </div>
      </section>
    </article>
  </div>
</template>
