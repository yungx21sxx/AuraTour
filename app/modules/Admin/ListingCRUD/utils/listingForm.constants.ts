export type ListingUserRole = 'TOURIST' | 'LANDLORD' | 'MANAGER' | 'ADMIN';

export const HOTEL_TYPE_IDS = [2, 6, 8] as const;
export const WITH_OPTIONAL_ROOMS = [3] as const;

export function isHotelType(typeId: number | null): boolean {
  return typeId !== null && HOTEL_TYPE_IDS.includes(typeId as (typeof HOTEL_TYPE_IDS)[number]);
}

export function isWithOptionalRooms(typeId: number | null): boolean {
  return (
    typeId !== null && WITH_OPTIONAL_ROOMS.includes(typeId as (typeof WITH_OPTIONAL_ROOMS)[number])
  );
}

export function isRoomsListing(typeId: number | null, hasRooms: boolean): boolean {
  return isHotelType(typeId) || (isWithOptionalRooms(typeId) && hasRooms);
}
