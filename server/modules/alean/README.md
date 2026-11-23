# Туры Алеан

Что добавлено в модуль для каталога туров с перелётом. Задуманный флоу целиком, включая заявку, описан в [tour-catalog-flow.md](tour-catalog-flow.md). Здесь только то, что уже лежит в коде.

Жилищный каталог (`/api/listings/available`, `/api/filters/filters-first-load`) не менялся.

## Папки

| Путь | Зачем |
|---|---|
| [tours/](tours/) | Каталог: `GetTours`, свёртка в отели, кэш на 2 часа, фильтры и страница |
| [hotel/](hotel/) | Страница объекта: SOAP-пакет, номера и перелёты. Эндпоинтов нет |
| [reference/](reference/) | Разбор и запись справочника городов вылета |
| [probes/](probes/) | Разовые прогоны сверки туров и SOAP-номеров |
| [rest.ts](rest.ts) | Search-API: `getTours`, `getDepartCities` |
| [soap.ts](soap.ts) | `getTourPackageReservationTable` для страницы объекта |
| [../../prisma/seed.ts](../../prisma/seed.ts) | Города вылета и курорты в базу, без сети |

## Каталог

Два запроса. Ответ как у каталога объектов: список — `IListingCatalogResponse`, фильтры — `priceFrom`, `priceTo`, `housingTypes`, `amenities`, `foods`, `infrastructure`.

Типы тела — [shared/types/dto/alean-tour-catalog.dto.ts](../../../shared/types/dto/alean-tour-catalog.dto.ts).

### `POST /api/alean-tours/available?page=1`

```json
{
  "booking": {
    "citySlug": "gagra",
    "checkIn": "2027-01-10",
    "checkOut": "2027-01-17",
    "departCityCid": "moskva",
    "adults": 2,
    "childrenAges": [5]
  },
  "filters": {
    "priceFrom": null,
    "priceTo": null,
    "amenitiesId": [],
    "foodsId": [],
    "housingTypesId": [],
    "minRoomCount": null,
    "infrastructureId": [],
    "listingTypes": []
  },
  "sortBy": "popularity",
  "managerId": null
}
```

`childrenAges` обязателен и может быть пустым. Отдельного числа детей нет: в Алеан уходит длина массива и возрасты через запятую. Пустой `citySlug` — вся Абхазия: склеиваются города, у которых есть `CityAleanResort`, одним `GetTours` на все курорты запрос не делается.

`page` в query, по 10 объектов. `count` — длина списка до страницы.

### `POST /api/alean-tours/filters-first-load`

Те же даты, вылет и состав, город — `cityId` вместо `citySlug`. `null` тоже означает всю Абхазию.

Счётчики типа, удобств, питания и инфраструктуры считаются только по отелям, у которых в этом поиске есть тур. `priceFrom` / `priceTo` — минимум и максимум ночи этих отелей. Если цен нет, оба поля `null`.

### Как даты уходят в `GetTours`

`checkIn` и `checkOut` — календарные дни `yyyy-MM-dd`. Это заезд и длина проживания, не окно поиска. В Алеан `dateFrom` и `dateTo` равны дню заезда (`dd.MM.yyyy`), `nightsMin` и `nightsMax` равны числу ночей между датами. Так окно не шире трёх дней.

Дальше всегда: `countryCID=abhaziya`, `ticketsIncluded=1`, `currencyCode=RUB`, `getLine=1`, `count=999`. `resorts` — `CityAleanResort.resortId` города через запятую. `departCityCID` — `AleanDepartCity.cid`. Город должен летать в Абхазию (`TO` / `abhaziya`), иначе 400. Нет дат или ночей меньше 1 — тоже 400. Сбой Алеан — 502.

Отель попадает в список, только если `Listing.CID` равен `hotelCID`, объект проверен и его город — выбранный. Чужие курорты из ответа отбрасываются. Отель без нашей записи не показывается. Цена пакета в `Listing.minPrice` не пишется.

### Цена в карточке

- `minPrice` и `calculatedPrices.dailyPrice` — ночь из базы
- `calculatedPrices.totalPrice` — самый дешёвый пакет этого поиска
- `calculatedPrices.nightsCount` — ночи того предложения

`increase` / `decrease` сортируют по цене пакета. `popularity` — по `score`. Остальные ключи сортировки те же, что у жилищного каталога. Ползунок цены сравнивает ночь, не пакет. Число комнат отели Алеан не отсекает: у них нет ручной карточки.

### Кэш

Ключ собирает сервер: город, `departCityCid`, день заезда, ночи, взрослые, возрасты по возрастанию. Страницы, сортировки, фильтров и сессии в ключе нет. Запись живёт 2 часа в `useStorage('alean-tours')`. В ней свёртка по отелям и строки предложений: `searchToken`, `line`, `tline`, `trline`, `finder`, `departureTownShortName`, даты и ночи. Наружу каталог их не отдаёт, они нужны страницам объекта и заявки.

Одинаковый поиск у списка и у фильтров читает одну запись. Страна своей записи не имеет: она читает городские.

## Города вылета

### `GET /api/alean-tours/depart-cities`

```json
{ "cities": [{ "id": 1, "cid": "moskva", "name": "Москва" }] }
```

Только города с направлением `TO` / `abhaziya`. В каталог в `departCityCid` передаётся `cid`.

Справочник в базу кладёт сид, не этот запрос:

```bash
npx prisma db seed
```

Сеть не вызывается. 119 городов берутся из [prisma/alean/depart-cities.mock.ts](../../../prisma/alean/depart-cities.mock.ts), 19 курортов на семь городов — из [prisma/alean/city-resorts.ts](../../../prisma/alean/city-resorts.ts). Для Гагры это `102`, `1134`, `1704`, для Цандрипша отдельно `1707`. Город каталога с таким slug должен уже быть в `City`, иначе сид останавливается.

Повторная загрузка живого `GetDepartCities` — `syncDepartCities` в [reference/sync-depart-cities.ts](reference/sync-depart-cities.ts). Каталог её не вызывает.

## Объект и перелёт

Эндпоинтов нет. Вызов и сборка карточки уже в модуле.

`AleanService.getTourPackageReservationTable` запрашивает SOAP-пакет одного отеля: номера, рейсы, трансфер. Транспорт зафиксирован как `samolet`, взрослый передаётся возрастом `-1`. Ответ — сырой XML.

- [hotel/rooms.ts](hotel/rooms.ts) — `parseTourPackageRooms`, категории номеров из XML
- [hotel/package.ts](hotel/package.ts) — форма разобранной таблицы
- [hotel/card.ts](hotel/card.ts) — `toTourCard`: на номере пакеты, перелёты группой «туда и обратно», итог номера — проживание плюс самый дешёвый рейс
- [hotel/match.ts](hotel/match.ts) — `matchTour`: отель по `hotelCID`, номер по названию, питание по коду. Точный номер даёт CID из SOAP, не текст `GetTours`

Прогоны, которые писали отчёты в `reports/`, лежат в [probes/tours.ts](probes/tours.ts) и [probes/soap-rooms.ts](probes/soap-rooms.ts).

## Чего ещё нет

Заявка в кабинет Алеан (`MakeTourPackageReservation`), страница выбора рейса и запись короткого id выбора в кэш. Пока человек не нажал «оформить», эти вызовы не нужны: строки `line` и `searchToken` уже сохраняются в кэше каталога.
