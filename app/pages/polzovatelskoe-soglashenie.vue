<script setup lang="ts">
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const links = [
    {
      title: 'Главная',
      href: '/',
    },
    {
      title: 'Пользовательское соглашение',
      disabled: true,
    },
  ];

  useSeoMeta({
    title: 'Пользовательское соглашение | Аура Тур',
    description:
      'Правила использования сайта Аура Тур для гостей, арендодателей, отельеров и иных пользователей сервиса.',
  });
</script>

<template>
  <div class="wrapper">
    <v-breadcrumbs :items="links" class="mt-12 mb-6" />

    <article class="space-y-6">
      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <p class="text-sm font-semibold uppercase tracking-[0.18em] text-md3-primary">
          Юридический документ
        </p>
        <h1 class="mt-3 text-3xl font-semibold text-md3-onSurface">Пользовательское соглашение</h1>
        <p class="mt-4 max-w-3xl leading-7 text-md3-onSurfaceVariant">
          Настоящее Соглашение регулирует порядок использования сайта `aura-tour-abkhazia.ru`,
          личного кабинета, форм заявок, разделов размещения объектов и иных сервисов платформы
          «Аура Тур».
        </p>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
          <h2 class="text-xl font-semibold text-md3-onSurface">1. Статус сайта</h2>
          <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
            <p>
              Сайт является информационным сервисом, предназначенным для публикации объектов
              размещения, приема заявок, организации коммуникации между гостями, арендодателями,
              отельерами и менеджерами сервиса.
            </p>
            <p>
              Администратор сайта не обязан быть собственником каждого размещенного объекта и не
              гарантирует автоматическое заключение договора проживания только на основании
              просмотра карточки объекта, регистрации или отправки заявки.
            </p>
          </div>
        </div>

        <div class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
          <h2 class="text-xl font-semibold text-md3-onSurface">2. Принятие условий</h2>
          <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
            <p>
              Использование сайта, регистрация, размещение объекта, направление заявки на
              бронирование, обращение через формы или иные интерфейсы сайта означает согласие
              пользователя с настоящим Соглашением.
            </p>
            <p>
              Если пользователь не согласен с условиями Соглашения, он обязан прекратить
              использование сайта.
            </p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">3. Участники сервиса</h2>
        <div class="mt-5 grid gap-4 md:grid-cols-2">
          <div class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
              Пользователь / гость
            </div>
            <p class="mt-3 leading-7 text-md3-onSurface">
              Посетитель сайта, который просматривает предложения, направляет заявки, общается с
              менеджером или пользуется личным кабинетом.
            </p>
          </div>

          <div class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
              Арендодатель / отельер
            </div>
            <p class="mt-3 leading-7 text-md3-onSurface">
              Лицо, размещающее на сайте объект проживания, сведения о нем, фотографии, правила
              проживания, цены и иные условия.
            </p>
          </div>

          <div class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
              Менеджер сервиса
            </div>
            <p class="mt-3 leading-7 text-md3-onSurface">
              Представитель сайта, который сопровождает заявки, уточняет условия проживания,
              помогает в коммуникации и управляет публикациями на платформе.
            </p>
          </div>

          <div class="rounded-2xl border border-md3-outlineVariant bg-md3-surfaceContainerLow p-5">
            <div class="text-sm font-semibold uppercase tracking-wide text-md3-onSurfaceVariant">
              Администратор сайта
            </div>
            <p class="mt-3 leading-7 text-md3-onSurface">
              Лицо, управляющее работой платформы, модерацией контента, доступами, правилами
              использования и юридическими документами сайта.
            </p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">4. Размещение объектов на сайте</h2>
        <ul class="mt-4 list-disc space-y-2 pl-5 leading-7 text-md3-onSurfaceVariant">
          <li>
            Арендодатель или отельер обязуется размещать достоверную, актуальную и законную
            информацию.
          </li>
          <li>
            Размещающее лицо подтверждает наличие прав на фотографии, тексты, описание и иные
            материалы.
          </li>
          <li>
            Администратор вправе модерировать, редактировать оформление карточки, скрывать или
            удалять объект.
          </li>
          <li>После размещения объект может сопровождаться и обновляться менеджерами сайта.</li>
          <li>
            Ответственность за исходную достоверность сведений об объекте несет лицо, предоставившее
            такие сведения.
          </li>
        </ul>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">
          5. Заявка на бронирование и порядок взаимодействия
        </h2>
        <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
          <p>
            Отправка заявки на сайте означает только намерение пользователя получить информацию,
            проверить наличие свободных мест и согласовать условия проживания.
          </p>
          <p>
            Заявка не означает автоматического подтверждения бронирования, заключения договора,
            фиксирования цены или возникновения обязательства предоставить объект на условиях,
            указанных на сайте, до момента дополнительного подтверждения менеджером и/или
            представителем объекта размещения.
          </p>
          <p>
            Итоговые условия проживания, включая стоимость, наличие, состав услуг, условия заезда,
            предоплаты, отмены и возврата, согласовываются отдельно по телефону, в мессенджерах,
            через менеджера сервиса либо иным способом, указанным на сайте.
          </p>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">
          5.1. Оформление тура и документные данные туристов
        </h2>
        <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
          <p>
            При оформлении заявки на тур (пакетный тур с размещением и/или перелётом) пользователь
            обязан указать достоверные персональные данные туристов, включая сведения документа,
            удостоверяющего личность (тип, серия и номер, дата и страна выдачи), дату рождения и
            иные сведения, запрашиваемые формой бронирования.
          </p>
          <p>
            Указанные данные собираются исключительно для передачи туроператору «Алеан» и создания
            бронирования в его системе. Для обычных заявок на проживание без тура документные данные
            не запрашиваются.
          </p>
          <p>
            Направляя данные третьих лиц (сопровождающих туристов, детей и иных участников поездки),
            пользователь подтверждает, что получил согласие таких лиц на обработку и передачу их
            персональных данных либо вправе действовать от их имени на ином законном основании, а
            также несёт ответственность за достоверность предоставленных сведений.
          </p>
          <p>
            Отправка формы бронирования тура означает согласие пользователя на обработку и передачу
            указанных данных в объёме и целях, описанных в
            <NuxtLink class="text-md3-primary underline" to="/obrabotka-personalnyh-dannyh">
              Политике обработки персональных данных </NuxtLink
            >.
          </p>
        </div>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div class="rounded-3xl border border-amber-300 bg-amber-50 p-6">
          <h2 class="text-xl font-semibold text-amber-900">6. Важное уточнение по оплате</h2>
          <p class="mt-4 leading-7 text-amber-900/80">
            На сайте отсутствует функционал онлайн-оплаты. Размещенная информация, включая цены, не
            образует автоматического платежного обязательства и не считается акцептом публичной
            оферты только по факту использования сайта или отправки заявки.
          </p>
        </div>

        <div class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
          <h2 class="text-xl font-semibold text-md3-onSurface">7. Что запрещено пользователю</h2>
          <ul class="mt-4 list-disc space-y-2 pl-5 leading-7 text-md3-onSurfaceVariant">
            <li>предоставлять ложные сведения о себе или об объекте размещения;</li>
            <li>размещать чужой контент без прав на его использование;</li>
            <li>
              обходить технические ограничения сайта и использовать автоматизированный сбор данных;
            </li>
            <li>
              распространять незаконные, оскорбительные, дискриминационные или вводящие в
              заблуждение материалы;
            </li>
            <li>использовать сайт в целях, противоречащих законодательству РФ.</li>
          </ul>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">8. Права администратора</h2>
        <ul class="mt-4 list-disc space-y-2 pl-5 leading-7 text-md3-onSurfaceVariant">
          <li>
            модерировать, скрывать, удалять и редактировать публикации и пользовательский контент;
          </li>
          <li>приостанавливать доступ к сервису при нарушении Соглашения;</li>
          <li>
            изменять интерфейс, функционал и содержание сайта без предварительного уведомления;
          </li>
          <li>
            передавать заявки менеджерам и представителям объектов для сопровождения бронирования;
          </li>
          <li>
            актуализировать тексты карточек, фотографии и иные материалы в рамках управления
            объектом.
          </li>
        </ul>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">9. Ограничение ответственности</h2>
        <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
          <p>
            Администратор не гарантирует отсутствие технических сбоев, ошибок в отображении
            информации, временной недоступности сайта либо задержек при передаче заявок.
          </p>
          <p>
            Администратор не несет ответственности за действия или бездействие арендодателей,
            отельеров, третьих лиц, а также за несоответствие фактических условий проживания
            ожиданиям пользователя, если иное не вытекает из обязательных норм закона.
          </p>
          <p>
            Ответственность за содержание карточки объекта, фото, правила проживания, фактическую
            доступность объекта и корректность первичных коммерческих условий несет лицо,
            разместившее или предоставившее соответствующие сведения.
          </p>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6 md:p-8">
        <h2 class="text-2xl font-semibold text-md3-onSurface">
          10. Персональные данные и сообщения
        </h2>
        <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
          <p>
            Обработка персональных данных осуществляется в соответствии с
            <NuxtLink class="text-md3-primary underline" to="/obrabotka-personalnyh-dannyh">
              Политикой обработки персональных данных </NuxtLink
            >.
          </p>
          <p>
            Направляя заявку, регистрируясь на сайте и оставляя контактные данные, пользователь
            подтверждает, что предоставил достоверные сведения и согласен на их использование в
            целях связи, сопровождения заявки, публикации объекта и исполнения настоящего
            Соглашения.
          </p>
          <p>
            При бронировании тура согласие дополнительно распространяется на обработку и передачу
            документных данных туристов туроператору «Алеан» для создания бронирования.
          </p>
        </div>
      </section>

      <section class="rounded-3xl border border-md3-outlineVariant bg-md3-surface p-6">
        <h2 class="text-xl font-semibold text-md3-onSurface">11. Заключительные положения</h2>
        <div class="mt-4 space-y-3 leading-7 text-md3-onSurfaceVariant">
          <p>
            Администратор вправе изменять настоящее Соглашение в одностороннем порядке. Новая
            редакция вступает в силу с момента ее размещения на сайте.
          </p>
          <p>
            К отношениям сторон применяется право Российской Федерации. Споры подлежат разрешению в
            порядке, предусмотренном действующим законодательством РФ.
          </p>
        </div>
      </section>
    </article>
  </div>
</template>
