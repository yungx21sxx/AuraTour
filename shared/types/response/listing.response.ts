export interface IListingItemResponse {
    address: string,
    city: string,
    id: number,
    photos: string[],
    places: number | null,
    dailyPrice: number,
    totalPrice: number | null,
    area: number | null,
    title: string,
    type: string,
    seaDistance: number | null,
    distanceList: {
        Distance: string,
        Name: string
    }[]
    reviewCount: number,
    averageRating: number,
    minPrice: number,
    roomCount: number | null,
    isHotelType: boolean
}

export interface IListingCatalogResponse {
    count: number,
    listings: IListingItemResponse[]
}


export interface ManualListingDataResponse {
    description: string;
    minDaysOrder: number;
    flatProperties?: {
        maxFloor: number;
        elevator: boolean;
        floor: number;
    }
    places?: number;
    roomCount?: number;
    area?: number;
    photos: PhotoResponse[];
    videos: VideoResponse[];
    pricePeriods: PricePeriodResponse[];
    foodDescription?: string;
    rooms: ManualRoomDataResponse;
}

export interface ManualRoomDataResponse {
    id: number,
    name: string,
    places: number,
    extraPlaces: number
    area: number,
    badCount: number,
    minPrice: number
    pricePeriods: PricePeriodResponse[],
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

export interface PricePeriodResponse {
    startDay: number;
    endDay: number;

    startMonth: number;
    endMonth: number;

    price: number;
}
