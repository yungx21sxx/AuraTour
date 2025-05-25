export interface PricePeriodCreateDTO {
    price: number,
    startDate: Date,
    endDate: Date,
}

export interface RoomCreateDTO {
    id?: number;
    name: string
    places: number
    area: number
    roomCount: number
    minPrice: number
    pricePeriods: PricePeriodCreateDTO[]
    amenities: string[]
    includedDescription: string | null;
    photos: {photoId: number, urlMin: string}[];
}

export interface Coords {
    longitude: number | null;
    width: number | null;
}


export interface ListingCreateDTO {
    id?: number;
    title: string;
    description: string;
    minPrice: number;

    extraPlacePrice: number | null;
    extraPlaceFreeAge: number | null;
    extraPlacesCount: number | null;

    cityId: number | null;
    typeId: number | null;

    ownerId: number | null,
    managerId: number | null,

    address: string;
    places: number;
    roomCount: number;
    minDaysOrder: number;

    //только если
    flatProperties: {
        elevator: boolean;
        floor: number;
        maxFloor: number;
    };

    seaDistance: number;
    area: number | null;
    coords: Coords;
    amenities: number[];
    foodOptions: number[];
    infrastructure: number[];
    foodDescription: string | null;

    photos: {photoId: number, urlMin: string}[];
    videos: {videoId: number}[];
    pricePeriods: PricePeriodCreateDTO[];

    rooms: RoomCreateDTO[]
}