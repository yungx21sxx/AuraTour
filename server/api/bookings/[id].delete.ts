import { prisma } from '#server/db/prisma';

export default defineEventHandler(async (event) => {
  const bookingId = Number.parseInt(event.context.params?.id ?? '', 10);

  if (Number.isNaN(bookingId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid booking ID',
    });
  }

  const deletedBooking = await prisma.booking.delete({
    where: {
      id: bookingId,
    },
  });
  return deletedBooking;
});
