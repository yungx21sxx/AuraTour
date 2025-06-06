import type {AleanHotelDescription} from "#shared/types/response/alean.response";
import type {CatalogCalculatedPrices} from "#shared/utils/price.utils";

export type ListingSourceType = "MANUAL" | "ALEAN";

export interface IListingItemResponse {
    CID: string
    createdAt: string,
    validated: boolean,
    avatar: string | null,
    address: string,
    city: string,
    id: number,
    photos: string[],
    places: number | null,
    area: number | null,
    title: string,
    sourceType: ListingSourceType,
    seaDistance: number | null,
    distanceList: {
        Distance: string,
        Name: string
    }[] | null;
    reviewCount: number,
    averageRating: number,
    minPrice: number,
    calculatedPrices: CatalogCalculatedPrices;
    roomCount: number | null,
    isHotelType: boolean,
    infrastructure: string[] | null,
}

export interface IListingCatalogResponse {
    count: number,
    listings: IListingItemResponse[]
}

export interface ListingMapPoint {
    id: number,
    longitude: number;
    latitude: number;
    address: string,
    calculatedPrices: CatalogCalculatedPrices | null,
    minPrice: number
}



export interface IListingMapResponse {
    count: number,
    points: ListingMapPoint[]
}


export interface ManualListingDataResponse extends MainListingData{
    extraPlacesCount: number | null;
    extraPlacePrice: number | null;
    extraPlaceFreeAge: number | null;
    isHotelType: boolean;
    description: string;
    minDaysOrder: number;
    flatProperties: {
        maxFloor: number;
        elevator: boolean;
        floor: number;
    } | null
    places: number | null;
    roomCount: number | null;
    area: number | null;
    photos: PhotoResponse[];
    videos: VideoResponse[];
    pricePeriods: PricePeriodResponse[];
    foodDescription: string | null;
    rooms: ManualRoomDataResponse[];
}

export interface ManualRoomDataResponse {
    id: number,
    name: string,
    places: number,
    extraPlaces: number | null,
    area: number,
    roomCount: number,
    minPrice: number
    pricePeriods: PricePeriodResponse[],
    calculatedPrices: CatalogCalculatedPrices | null;
    amenities: string[]
    photos: PhotoResponse[]
    includedDescription: string | null;
}



export interface PhotoResponse {
    id: number;
    index: number;
    urlMin: string;
    urlFull: string;
}

export interface VideoResponse {
    id: number;
    url: string;
    title: string;
    duration: string;
    formatedDuration: string;
}

export interface MainListingData {
    // Базовые идентификаторы
    id: number;
    createdAt: string;
    CID?: string;
    isHotelType: boolean;
    score: number;
    highestScore: number;
    lowestScore: number;
    // Статусы и источники
    validated: boolean;
    sourceType: "ALEAN" | "MANUAL";

    // География
    city: {
        id: number;
        name: string;
        slug: string;
        region: {
            id: number;
            name: string;
        };
    };
    type: {
        id: number;
        name: string;
        value: string;
    };
    seaDistance: number | null;
    address: string;

    // Для карточек
    title: string;
    minPrice: number;
    hotelLevel: number | null;

    // Пространственные данные
    longitude: number;
    latitude: number;

    // Владельцы и менеджеры
    manager?: {
        id: number;
        avatar: string,
        name: string;
        phone?: string;
    };

    // Связанные сущности
    amenities: string[];
    food: string[];
    infrastructure: string[];
    statistics?: {
        id: number;
        date: string;
        views: number;
        likes: number;
        favorites: number;
        bookings: number;
        submits: number;
        revenue: number;
    }[];
    owner?: {
        id: number;
        name: string;
        phone: string;
    };
    calculatedPrices: CatalogCalculatedPrices | null;
}

export interface PricePeriodResponse {
    startDay: number;
    endDay: number;

    startMonth: number;
    endMonth: number;

    price: number;
}
