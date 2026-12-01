<script setup lang="ts">
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const links: { title: string; href?: string; disabled?: boolean }[] = [
    {
      title: 'Главная',
      href: '/',
    },
    {
      title: 'Правовая информация',
      disabled: true,
    },
  ];

  const breadcrumbItems = links.map((item) => ({
    label: item.title,
    to: item.disabled ? undefined : item.href,
    disabled: item.disabled,
  }));

  useSeoMeta({
    title: 'Правовая информация | Аура Тур',
    description:
      'Правовая информация сайта Аура Тур: отсутствие онлайн-оплаты, отказ от публичной оферты, статус заявок и порядок подтверждения бронирования.',
  });
</script>

<template>
  <div class="wrapper">
    <UBreadcrumb :items="breadcrumbItems" class="mt-12 mb-6" />

    <article class="space-y-8">
      <section class="rounded-3xl border border-red-200 bg-red-50 p-6 md:p-8">
        <p class="text-sm font-semibold uppercase tracking-[0.18em] text-red-700">
          Важное уведомление
        </p>
        <h1 class="mt-3 text-3xl font-semibold text-red-950">
          Информация на сайте не является публичной офертой
        </h1>
        <p class="mt-4 max-w-4xl leading-7 text-red-900/80">
          Информация, размещенная на сайте `aura-tour-abkhazia.ru`, включая описания объектов,
          фотографии, наличие, цены, размеры предоплаты, перечень услуг, условия проживания,
          трансфера, скидки, акции, сроки и иные сведения, носит исключительно информационный
          характер и не является публичной офертой в смысле статей 435 и 437 Гражданского кодекса
          Российской Федерации.
        </p>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div class="rounded-3xl border border-neutral-300 bg-neutral-50 p-6">
          <h2 class="text-xl font-semibold text-secondary-900">1. Что означает заявка на сайте</h2>
          <div class="mt-4 space-y-3 leading-7 text-secondary-500">
            <p>
              Отправка заявки через сайт означает запрос пользователя на уточнение наличия, условий
              проживания и связи с менеджером.
            </p>
            <p>
              До отдельного подтверждения заявки менеджером и/или представителем объекта размещения
              бронирование не считается подтвержденным, а договор — заключенным.
            </p>
          </div>
        </div>

        <div class="rounded-3xl border border-neutral-300 bg-neutral-50 p-6">
          <h2 class="text-xl font-semibold text-secondary-900">
            2. Онлайн-оплата на сайте отсутствует
          </h2>
          <div class="mt-4 space-y-3 leading-7 text-secondary-500">
            <p>
              Сайт не принимает онлайн-оплату банковскими картами и не содержит механизма
              автоматического заключения договора посредством оплаты на сайте.
            </p>
            <p>
              Любые расчеты, если они согласованы сторонами, осуществляются вне функционала сайта и
              в порядке, дополнительно согласованном между пользователем, менеджером и/или
              представителем объекта размещения.
            </p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-neutral-300 bg-neutral-50 p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-secondary-900">3. Уточнение существенных условий</h2>
        <ul class="mt-4 list-disc space-y-2 pl-5 leading-7 text-secondary-500">
          <li>наличие свободных мест и возможность заселения подтверждаются индивидуально;</li>
          <li>
            итоговая цена может отличаться от указанной на сайте до момента подтверждения заявки;
          </li>
          <li>
            даты проживания, правила заезда, условия отмены и возврата согласовываются отдельно;
          </li>
          <li>
            ошибки отображения цены, наличия или характеристик объекта подлежат уточнению и
            исправлению до подтверждения заявки;
          </li>
          <li>
            окончательные обязательства сторон возникают только после дополнительного согласования
            условий.
          </li>
        </ul>
      </section>

      <section class="rounded-3xl border border-neutral-300 bg-neutral-50 p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-secondary-900">
          3.1. Бронирование туров и персональные данные
        </h2>
        <div class="mt-4 space-y-3 leading-7 text-secondary-500">
          <p>
            Для оформления тура через сайт требуется указание персональных данных туристов,
            включая сведения документа, удостоверяющего личность. Эти данные необходимы для создания
            бронирования в системе туроператора «Алеан» и запрашиваются только при оформлении тура,
            а не при обычной заявке на проживание.
          </p>
          <p>
            Направление формы бронирования тура означает согласие на обработку и передачу указанных
            данных туроператору в объёме, необходимом для создания и сопровождения бронирования.
            Подробный порядок описан в
            <NuxtLink class="text-primary-700 underline" to="/obrabotka-personalnyh-dannyh">
              Политике обработки персональных данных </NuxtLink
            >
            и
            <NuxtLink class="text-primary-700 underline" to="/polzovatelskoe-soglashenie">
              Пользовательском соглашении </NuxtLink
            >.
          </p>
          <p>
            Отправка данных через сайт сама по себе не означает автоматического подтверждения тура,
            выписки билетов или заключения договора туристского продукта до совершения необходимых
            действий менеджером и/или туроператором.
          </p>
        </div>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div class="rounded-3xl border border-neutral-300 bg-neutral-50 p-6">
          <h2 class="text-xl font-semibold text-secondary-900">
            4. Кто формирует карточки объектов
          </h2>
          <div class="mt-4 space-y-3 leading-7 text-secondary-500">
            <p>
              Сведения об объектах могут предоставляться арендодателями, собственниками жилья,
              отельерами или их представителями, а также менеджерами сайта в рамках сопровождения
              публикации.
            </p>
            <p>
              После загрузки объекта на сайт его карточка может модерироваться и сопровождаться
              менеджерами сервиса, однако исходные сведения о характеристиках, правилах и
              доступности объекта предоставляются размещающей стороной.
            </p>
          </div>
        </div>

        <div class="rounded-3xl border border-neutral-300 bg-neutral-50 p-6">
          <h2 class="text-xl font-semibold text-secondary-900">5. Ответственность за сведения</h2>
          <div class="mt-4 space-y-3 leading-7 text-secondary-500">
            <p>
              Лицо, предоставившее информацию об объекте, несет ответственность за достоверность
              описания, фотографий, правил проживания, условий размещения и других фактических
              характеристик объекта.
            </p>
            <p>
              Администратор сайта вправе исправлять технические ошибки, актуализировать оформление и
              снимать публикацию с размещения до устранения неточностей.
            </p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-neutral-300 bg-neutral-50 p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-secondary-900">
          6. Реквизиты и контакты владельца сайта
        </h2>
        <div class="mt-5 grid gap-4 md:grid-cols-2">
          <div class="rounded-2xl border border-neutral-300 bg-neutral-50 p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-secondary-500">
              Оператор сайта
            </div>
            <div class="mt-3 space-y-2 text-secondary-900">
              <div>ИП Капш Лаура Вахтанговна</div>
              <div>ОГРНИП: 326237500064884</div>
              <div>Основной ОКВЭД: 79.12</div>
              <div>Email: lana.2015lana@mail.ru</div>
              <div>Телефон: +7 (940) 997-67-02</div>
            </div>
          </div>

          <div class="rounded-2xl border border-neutral-300 bg-neutral-50 p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-secondary-500">
              Дополнительно
            </div>
            <div class="mt-3 space-y-2 text-secondary-900">
              <div>Дата регистрации: 11 февраля 2026 года</div>
              <div>Регистрирующий орган: МИФНС № 8 по Краснодарскому краю</div>
              <div>Адрес для связи: г. Гудаута, Очамчирская 90</div>
              <NuxtLink to="/contacts" class="text-primary-700 underline">
                Контакты и реквизиты
              </NuxtLink>
            </div>
          </div>
        </div>
      </section>
    </article>
  </div>
</template>
