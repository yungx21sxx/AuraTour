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
    const FOUR_HOURS = 4 * 60 * 60 * 1000;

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

    // 4. Получение данных о доступности с механизмом повторной попытки
    const aleanService = new AleanService(sessionId);

    await aleanService.pingSession(sessionId);
    
    try {
        // Первая попытка получения данных
        const availableRooms = await aleanService.getAvailability({
            hotelCIDs: dto.hotelCIDs,
            checkInDate: dto.checkInDate.split('T')[0],
            checkOutDate: dto.checkOutDate.split('T')[0],
            adults: dto.adults,
            childrenAges: dto.childrenAges ?? []
        }, sessionId);

        return availableRooms;
    } catch (error) {
        console.error('Ошибка при получении данных о доступности:', error);
        
        try {
            // Получаем новую сессию в случае ошибки
            const newAleanService = new AleanService('');
            const newSessionId = await newAleanService.login();
            
            // Сохраняем новую сессию
            await prisma.aleanSession.create({
                data: { sessionId: newSessionId }
            });
            
            // Вторая попытка с новой сессией
            const retryAleanService = new AleanService(newSessionId);
            const availableRooms = await retryAleanService.getAvailability({
                hotelCIDs: dto.hotelCIDs,
                checkInDate: dto.checkInDate.split('T')[0],
                checkOutDate: dto.checkOutDate.split('T')[0],
                adults: dto.adults,
                childrenAges: dto.childrenAges ?? []
            }, newSessionId);
            
            return availableRooms;
        } catch (retryError) {
            console.error('Повторная попытка также завершилась ошибкой:', retryError);
            throw createError({ 
                statusCode: 500, 
                message: 'Ошибка при получении данных о доступности после повторной попытки' 
            });
        }
    }
});