import {CloseDatesDTO} from "~/types/booking.types";
import {prisma} from "~/server/service/prisma.service";

export default defineEventHandler(async (event) => {
    const {checkIn, checkOut, closedBy, comment, listingId, roomId} = await readBody<CloseDatesDTO>(event);
    
    const data: any = {
        checkIn,
        checkOut,
        closedBy,
        comment,
        listing: {
            connect: {
                id: listingId
            }
        }
    };

    if (roomId) {
        data.room = {
            connect: {
                id: roomId
            }
        };
    }

    return prisma.closedDates.create({
        data
    });
})