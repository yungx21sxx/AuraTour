import type { AleanHotelDescription } from '#shared/types/response/alean.response';
import type {
  ManualListingDataResponse,
  ManualRoomDataResponse,
  PhotoResponse,
  PricePeriodResponse,
  IListingItemResponse as SharedListingItemResponse,
} from '#shared/types/response/listing.response';

export type IListingItemResponse = SharedListingItemResponse;
export type IListingResponse = ManualListingDataResponse | AleanHotelDescription;
export type IRoomResponse = ManualRoomDataResponse;
export type IListingPricePeriod = PricePeriodResponse;

export interface IPhoto extends PhotoResponse {
  position: number;
}

export interface IReviewResponse {
  id: number;
  userName: string;
  text: string;
  rating: number;
  createdAt: Date;
  listingCheckIn: Date;
  listingCheckOut: Date;
  isAdminCreated: boolean;
  user: {
    id: number;
    name: string;
  } | null;
}
