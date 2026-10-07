import type { Prisma } from '~~/prisma/generated/client';

const bookingsWithIncludes = {
  include: {
    managedBy: true,
    aleanBookingPacket: true,
    user: true,
    room: true,
    aleanRoom: true,
    aleanPaymentInfo: true,
    listing: {
      include: {
        manualListingData: true,
      },
    },
    guests: true,
  },
} satisfies Prisma.BookingDefaultArgs;

export type BookingWithAllRelations = Prisma.BookingGetPayload<typeof bookingsWithIncludes>;
