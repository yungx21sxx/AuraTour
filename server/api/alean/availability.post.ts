import type {ReservationAbodeTable, ReservationParams} from "~~/shared/types/server/alean.soap"
import { prisma } from "~~/server/service/prisma.service"
import { AleanService } from "~~/server/service/alean.service"

function optimizeRoomAvailability(data: ReservationAbodeTable) {
    // Вспомогательные объекты для быстрого доступа
    const roomCategories = data.RoomCategoryList.RoomCategory.reduce((acc, category) => {
        acc[category.RoomCategoryID] = category;
        return acc;
    }, {} as Record<string, typeof data.RoomCategoryList.RoomCategory[0]>);

    const roomPlacings = data.RoomPlacingList.RoomPlacing.reduce((acc, placing) => {
        acc[placing.RoomPlacingID] = placing;
        return acc;
    }, {} as Record<string, typeof data.RoomPlacingList.RoomPlacing[0]>);

    const packets = data.PacketList.Packet.reduce((acc, packet) => {
        const services = (packet.ServiceList?.Service || []).map(s =>
            data.ServiceList?.Service?.find(service => service.ServiceID === s.ServiceID)?.Name
        ).filter(Boolean) as string[];

        acc[packet.PacketID] = {
            ...packet,
            services
        };
        return acc;
    }, {} as Record<string, any>);

    // Основная логика преобразования
    const result = data.OfferList.Offer.reduce((acc, offer) => {
        const roomCategory = roomCategories[offer.RoomCategoryID];
        if (!roomCategory) return acc;

        const roomPlacing = roomPlacings[offer.RoomPlacingID];
        if (!roomPlacing) return acc;

        const packet = packets[offer.PacketID];
        if (!packet) return acc;

        const visits = offer.VisitList.Visit.map(visit => ({
            begin: visit.Begin.split('T')[0],
            end: visit.End.split('T')[0],
            cost: parseFloat(visit.Cost),
            amount: parseInt(visit.Amount, 10)
        }));

        const key = `${offer.RoomCategoryID}-${offer.RoomPlacingID}-${offer.PacketID}`;

        if (!acc[key]) {
            acc[key] = {
                room: {
                    id: roomCategory.RoomCategoryID,
                    name: roomCategory.Name,
                    type: roomCategory.RoomTypeName
                },
                placing: {
                    id: roomPlacing.RoomPlacingID,
                    name: roomPlacing.RoomPlacingName,
                    capacity: roomPlacing.RoomPlacing?.[0] || '0'
                },
                packet: {
                    id: packet.PacketID,
                    name: packet.Name,
                    services: packet.services,
                    prices: [] as Array<typeof visits[0]>
                }
            };
        }

        acc[key].packet.prices.push(...visits);
        return acc;
    }, {} as Record<string, any>);

    // Группировка по категориям номеров
    return Object.values(result).reduce((acc, item: any) => {
        const category = acc.find((c: any) => c.room.id === item.room.id);

        if (category) {
            const placement = category.placements.find((p: any) => p.id === item.placing.id);

            if (placement) {
                placement.packets.push(item.packet);
            } else {
                category.placements.push({
                    id: item.placing.id,
                    name: item.placing.name,
                    capacity: item.placing.capacity,
                    packets: [item.packet]
                });
            }
        } else {
            acc.push({
                ...item.room,
                placements: [{
                    id: item.placing.id,
                    name: item.placing.name,
                    capacity: item.placing.capacity,
                    packets: [item.packet]
                }]
            });
        }

        return acc;
    }, [] as Array<any>);
}

export default defineEventHandler(async (event) => {
    const dto = await readBody<ReservationParams>(event);
    console.log(dto)

    // 1. Проверка последней сессии
    const lastSession = await prisma.aleanSession.findFirst({
        orderBy: { createdAt: 'desc' }
    });

    // 2. Проверка срока действия сессии
    let sessionId = lastSession?.sessionId;
    const needsNewSession = !lastSession ||
        new Date().getTime() - lastSession.createdAt.getTime() > 12 * 3600 * 1000;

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
        checkInDate: new Date(dto.checkInDate),
        checkOutDate: new Date(dto.checkOutDate),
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