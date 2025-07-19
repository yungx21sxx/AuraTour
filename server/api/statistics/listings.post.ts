import { prisma } from "#server/service/prisma.service";

interface StatisticsRequestBody {
    page: number;
    itemsPerPage: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    startDate?: string;
    endDate?: string;
}

interface Metrics {
    //просмотры объекта
    views: number;
    //добавления в избранное
    favorites: number;
    //брони со статусом PENDING
    submits: number;
    //брони с CONFIRMED и COMPLETED
    bookings: number;
    //клики на вотс
    whatsup: number;
    //Прибыль которая считается с броней у которых статус либо CONFIRMED либо COMPLETED и составляет 10% от общей суммы брони
    revenue: number;
}

export default defineEventHandler(async (event) => {
    // Получаем данные из тела запроса
    const body = await readBody<StatisticsRequestBody>(event);
    const {
        page = 1,
        itemsPerPage = 10,
        sortBy = 'id',
        sortOrder = 'asc',
        startDate,
        endDate,
    } = body;

    // Проверка валидности параметров пагинации
    if (page < 1 || itemsPerPage < 1) {
        return sendError(event, createError({ statusCode: 400, statusMessage: 'Invalid pagination parameters' }));
    }

    // Список допустимых полей для сортировки
    const allowedSortFields = ['id', 'views', 'favorites', 'submits', 'bookings', 'revenue', 'whatsup'];

    // Проверка валидности поля сортировки
    if (!allowedSortFields.includes(sortBy)) {
        return sendError(event, createError({ statusCode: 400, statusMessage: 'Invalid sort field' }));
    }

    // Проверка валидности порядка сортировки
    if (!['asc', 'desc'].includes(sortOrder)) {
        return sendError(event, createError({ statusCode: 400, statusMessage: 'Invalid sort order' }));
    }

    try {
        // Формирование условий для фильтрации по дате
        let dateFilter = {};
        let statisticsDateFilter = {};
        
        if (startDate && endDate && startDate.trim() !== '' && endDate.trim() !== '') {
            // Создаем даты в UTC для корректной фильтрации
            const startDateUTC = new Date(startDate + 'T00:00:00.000Z');
            const endDateUTC = new Date(endDate + 'T23:59:59.999Z');
            
            // Проверяем валидность дат
            if (isNaN(startDateUTC.getTime()) || isNaN(endDateUTC.getTime())) {
                return sendError(event, createError({ 
                    statusCode: 400, 
                    statusMessage: 'Invalid date format. Use YYYY-MM-DD format.' 
                }));
            }
            
            // Проверяем, что начальная дата не больше конечной
            if (startDateUTC > endDateUTC) {
                return sendError(event, createError({ 
                    statusCode: 400, 
                    statusMessage: 'Start date must be before or equal to end date.' 
                }));
            }
            
            dateFilter = {
                createdAt: {
                    gte: startDateUTC,
                    lte: endDateUTC,
                },
            };
            statisticsDateFilter = {
                date: {
                    gte: startDateUTC,
                    lte: endDateUTC,
                },
            };
        }

        // Получение всех объектов с их бронями и статистикой
        const listings = await prisma.listing.findMany({
            select: {
                id: true,
                title: true,
                CID: true,
                bookings: {
                    where: dateFilter,
                    select: {
                        status: true,
                        totalPrice: true,
                    },
                },
                statistics: {
                    where: statisticsDateFilter,
                    select: {
                        views: true,
                        favorites: true,
                        whatsup: true,
                    },
                },
            },
        });

        // Агрегация статистики для каждого объекта
        const listingsWithStats = listings.map((listing) => {
            let totalViews = 0;
            let totalFavorites = 0;
            let totalSubmits = 0;
            let totalBookings = 0;
            let totalRevenue = 0;
            let totalWhatsup = 0;

            // Подсчет броней и прибыли из таблицы Booking
            listing.bookings.forEach((booking) => {
                if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
                    totalBookings++;
                    totalSubmits++;
                    // Прибыль составляет 10% от общей суммы брони
                    totalRevenue += (booking.totalPrice || 0) * 0.1;
                } else {
                    totalSubmits++;
                }
            });

            // Подсчет просмотров, избранного и кликов на WhatsApp из таблицы Statistics
            listing.statistics.forEach((stat) => {
                totalViews += stat.views;
                totalFavorites += stat.favorites;
                totalWhatsup += stat.whatsup;
            });

            return {
                id: listing.CID ? listing.CID : listing.id,
                title: listing.title,
                views: totalViews,
                favorites: totalFavorites,
                submits: totalSubmits,
                bookings: totalBookings,
                revenue: Math.round(totalRevenue * 100) / 100, // Округляем до 2 знаков после запятой
                whatsup: totalWhatsup
            };
        });

        // Сортировка данных по выбранной метрике
        listingsWithStats.sort((a, b) => {
            const fieldA = a[sortBy as keyof typeof a];
            const fieldB = b[sortBy as keyof typeof b];

            if (fieldA < fieldB) return sortOrder === 'asc' ? -1 : 1;
            if (fieldA > fieldB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

        // Пагинация данных
        const totalItems = listingsWithStats.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        const startIndex = (page - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;

        const paginatedData = listingsWithStats.slice(startIndex, endIndex);

        return {
            data: paginatedData,
            pagination: {
                page,
                itemsPerPage,
                totalItems,
                totalPages,
            },
        };
    } catch (error) {
        console.error('Error fetching listing statistics:', error);
        return sendError(event, createError({ 
            statusCode: 500, 
            statusMessage: 'Internal server error' 
        }));
    }
});