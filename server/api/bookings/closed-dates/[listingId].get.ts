import {prisma} from "~/server/service/prisma.service";
import type {CloseDatesResponse} from "~/types/booking.types";
import {createError} from "h3";

export default defineEventHandler<Promise<CloseDatesResponse[]>>(async (event) => {
    const listingID = event.context.params?.id;
    console.log('event.context.params:', event.context.params);
    console.log('listingID:', listingID);
    if (!listingID) {
        throw createError({
            statusCode: 400,
            message: 'Параметр listingId не указан'
        });
    }
    
    
    
    // Проверяем, является ли listingID числом или строкой, которую можно преобразовать в число
    let parsedListingId: number;
    
    if (typeof listingID === 'number') {
        parsedListingId = listingID;
    } else {
        parsedListingId = parseInt(<string>listingID);
        if (isNaN(parsedListingId)) {
            throw createError({
                statusCode: 400,
                message: 'Некорректный формат listingId'
            });
        }
    }
    
    // Добавляем дополнительную проверку перед запросом к базе данных
    console.log('Выполняем запрос с parsedListingId:', parsedListingId, 'тип:', typeof parsedListingId);
    
    try {
        const closedDates = await prisma.closedDates.findMany({
            where: {
                listingId: parsedListingId
            },
            include: {
                room: {
                    select: {
                        name: true
                    }
                }
            }
        })
        return closedDates.map(i => ({
            checkIn: i.checkIn,
            checkOut: i.checkOut,
            roomName: i?.room?.name || null,
            roomId: i.roomId,
            id: i.id,
            comment: i.comment,
            listingId: i.listingId,
            closedBy: i.closedBy,
        }))
        
    } catch (error) {
        console.error('Ошибка при выполнении запроса к базе данных:', error);
        throw createError({
            statusCode: 500,
            message: 'Внутренняя ошибка сервера'
        })
    }

 
})