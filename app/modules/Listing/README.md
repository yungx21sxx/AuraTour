# Заявка в личном кабинете Алеан

Инструкция для реализации. Один вызов создаёт и запись в кабинете агента, и бронь: проживание и авиаперелёт становятся заказами внутри одного номера заявки. Метод не вызывать при открытии страницы и не вызывать повторно для того же выбора.

## Когда вызывать

Гость уже выбрал отель, номер, даты и рейс. Строки `Line` и `SearchToken` этого выбора лежат в кэше и им меньше 2 часов. Анкета заполнена. Кнопка отправки нажимается один раз.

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

`TouristID` в Алеан заранее не существует. Его придумывают в этом документе: `t0`, `t1`. Он уникален внутри XML, начинается с буквы и без пробелов. Одно и то же значение стоит на месте и на туристе. В примере взрослого места `TouristType` равен `1`.

### Перелёт

```xml
<Transportation Line="..."/>
```

`Line` обязателен. Это строка выбранного рейса, не строка проживания.

### Трансфер

Элемент не передаётся, пока гость его не включил. Если включил:

```xml
<Transfer Line="..." ForConnect="79001234567" NameBoard="Иванов"/>
```

`Line` обязателен внутри элемента. `ForConnect` — телефон для встречи. `NameBoard` — текст таблички. В проверенном пакете трансфер один: легковой автомобиль до 4 человек, цена зависит от дат, `OrderRequired` был `false`.

### Туристы

Имени и телефона недостаточно. В `Profile` нельзя класть свой блок `TouristData`. Схема это пропускает: внутри `Profile` стоит `xs:any` с `processContents="skip"`, то есть любой XML считается допустимым. Кабинет профилем считает только `TouristProfile`. Без него `MakeTourPackageReservation` возвращает `rirFailed`, номер заявки `0` и проверку `TOURIST_PROFILE_INVALID` / `PROFILE_MISSING`. Счёт и отмена с номером `0` затем дают `tws_ReservationService_InvalidParams` — это уже следствие, не причина.

На каждого человека профиль собирается так:

```xml
<Tourist TouristID="t0" PassportData="4510123456" BirthDate="1990-01-02" IsCustomer="false">
  <FullName>
    <MLText Lang="RU" Text="Иванов Иван Иванович"/>
  </FullName>
  <Profile>
    <TouristProfile>
      <Person FirstName="Иван" MiddleName="Иванович" LastName="Иванов" FirstNameLat="Ivan" MiddleNameLat="Ivanovich" LastNameLat="Ivanov" Birthday="1990-01-02" Gender="MALE"/>
      <DocumentList>
        <Document Type="PASSPORT" Number="4510123456" Issued="2015-05-01" IssueCountry="RU"/>
      </DocumentList>
      <ContactList>
        <Contact Type="PHONE" Address="79001234567"/>
      </ContactList>
    </TouristProfile>
  </Profile>
</Tourist>
```

| Поле | Куда |
|---|---|
| `TouristID` | атрибут `Tourist` и тот же id в `Place` |
| `PassportData`, `BirthDate` | атрибуты `Tourist` |
| ФИО одной строкой | `FullName` / `MLText`, `Lang="RU"` |
| имя, фамилия, отчество | `Person`: `FirstName`, `LastName`, `MiddleName` |
| латиница | `FirstNameLat`, `LastNameLat`, `MiddleNameLat` |
| дата рождения и пол | `Person`: `Birthday` (`YYYY-MM-DD`), `Gender` (`MALE` или `FEMALE`) |
| документ | `DocumentList` / `Document`: `PASSPORT` или `FOREIGN_PASSPORT`, номер, `Issued` или `Expired`, `IssueCountry="RU"` |
| телефон | `ContactList` / `Contact`, `Type="PHONE"` |

`Wishes` можно не передавать. Это необязательный текст к номеру, рейсу или трансферу.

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
