import { prisma } from "#server/service/prisma.service";
import {calculateOccupancyCoefficientOptimized} from "#server/service/statistics.service";

export default defineEventHandler(async (event) => {
    const listingId = Number(event.context.params?.listingId);
    const query = getQuery(event);

    // Создаем даты в UTC для корректной фильтрации
    let startDate = null;
    let endDate = null;
    
    if (query.startDate && query.endDate) {
        let startDateStr = query.startDate as string;
        let endDateStr = query.endDate as string;
        
        // Если даты приходят в ISO формате, извлекаем только дату
        if (startDateStr.includes('T')) {
            startDateStr = startDateStr.split('T')[0];
        }
        if (endDateStr.includes('T')) {
            endDateStr = endDateStr.split('T')[0];
        }
        
        // Проверяем, что строки не пустые
        if (startDateStr.trim() !== '' && endDateStr.trim() !== '') {
            startDate = new Date(startDateStr + 'T00:00:00.000Z');
            endDate = new Date(endDateStr + 'T23:59:59.999Z');
            
            // Проверяем валидность дат
            if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
                return sendError(event, createError({ 
                    statusCode: 400, 
                    statusMessage: 'Invalid date format. Use YYYY-MM-DD format.' 
                }));
            }
            
            // Проверяем, что начальная дата не больше конечной
            if (startDate > endDate) {
                return sendError(event, createError({ 
                    statusCode: 400, 
                    statusMessage: 'Start date must be before or equal to end date.' 
                }));
            }
        }
    }

    if (!listingId || isNaN(listingId)) {
        return sendError(event, new Error('Invalid listing ID'));
    }

    const bookings = await prisma.booking.findMany({
        where: { listingId: listingId },
        select: {
            checkOut: true,
            checkIn: true
        }
    })

    let occupancyCoefficient = 0
    if (bookings.length > 0) {
        occupancyCoefficient = calculateOccupancyCoefficientOptimized(bookings, startDate, endDate);
    }
    
    try {
        // Получаем статистику просмотров и других метрик
        const whereClause: any = {
            listingId,
        };

        if (startDate && endDate) {
            whereClause.date = {
                gte: startDate,
                lte: endDate,
            };
        }

        const statistics = await prisma.listingStatistic.findMany({
            where: whereClause,
            orderBy: {
                date: 'asc',
            },
        });

        // Получаем данные о бронированиях для расчета заявок, броней и прибыли
        const bookingWhereClause: any = {
            listingId,
        };

        if (startDate && endDate) {
            bookingWhereClause.createdAt = {
                gte: startDate,
                lte: endDate,
            };
        }

        const bookingsData = await prisma.booking.findMany({
            where: bookingWhereClause,
            select: {
                id: true,
                status: true,
                totalPrice: true,
                createdAt: true,
            },
            orderBy: {
                createdAt: 'asc',
            },
        });

        // Функция для группировки данных по дням
        const groupByDay = (data: any[], dateField: string) => {
            const grouped = new Map();
            
            data.forEach(item => {
                const date = new Date(item[dateField]);
                const dayKey = date.toISOString().split('T')[0];
                
                if (!grouped.has(dayKey)) {
                    grouped.set(dayKey, []);
                }
                grouped.get(dayKey).push(item);
            });
            
            return grouped;
        };

        // Группируем статистику по дням
        const statisticsByDay = groupByDay(statistics, 'date');
        
        // Группируем бронирования по дням
        const bookingsByDay = groupByDay(bookingsData, 'createdAt');

        // Создаем полный диапазон дат
        const getDatesInRange = (start: Date, end: Date): string[] => {
            const dates: string[] = [];
            const currentDate = new Date(start);
            
            while (currentDate <= end) {
                dates.push(currentDate.toISOString().split('T')[0]);
                currentDate.setDate(currentDate.getDate() + 1);
            }
            
            return dates;
        };

        let dateRange: string[] = [];
        if (startDate && endDate) {
            dateRange = getDatesInRange(startDate, endDate);
        } else {
            // Если даты не указаны, используем все доступные даты
            const allDates = new Set([
                ...Array.from(statisticsByDay.keys()),
                ...Array.from(bookingsByDay.keys())
            ]);
            dateRange = Array.from(allDates).sort();
        }

        // Формируем итоговые данные по дням
        const dailyData = dateRange.map(date => {
            const dayStats = statisticsByDay.get(date) || [];
            const dayBookings = bookingsByDay.get(date) || [];

            // Суммируем статистику за день
            const views = dayStats.reduce((sum: number, stat: any) => sum + (stat.views || 0), 0);
            const favorites = dayStats.reduce((sum: number, stat: any) => sum + (stat.favorites || 0), 0);
            const whatsup = dayStats.reduce((sum: number, stat: any) => sum + (stat.whatsup || 0), 0);

            // Считаем заявки, бронирования и прибыль
            let submits = 0;
            let bookings = 0;
            let revenue = 0;

            dayBookings.forEach((booking: any) => {
                if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
                    bookings++;
                    submits++;
                    revenue += (booking.totalPrice || 0) * 0.1; // 10% комиссия
                } else {
                    submits++;
                }
            });

            return {
                date,
                views,
                favorites,
                whatsup,
                submits,
                bookings,
                revenue: Math.round(revenue * 100) / 100, // Округляем до 2 знаков
            };
        });

        // Группируем данные для максимум 10 точек на графике
        const maxPoints = 10;
        let groupedData = dailyData;
        
        if (dailyData.length > maxPoints) {
            const chunkSize = Math.ceil(dailyData.length / maxPoints);
            const chunks: any[][] = [];
            
            for (let i = 0; i < dailyData.length; i += chunkSize) {
                chunks.push(dailyData.slice(i, i + chunkSize));
            }
            
            groupedData = chunks.map(chunk => {
                return {
                    date: chunk[0].date, // Берем дату первого элемента группы
                    views: chunk.reduce((sum, item) => sum + item.views, 0),
                    favorites: chunk.reduce((sum, item) => sum + item.favorites, 0),
                    whatsup: chunk.reduce((sum, item) => sum + item.whatsup, 0),
                    submits: chunk.reduce((sum, item) => sum + item.submits, 0),
                    bookings: chunk.reduce((sum, item) => sum + item.bookings, 0),
                    revenue: Math.round(chunk.reduce((sum, item) => sum + item.revenue, 0) * 100) / 100,
                };
            });
        }

        return {
            statistics: groupedData,
            occupancyCoefficient
        };
    } catch (error) {
        console.error('Error fetching listing statistics:', error);
        return sendError(event, createError({ 
            statusCode: 500, 
            statusMessage: 'Internal server error' 
        }));
    }
});