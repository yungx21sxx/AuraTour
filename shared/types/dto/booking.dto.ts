import type {AleanCalculatedPrice} from "#shared/types/response/alean.response";

export interface BookingCreateDTO {
    checkIn: Date;
    checkOut: Date;
    adults: number;
    childrens: number;
    childrenAges: number[];
    isUserCreated: boolean;
    userName: string;
    userSurname: string;
    userPhone: string;
    userEmail?: string;
    comment: string;
    transfer: boolean;
    transferComment: string;
    listingId: number;
    roomId: number | null;
    userId: number | null;
    totalPrice: number,
    prepay: number
    nightsCount: number,
    bonusApplied?: boolean,
    bonusAppliedCount?: number,
    status: 'PENDING' | 'CONFIRMED'| 'CANCELLED'| 'COMPLETED',
    totalPriceWithBonus?: number,
    prepayWithBonus?: number,
    aleanBookingPacket?: AleanCalculatedPrice | null;
    guests?: {
        name: string,
        surname: string;
    }
}
