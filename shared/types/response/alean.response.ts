import type {MainListingData} from "#shared/types/response/listing.response";

export interface AleanHotelDescription extends MainListingData{
    id: number;
    /** Идентификатор в бд Алеана */
    CID: string;
    /** Идентификатор контента типа ОР */
    HotelTypeCID: CIDType;
    /** Название типа объекта размещения */
    HotelTypeName: string;
    /** Код типа объекта размещения */
    HotelTypeShortName: ShortNameType;
    /** Идентификатор контента категории ОР */
    HotelCategoryCID?: CIDType;
    /** Название категории объекта размещения */
    HotelCategoryName?: string;
    /** Наименование объекта размещения */
    HotelName: string;
    /** Код объекта размещения */
    HotelShortName: ShortNameType;
    /** Код города */
    TownShortName: ShortNameType;
    /** Название города */
    TownName: string;
    /** Название района */
    AreaName?: string;
    /** Название региона */
    RegionName?: string;
    /** Название страны */
    CountryName: string;
    /** Физический адрес объекта размещения */
    Address?: string;
    /** Уровень */
    Level?: string;
    /** Общее описание объекта размещения */
    DescriptionHTML?: HTMLText;
    /** Анонс */
    Announcement?: HTMLText;
    /** Преимущества */
    AdvantagesHTML?: HTMLText;
    /** Количество мест */
    QuantitySeats?: string;
    /** Расчетный час */
    CheckInTime?: string;
    /** Время заезда/выезда */
    CheckOutTime?: string;
    /** Первая/последняя услуги */
    FirstLastService?: string;
    /** Дата постройки */
    BuiltYear?: string;
    /** Дата реконструкции */
    ReconstructionYear?: string;
    /** Включено в стоимость */
    PriceIncludes?: HTMLText;
    /** За дополнительную плату */
    ExtraCharged?: HTMLText;
    /** Особые условия для заселения */
    SpecialRequirements?: HTMLText;
    /** Обязательные документы при заселении */
    RequiredDocuments?: HTMLText;
    /** Заезд с животными */
    AnimalsAllowed?: string;
    /** Категория детского лагеря */
    ChildrenCampCategory?: string;
    /** Площадь территории */
    Territory?: string;
    /** Водоснабжение */
    WaterSupply?: string;
    /** Как добраться */
    HowToReach?: HTMLText;
    /** Встраиваемое видео */
    Video?: HTMLText;
    /** URL карты-плана расположения объекта размещения */
    MapUrl?: UrlType;

    /** Координаты объекта размещения */
    CoordinatesLatitude: number;
    CoordinatesLongitude: number
    /** Расстояние до */
    DistanceList?: Distance[];
    /** Периоды работы */
    WorkPeriodName: string;
    WorkPeriodDescription: string;
    WorkPeriodDescriptionUrl: string
    /** Номерной фонд объекта размещения */
    RoomCategoryList: RoomCategory[];
    /** Питание */
    MealList?: Meal[];
    /** Объекты инфраструктуры */
    InfrastructureObjectList?: ContentTreeType[];
    /** Список URL с изображениями отеля */
    HotelImageList?: ImageListType;
}

/**
 * Идентификатор контента (строка до 24 символов)
 */
type CIDType = string;

/**
 * Короткое имя (строка до 24 символов)
 */
type ShortNameType = string;

/**
 * Текст содержащий HTML-теги
 */
type HTMLText = string;


/**
 * URL-адрес
 */
type UrlType = string;

/**
 * Список изображений
 */
export type ImageListType = Array<{
    /** URL изображения */
    Url: UrlType;
    /** Порядковый номер */
    Index: number;
    /** Описание картинки */
    Description?: string;
}>;

/**
 * Базовый тип контента
 */


/**
 * Иерархическая структура контента
 */


/**
 * Расстояние до объекта
 */
export interface Distance {
    /** Наименование объекта */
    Name: string;
    /** Расстояние */
    Distance: string;
}

/**
 * Описание категории номера
 * 
 * 
 * 
 */
interface ContentType {
    /** Наименование контента */
    Name: string;
    /** Описание контента */
    Description?: HTMLText;
    /** Ссылка на описание */
    DescriptionUrl?: UrlType;
}
export interface ContentTreeType extends ContentType {
    /** Вложенный список контента */
    ContentList?: ContentTreeType[];
}


export interface AleanCalculatedPrice {
    amount: number,
    totalPrice: number,
    nightsCount: number,
    dailyPrice: number,
    placingName: string,
    packetName: string,
}

export interface RoomCategory {
    id: number;
    calculatedPrices?: AleanCalculatedPrice[] | null;
    minPrice: number | null;
    /** Название категории номера */
    RoomCategoryShortName: ShortNameType;
    /** Название категории номера */
    RoomCategoryName?: string;
    /** Описание категории номера */
    RoomCategoryDescription?: string;
    /** Идентификатор контента для типа номера */
    RoomTypeCID?: CIDType;
    /** Название типа номера */
    RoomTypeShortName: ShortNameType;
    /** Название типа номера */
    RoomTypeName?: string;
    /** Идентификатор контента для категории номера */
    RoomCategoryCID?: CIDType;
    /** Количество номеров */
    Quantity?: string;
    /** Корпус */
    Building?: HTMLText;
    /** Площадь номера */
    RoomArea?: string;
    /** Количество основных мест */
    BaseSeatQuantity?: string;
    /** Количество дополнительных мест */
    ExtSeatQuantity?: string;
    /** Тип дополнительного места */
    ExtSeatKind?: string;
    /** Вид из номера */
    View?: string;
    /** Анонс */
    Announcement?: HTMLText;
    /** Признак неактивности */
    Inactive?: boolean;

    /** Обстановка в номере */
    InteriorList?: ContentTreeType[];
    /** Изображения номеров */
    RoomImageList?: ImageListType;

    pricePeriods: AleanPricePeriod[];
}

export interface AleanPricePeriod {
    id: number;
    startDate: Date;
    endDate: Date;
    price: number;
    roomCategoryCID: string;
}


/**
 * Описание питания
 */
interface Meal {
    /** Период */
    Period?: string;
    /** Система питания */
    System?: string;
    /** Тип питания */
    Kind?: string;
    /** Описание */
    Description?: string;
}

/**
 * Данные для создания квитанции платежа Alean
 */
export interface AleanPaymentTicketRequest {
    /** ID бронирования */
    bookingId: number;
    /** Дата предоплаты */
    prepayDate: string;
    /** Сумма предоплаты */
    prepayAmount: number;
    /** Дата основного платежа (опционально) */
    mainPaymentDate?: string;
    /** Сумма основного платежа (опционально) */
    mainPaymentAmount?: number;
}

/**
 * Ответ API при создании квитанции платежа
 */
export interface AleanPaymentTicketResponse {
    /** Статус успешности операции */
    success: boolean;
    /** Созданная квитанция платежа */
    paymentTicket: AleanPaymentTicketWithBooking;
    /** Сообщение об результате операции */
    message: string;
}

/**
 * Квитанция платежа с данными бронирования
 */
export interface AleanPaymentTicketWithBooking {
    /** ID квитанции */
    id: number;
    /** ID бронирования */
    bookingId: number;
    /** Дата предоплаты */
    prepayDate: string;
    /** Сумма предоплаты */
    prepayAmount: number;
    /** Дата основного платежа */
    mainPaymentDate?: string;
    /** Сумма основного платежа */
    mainPaymentAmount?: number;
    /** Дата создания квитанции */
    createdAt: string;
    /** Данные бронирования */
    booking: AleanBookingData;
}

/**
 * Данные бронирования для квитанции
 */
export interface AleanBookingData {
    /** ID бронирования */
    id: number;
    /** Статус бронирования */
    status: string;
    /** Имя пользователя */
    userName: string;
    /** Фамилия пользователя */
    userSurname: string;
    /** Телефон пользователя */
    userPhone: string;
    /** Email пользователя */
    userEmail?: string;
    /** Дата заезда */
    checkIn: string;
    /** Дата выезда */
    checkOut: string;
    /** Количество взрослых */
    adults: number;
    /** Количество детей */
    childrens: number;
    /** Количество ночей */
    nightsCount: number;
    /** Общая стоимость */
    totalPrice: number;
    /** Сумма предоплаты */
    prepay: number;
    /** Комментарий */
    comment?: string;
    /** Трансфер */
    transfer: boolean;
    /** Комментарий к трансферу */
    transferComment?: string;
    /** Данные объекта размещения */
    listing?: {
        id: number;
        name: string;
        address?: string;
    };
    /** Гости */
    guests?: Array<{
        id: number;
        name: string;
        surname: string;
        age?: number;
    }>;
    /** Пакет бронирования Alean */
    aleanBookingPacket?: {
        id: number;
        roomCategoryCID: string;
        placingCID: string;
        packetCID: string;
    };
}
