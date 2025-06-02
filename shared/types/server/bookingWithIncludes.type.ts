import {Prisma} from "@prisma/client";

const bookingsWithIncludes = Prisma.validator<Prisma.BookingDefaultArgs>()({
    include: {
        managedBy: true,
        aleanBookingPacket: true,
        user: true,
        room: true,
        aleanRoom: true,
        aleanPaymentInfo: true,
        listing: {
            include: {
                manualListingData: true
            }
        },
        guests: true
    },
});

export type BookingWithAllRelations = Prisma.BookingGetPayload<typeof bookingsWithIncludes>;