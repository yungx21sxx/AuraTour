# API Эндпоинт: Статистика по городам и типам жилья

## Описание

Эндпоинт для получения статистики по городам и типам жилья в них. Возвращает количество броней (подтвержденных и неподтвержденных) и клики на WhatsApp.

## URL

`POST /api/statistics/cities`

## Параметры запроса

### Body (JSON)

```typescript
{
  startDate?: string;  // Дата начала периода (формат: YYYY-MM-DD)
  endDate?: string;    // Дата окончания периода (формат: YYYY-MM-DD)
}
```

### Примеры запросов

#### Запрос за весь период

```json
{}
```

#### Запрос за определенный период

```json
{
  "startDate": "2024-01-01",
  "endDate": "2024-12-31"
}
```

## Ответ

### Структура ответа

```typescript
interface Metrics {
  submits: number; // Брони со статусом PENDING
  bookings: number; // Брони со статусом CONFIRMED и COMPLETED
  whatsup: number; // Клики на WhatsApp
}

interface City {
  cityName: string;
  metrics: Metrics; // Общие показатели для всего города
  listingTypes: {
    // Показатели для каждого типа жилья
    listingType: string;
    metrics: Metrics;
  }[];
}

interface Response {
  data: City[];
}
```

### Пример ответа

```json
{
  "data": [
    {
      "cityName": "Гагра",
      "metrics": {
        "submits": 15,
        "bookings": 42,
        "whatsup": 128
      },
      "listingTypes": [
        {
          "listingType": "Отель",
          "metrics": {
            "submits": 8,
            "bookings": 25,
            "whatsup": 75
          }
        },
        {
          "listingType": "Апартаменты",
          "metrics": {
            "submits": 7,
            "bookings": 17,
            "whatsup": 53
          }
        }
      ]
    },
    {
      "cityName": "Сухум",
      "metrics": {
        "submits": 12,
        "bookings": 38,
        "whatsup": 95
      },
      "listingTypes": [
        {
          "listingType": "Гостевой дом",
          "metrics": {
            "submits": 5,
            "bookings": 18,
            "whatsup": 42
          }
        },
        {
          "listingType": "Отель",
          "metrics": {
            "submits": 7,
            "bookings": 20,
            "whatsup": 53
          }
        }
      ]
    }
  ]
}
```

## Коды ошибок

- `400` - Ошибка валидации (неверный формат даты или дата начала больше даты окончания)
- `500` - Внутренняя ошибка сервера

### Пример ошибки валидации

```json
{
  "statusCode": 400,
  "statusMessage": "Validation error",
  "data": [
    {
      "code": "custom",
      "message": "Дата начала должна быть раньше даты окончания",
      "path": []
    }
  ]
}
```

## Логика работы

1. **Фильтрация по датам**: Если указаны `startDate` и `endDate`, фильтруются только брони, созданные в этом периоде
2. **Подсчет броней**:
   - `submits` - брони со статусом `PENDING`
   - `bookings` - брони со статусами `CONFIRMED` и `COMPLETED`
3. **Подсчет кликов WhatsApp**: Суммируются все клики из таблицы `ListingStatistic` за указанный период
4. **Группировка**: Данные группируются по городам, внутри каждого города - по типам жилья
5. **Фильтрация результата**: Возвращаются только города с ненулевыми показателями

## Источники данных

- **Брони**: Таблица `Booking`
- **Клики WhatsApp**: Таблица `ListingStatistic` (поле `whatsup`)
- **Города**: Таблица `City`
- **Типы жилья**: Таблица `ListingType`
- **Объекты размещения**: Таблица `Listing`
