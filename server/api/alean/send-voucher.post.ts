import {prisma} from "#server/service/prisma.service";
import {sendBookingVoucherEmail} from "#server/utils/mail.utils";

export default defineEventHandler(async (event) => {
    const {bookingId, status, comment, transfer, transferComment} = await readBody<{bookingId: number, status: string, comment: string, transfer: boolean, transferComment: string}>(event, {strict: true})

    const booking = await prisma.booking.update({
        where: {
            id: bookingId
        },
        data: {
            status: status,
            comment: comment,
            transfer: transfer,
            transferComment: transferComment
        },
        include: {
            managedBy: true,
            aleanBookingPacket: true,
            user: true,
            room: true,
            aleanRoom: true,
            listing: true,
            guests: true
        }
    })

    if (booking.status === 'CONFIRMED' && booking.userEmail && booking.userEmail.length > 1) {
        await sendBookingVoucherEmail(booking)
    }

    return booking

})