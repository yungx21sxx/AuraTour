import type {Coords, PricePeriodCreateDTO, RoomCreateDTO} from "~/modules/Admin/ListingCRUD/types/dto.types";

export interface ListingCreateDTO {
    title: string;
    description: string;
    minPrice: number;

    cityId: number;
    typeId: number;

    ownerId: number | null,
    managerId: number | null,

    address: string;
    places: number | null;
    roomCount: number | null;
    minDaysOrder: number;

    //только если
    flatProperties: {
        elevator: boolean;
        floor: number;
        maxFloor: number;
    } | null;

    seaDistance: number;
    area: number | null;
    longitude: number;
    latitude: number;
    amenities: number[];
    foodOptions: number[];
    infrastructure: number[];
    foodDescription: string | null;

    photos: {photoId: number, urlMin: string}[];
    videos: {videoId: number}[];
    pricePeriods: PricePeriodCreateDTO[];

    rooms: RoomCreateDTO[]
}