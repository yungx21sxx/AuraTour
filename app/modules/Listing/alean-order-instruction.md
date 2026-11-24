# Заявка в личном кабинете Алеан

Сейчас публичная кнопка **не** зовёт SOAP: анкета уходит в `POST /api/alean-tours/booking/create`, пишется в нормализованные таблицы (`AleanTourBooking` + туристы, рейс/ноги, трансфер, услуги, возрасты детей) и шлётся в Telegram. В записи уже лежат `SearchToken`, `Abode.Line`, `Transportation.Line`, `Transfer.Line` (если выбран) и полные данные туристов — всё, что нужно для `ReservationDataXML`. Создание в ЛК Alean — отдельный шаг позже.

Ниже — как вызывать SOAP, когда к этому дойдём. Один вызов создаёт запись в кабинете агента и бронь. Метод не вызывать при открытии страницы и не вызывать повторно для того же выбора.

## Когда вызывать

Гость уже выбрал отель, номер, даты и рейс; заявка лежит у нас в БД. Строки `Line` и `SearchToken` этого выбора ещё валидны (меньше 2 часов). Анкета заполнена.

Если кэша уже нет, заявку из этих строк создать нельзя. Гостя возвращают к выбору тура.

## Вызов

SOAP `MakeTourPackageReservation` на `https://ksb3.alean.ru/webservice/ewebsvc.dll/soap/ItwsReservation2Service`.

Нужна сессия агента: `Login` на `IewsServer`, дальше `SessionID` во все методы. Search-API и его Basic Auth для этого вызова не подходят.

| Поле | Тип | Откуда |
|---|---|---|
| `SessionID` | string | сессия агента |
| `ReservationDataXML` | string, XML | собранный ниже документ |
| `MakeCustomerInvoice` | boolean | `false`, пока счёт сразу не нужен |

`false` создаёт заявку без счёта. Счёт потом выставляет `MakeCustomerInvoice` по уже выданному номеру.

## Откуда берутся строки

Их нельзя собрать вручную и нельзя подставить `offerId` или `tourCID`.

| Что кладём в XML | Откуда |
|---|---|
| `SearchToken` | корень того `GetTours`, из которого взято предложение. Если пакет собран из SOAP-таблицы отеля, токен лежит на этой таблице. Токен и строки должны быть из одного ответа |
| `Abode.Line` | `line` выбранного предложения `GetTours`, либо `Visit.Line` выбранного заезда в SOAP |
| `Transportation.Line` | `tline` того же предложения `GetTours`, либо `Line` выбранного `TransportationOffer` в SOAP. Это не `line` проживания |
| `Transfer.Line` | только если гость включил трансфер: `Line` его `TransferOffer`. Иначе элемент `Transfer` не передавать |

## ReservationDataXML

Корень:

```xml
<ReservationData xmlns="urn:schemas-som-ru:tws-reservation2Data" SearchToken="...">
  <ReservationList>
    <PackageReservation>
      ...
    </PackageReservation>
  </ReservationList>
  <TouristList>
    ...
  </TouristList>
</ReservationData>
```

Для тура с перелётом внутри ровно один `PackageReservation`.

### Проживание

```xml
<Abode Line="...">
  <Place PlaceKind="BASE" TouristType="1" TouristID="t0"/>
  <Place PlaceKind="BASE" TouristType="1" TouristID="t1"/>
</Abode>
```

`Line` обязателен. На каждого гостя один `Place`. `PlaceKind` обязателен: `BASE` — основное место, `EXT` — дополнительное, `NO_PLACE` — без места. `TouristID` указывает на туриста ниже.

`PlaceKind` и числовой `TouristType` берутся из `RoomTouristPlacing` выбранного `RoomPlacing` → `TouristTypeID` → `TouristType` в `TouristTypeList` (если атрибута нет — число из ID, `UT1`→`1`). В XML — число, не `TT1`/`UT1`. Слоты placing соблюдаем как есть: для «2взрослых» оба Place — `BASE` + взрослый тип, даже если второй гость ребёнок (live: `NO_PLACE` давал `TouristType_Invalid`). Для `NO_PLACE` атрибут `TouristType` не передавать (дока §3.2.1). Перед `MakeTourPackageReservation` обновлять `SearchToken`/`Line`.

`TouristID` в Алеан заранее не существует. Его придумывают в этом документе: `t0`, `t1`. Он уникален внутри XML, начинается с буквы и без пробелов. Одно и то же значение стоит на месте и на туристе.

### Перелёт

```xml
<Transportation Line="..."/>
```

`Line` обязателен. Это строка выбранного рейса, не строка проживания.

### Трансфер

Элемент не передаётся, пока гость его не включил. Если включил:

```xml
<Transfer Line="..." ForConnect="79001234567" NameBoard="Иванов" WishesID="w3"/>
...
<WishesList>
  <Wishes WishesID="w3">
    <TextWishes>
      <MLText Text="Детское кресло" Lang="RU"/>
    </TextWishes>
  </Wishes>
</WishesList>
```

`Line` обязателен внутри элемента. `ForConnect` — телефон для встречи. `NameBoard` — текст таблички. Это не комментарий. Опциональный `WishesID` (как `TouristID`: уникальный в XML, например `w3`) ссылается на `WishesList` с текстом комментария к трансферу. Без комментария `WishesID` и блок `Wishes` не передавать. В проверенном пакете трансфер один: легковой автомобиль до 4 человек, цена зависит от дат, `OrderRequired` был `false`.

### Туристы

На атрибутах `Tourist` схема знает только `TouristID`, `BirthDate`, `PassportData` и `Phone`. Имя, пол, латиница и документ лежат внутри `Profile`. Схема там стоит `xs:any` с `processContents="skip"`, поэтому любой XML проверку проходит. Кабинет читает не его, а элемент `TouristProfile`. Блок `TouristData` даёт `PROFILE_MISSING`, затем `rirFailed` и номер заявки `0`. Заявки в кабинете нет, вызывать счёт и отмену с таким номером нечего: они отвечают `tws_ReservationService_InvalidParams`.

Профиль, как в рабочем примере Алеан:

```xml
<Tourist TouristID="t0" BirthDate="2000-04-21" PassportData="4010123456" Phone="79001234567">
  <FullName>
    <MLText Lang="RU" Text="Иванов Иван Иванович"/>
  </FullName>
  <Profile>
    <TouristProfile>
      <Person
        FirstName="Иван"
        LastName="Иванов"
        MiddleName="Иванович"
        FirstNameLat="IVAN"
        LastNameLat="IVANOV"
        MiddleNameLat="IVANOVICH"
        Birthday="2000-04-21"
        Gender="MALE"/>
      <DocumentList>
        <Document Type="PASSPORT" Number="4010123456" Issued="2018-01-15" IssueCountry="RU"/>
      </DocumentList>
      <ContactList>
        <Contact Type="PHONE" Address="89001234567"/>
      </ContactList>
    </TouristProfile>
  </Profile>
</Tourist>
```

`TouristID` тот же, что у `Place`. `BirthDate` на самом туристе — дата `YYYY-MM-DD`. Внутри `Person` дата рождения называется `Birthday`, пол — `MALE` или `FEMALE`. У документа дата выдачи — атрибут `Issued`, страна выдачи — `IssueCountry`. Телефон в `Contact/@Address` — 11 цифр, начинается с `8`, например `89001234567`. Плюс, скобки и дефисы кабинет не принимает. Тип `PASSPORT` или `FOREIGN_PASSPORT` должен совпадать с `IssueCountry`: российский паспорт — `RU`. `Wishes` не передавать.

Ребёнок без паспорта: тот же `Tourist`, документ не оставлять пустым. В `Place` — детский `TouristType` из `TouristTypeList` пакета по возрасту (не `1`). В профиле:

```xml
<Document Type="BIRTH_CERTIFICATE" Number="IVАА123456" Issued="2019-03-15" IssueCountry="RU"/>
```

`Number` и `PassportData` — без дефисов и пробелов: римская серия латиницей (`I`/`V`/`X`) + 2 кириллицы + 6 цифр (`IVАА123456`). С дефисом Алеан отвечает `DOCUMENT_NUMBER_INVALID_FORMAT`. `BIRTH_CERTIFICATE` — тип PersonalDocumentType (RU03018). Телефон у ребёнка обычно родительский, формат тот же.

## Ответ

Успех возвращает:

| Поле | Смысл |
|---|---|
| `OrderBookNumber` | номер заявки в кабинете, его сохранить у себя |
| `return` | в примере `rirOrderedByRequest` |
| `OrderBookDetailXML` | заявка со `Status="RESERVED"` и `IsConfirmed="UNCHECKED"` |

Внутри заявки отдельные заказы, а не одна строка:

- `OrderKind="ABODE"` — проживание, ваучер `номер/1`;
- `OrderKind="TRANSP"` — авиаперелёт, ваучер `номер/2`;
- `OrderKind="TRANSFER"` — только если трансфер передавали.

Повторно вносить эти данные в кабинет не нужно. Менеджер открывает заявку по `OrderBookNumber`.

## Что не является созданием брони

- `GetTours` только ищет предложения.
- `GetTranspDesc` только описывает один рейс.
- `GetTourPackageReservationTable` возвращает все номера и рейсы отеля. Его `Line` можно положить в XML, но сам метод заявку не создаёт.
- `GetAbodeReservationLineTourPackage` уточняет один пакет по `line`. Заявку не создаёт.

Счёт после создания: `MakeCustomerInvoice` с `OrderBookNumber` и номерами заказов. Билеты: `IssueOrderTickets` с `OrderBookNumber` и номером авиазаказа. Туристов и рейс туда повторно не передают.

## Цена и срок оплаты

До создания заявки официального счёта нет. Гостю можно показать только цену поиска: `price` из `GetTours` или проживание плюс перелёт из SOAP. Это не сумма, которую Алеан зафиксировал в кабинете.

Сразу после `MakeTourPackageReservation` в `OrderBookDetailXML` есть `AutoAvoidDate`. Это срок, после которого неоплаченная бронь снимается. Рассчитанной цены пакета в этом ответе нет.

Сумму и дату оплаты даёт счёт. Его выставляет `MakeCustomerInvoice`, читает `GetCustomerInvoiceDetail` по `OrderBookNumber`.

| Поле | Тип | Смысл |
|---|---|---|
| `Total` | decimal, строкой | сумма, рассчитанная Алеан |
| `CurrencyISOCode` | string | в примере `RUB` |
| `PayDate` | date, `YYYY-MM-DD` | до этой даты счёт нужно оплатить |
| `InvoiceNumber` | string | номер счёта |
| `InvoiceDate` | date | дата счёта |
| `DocumentStatus` | string | например `PAID` |
| `Summary` с `SummaryKind="FULL_PAYMENT"` | decimal в `Sum` | та же сумма полной оплаты |
| `Penalty` | decimal | штраф по заказу, если он есть |

`PayDate` появляется только на счёте. Пока `MakeCustomerInvoice` не вызывали, даты оплаты в API нет.

## Отмена

Отмена идёт в тот же SOAP-сервис `ItwsReservation2Service`. Нужны сессия агента и `OrderBookNumber` уже созданной заявки.

Всю заявку снимает `AvoidOrderBook`: `SessionID` и `OrderBookNumber`. Ответ `aobrAvoided` значит, что заявка снята. Рядом приходит `AvoidSum`, штраф за отмену. В примере он был `0`.

Перед отменой `CheckAvoidOrderBook` с теми же двумя полями ничего не меняет. Он возвращает, можно ли снять заявку (`aobrCanAvoid`) и какой будет `AvoidSum`.

Один заказ внутри заявки снимает `AvoidOrder`: к номеру заявки добавляется `OrderNumber`. Проживание в созданной заявке было заказом `1`, авиаперелёт — заказом `2`. Проверка такого заказа — `CheckAvoidOrder`.
