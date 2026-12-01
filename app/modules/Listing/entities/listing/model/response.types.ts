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
