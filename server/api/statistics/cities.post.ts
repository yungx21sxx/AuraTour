import { prisma } from "#server/service/prisma.service";
import { statisticsDateRangeSchema } from "#server/schemas/statistics.schemas";

interface StatisticsRequestBody {
    startDate: string | null;
    endDate: string | null;
}

interface Metrics {
    //брони со статусом PENDING
    submits: number;
    //брони с CONFIRMED и COMPLETED
    bookings: number;
    //клики на вотс
    whatsup: number;
    //Прибыль которая считаеться с броней у которых статус либо CONFIRMED либо COMPLETED и состовляет 10% от общей суммы брони
    revenue: number;
}

interface City {
    cityName: string;
    //общие показатели для всего города
    metrics: Metrics;
    //показатели для каждого типа жилья в нем
    listingTypes: {
        listingType: string;
        metrics: Metrics;
    }[];
}

type Response = {
    allStatistics: Metrics
    cities: City[];
}

export default defineEventHandler(async (event) => {
    // Получаем данные из тела запроса
    const body = await readBody<StatisticsRequestBody>(event);
    
    // Валидация входных данных
    const validationResult = statisticsDateRangeSchema.safeParse(body);
    if (!validationResult.success) {
        return sendError(event, createError({ 
            statusCode: 400, 
            statusMessage: 'Validation error',
            data: validationResult.error.errors
        }));
    }
    
    const { startDate, endDate } = validationResult.data;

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
        // Если даты не переданы, берем статистику за все время (пустой фильтр)

        // Получение всех городов с их объектами размещения
        const cities = await prisma.city.findMany({
            include: {
                listings: {
                    include: {
                        type: true,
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
                                whatsup: true,
                            },
                        },
                    },
                },
            },
        });

        // Обработка данных для каждого города
        const result: City[] = cities.map(city => {
            // Группировка объектов по типам
            const listingTypeGroups = new Map<string, any[]>();
            
            city.listings.forEach(listing => {
                const typeName = listing.type.name;
                if (!listingTypeGroups.has(typeName)) {
                    listingTypeGroups.set(typeName, []);
                }
                listingTypeGroups.get(typeName)!.push(listing);
            });

            // Подсчет общих метрик для города
            let citySubmits = 0;
            let cityBookings = 0;
            let cityWhatsup = 0;
            let cityRevenue = 0;

            // Подсчет метрик для каждого типа жилья
            const listingTypes = Array.from(listingTypeGroups.entries()).map(([typeName, listings]) => {
                let typeSubmits = 0;
                let typeBookings = 0;
                let typeWhatsup = 0;
                let typeRevenue = 0;

                listings.forEach(listing => {
                    // Подсчет броней и прибыли
                    listing.bookings.forEach((booking: any) => {
                        if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
                            typeBookings++;
                            typeSubmits++;
                            // Прибыль составляет 10% от общей суммы брони
                            typeRevenue += (booking.totalPrice || 0) * 0.1;
                        } else {
                            typeSubmits++;
                        }
                    });

                    // Подсчет кликов на WhatsApp
                    listing.statistics.forEach((stat: any) => {
                        typeWhatsup += stat.whatsup;
                    });
                });

                // Добавляем к общим метрикам города
                citySubmits += typeSubmits;
                cityBookings += typeBookings;
                cityWhatsup += typeWhatsup;
                cityRevenue += typeRevenue;

                return {
                    listingType: typeName,
                    metrics: {
                        submits: typeSubmits,
                        bookings: typeBookings,
                        whatsup: typeWhatsup,
                        revenue: Math.round(typeRevenue * 100) / 100, // Округляем до 2 знаков после запятой
                    },
                };
            });

            return {
                cityName: city.name,
                metrics: {
                    submits: citySubmits,
                    bookings: cityBookings,
                    whatsup: cityWhatsup,
                    revenue: Math.round(cityRevenue * 100) / 100, // Округляем до 2 знаков после запятой
                },
                listingTypes,
            };
        });

        // Фильтруем города, у которых есть данные (не все нули)
        const filteredResult = result.filter(city => 
            city.metrics.submits > 0 || 
            city.metrics.bookings > 0 || 
            city.metrics.whatsup > 0 ||
            city.metrics.revenue > 0
        );

        // Сортируем города по количеству заявок (по убыванию)
        filteredResult.sort((a, b) => b.metrics.submits - a.metrics.submits);

        // Подсчитываем общую статистику по всем городам
        const allStatistics: Metrics = filteredResult.reduce(
            (total, city) => ({
                submits: total.submits + city.metrics.submits,
                bookings: total.bookings + city.metrics.bookings,
                whatsup: total.whatsup + city.metrics.whatsup,
                revenue: Math.round((total.revenue + city.metrics.revenue) * 100) / 100,
            }),
            { submits: 0, bookings: 0, whatsup: 0, revenue: 0 }
        );

        return {
            allStatistics,
            cities: filteredResult,
        } as Response;

    } catch (error) {
        console.error('Error fetching city statistics:', error);
        return sendError(event, createError({ 
            statusCode: 500, 
            statusMessage: 'Internal server error' 
        }));
    }
});