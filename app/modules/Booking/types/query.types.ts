export interface IQueryBooking {
    adults: number,
    checkIn: Date | null,
    checkOut: Date | null,
    children: number,
    childrenAges: number[]
}