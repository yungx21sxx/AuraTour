import type {ListingBookingUserResponse} from "~/modules/Admin/Listing/types/response.types";


type AleanPaymentStatus =
    | 'WAITING_PREPAYMENT'
    | 'PREPAID_OR_WAITING_MAIN'
    | 'PAID_FULL'
    | 'CANCELLED';

interface AleanPaymentInfo {
    prepayDate: Date | null;
    mainPaymentDate: Date | null;
    paymentStatus: AleanPaymentStatus;
    mainPaymentAmount: number;
}

export interface BookingItemWithListingAdminResponse {
    id: number;
    status: 'PENDING' | 'CONFIRMED'| 'CANCELLED'| 'COMPLETED',

    isLandlordCreated: boolean,

    createdAt: Date,

    checkIn: Date,
    checkOut: Date,
    nightsCount: number,

    userName: string,
    userSurname: string,
    userPhone: string,
    userEmail?: string

    adults: number
    childrens: number;
    comment: string;
    transfer: boolean;
    transferComment: string;
    totalPrice: number,
    prepay: number

    bonusApplied: boolean,
    bonusAppliedCount: number,
    totalPriceWithBonus: number,
    prepayWithBonus: number,

    listing: {
        id: number,
        photo: string,
        title: string;
        city: string,
        address: string
    }

    managedBy: {
        name: string,
        surname: string,
        id: number,
    }

    user: ListingBookingUserResponse | null;

    room: {
        name: string,
        id: number
    } | null,
    aleanPaymentInfo: AleanPaymentInfo | null

}