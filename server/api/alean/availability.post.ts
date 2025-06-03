import type {ReservationAbodeTable, ReservationParams} from "~~/shared/types/server/alean.soap"
import { prisma } from "~~/server/service/prisma.service"
import { AleanService } from "~~/server/service/alean.service"


export default defineEventHandler(async (event) => {
    const dto = await readBody<ReservationParams>(event);


    // 1. Проверка последней сессии
    const lastSession = await prisma.aleanSession.findFirst({
        orderBy: { createdAt: 'desc' }
    });

    // 2. Проверка срока действия сессии
    const FOUR_HOURS = 2 * 60 * 60 * 1000;

    let sessionId = lastSession?.sessionId;
    const needsNewSession = !lastSession || (Date.now() - lastSession.createdAt.getTime()) > FOUR_HOURS;


    if (needsNewSession) {
        const aleanService = new AleanService('');
        const newSessionId = await aleanService.login();

        // 3. Сохранение новой сессии
        await prisma.aleanSession.create({
            data: { sessionId: newSessionId }
        });
        sessionId = newSessionId;
    }

    if (!sessionId) throw createError({ statusCode: 500, message: 'Session error' });

    // 4. Получение данных о доступности
    const aleanService = new AleanService(sessionId);
    const availableRooms = await aleanService.getAvailability({
        hotelCIDs: dto.hotelCIDs,
        checkInDate: dto.checkInDate.split('T')[0],
        checkOutDate: dto.checkOutDate.split('T')[0],
        adults: dto.adults,
        childrenAges: dto.childrenAges ?? []
    }, sessionId);

    // try {
    //     console.log(optimizeRoomAvailability(availableRooms));
    // } catch (e) {
    //     console.log(e)
    // }

    return availableRooms;

});