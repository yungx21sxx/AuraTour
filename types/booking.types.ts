

export interface ListingBookingMainArgs {
    id: number;
    status: 'PENDING' | 'CONFIRMED'| 'CANCELLED'| 'COMPLETED',
    checkIn: Date,
    checkOut: Date,
    nightsCount: number,
    createdAt: Date,
    userName: string,
    userSurname: string,
    userPhone: string,
    userEmail: string,
    adults: number;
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

export interface CloseDatesDTO {
    checkIn: Date,
    checkOut: Date,
    listingId: number,
    closedBy: 'ADMIN' | 'LANDLORD',
    comment?: string;
    roomId?: number
}

export interface CloseDatesResponse extends CloseDatesDTO {
    id: number;
    roomName: string | null
}