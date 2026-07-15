export interface IListingPreviewResponse {
  address: string;
  city: string;
  id: number;
  photos: string[];
  places: number;
  dailyPrice: number;
  totalPrice: number | null;
  area: number;
  title: string;
  type: string;
  seaDistance: number;
  reviewCount: number;
  averageRating: number;
  minPrice: number;
  roomCount: number;
  amenities: string[];
  isHotelType: boolean;
}
