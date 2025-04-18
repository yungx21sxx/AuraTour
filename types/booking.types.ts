

export interface ListingBookingMainArgs {
    id: number;
    status: 'PENDING' | 'CONFIRMED'| 'CANCELLED'| 'COMPLETED',
    checkIn: Date,
    checkOut: Date,
    daysCount: number,
    createdAt: Date,
    userName: string,
    userSurname: string,
    userPhone: string,
    userEmail: string,
    childrens: number;
    comment: string;
    transfer: boolean;
    transferComment: string;
    totalPrice: number,
    prepay: number,
    listingName: string,
    roomName: string | null,
    managerPhone: string,
    managerName: string,
}