import {differenceInDays} from "date-fns";
import {prisma} from "#server/service/prisma.service";
import log from "video.js/dist/types/utils/log";

function calculateFreshnessBonus(
    createdAt: Date,
    minPrice: number,
    type: 'ALEAN' | 'MANUAL',
    distanceList?: { Name: string; Distance: string }[]
): number {
    const now = new Date()
    const daysOld = Math.abs(differenceInDays(now, createdAt))

    if (type !== 'ALEAN') {
        return Math.round(1500 * Math.pow(0.95, daysOld))
    }

    // Для алеановских объектов используем расстояние до моря вместо цены
    if (distanceList && distanceList.length > 0) {
        console.log(`Обрабатываем DistanceList:`, distanceList);
        
        const seaItem = distanceList.find((i) => 
            i.Name.toLowerCase().includes("мор")
        );
        
        console.log(`Найден элемент с морем:`, seaItem);
        
        if (seaItem) {
            // Извлекаем числовое значение расстояния из строки
            const distanceMatch = seaItem.Distance.match(/(\d+)/);
            console.log(`Результат парсинга расстояния:`, distanceMatch);
            
            if (distanceMatch) {
                const seaDistance = parseInt(distanceMatch[1]);
                console.log(`Расстояние до моря: ${seaDistance} метров`);
                
                // Интерполяция по расстоянию до моря
                // Близко к морю (0-100м) = высокий рейтинг (1500)
                // Далеко от моря (1000м+) = низкий рейтинг (700)
                const minDistance = 0;
                const maxDistance = 1000;
                
                // Нормализация от 0 до 1: близко к морю ближе к 0, далеко ближе к 1
                const t = Math.min(1, Math.max(0, (seaDistance - minDistance) / (maxDistance - minDistance)));
                
                // Обратное масштабирование рейтинга (чем ближе к морю, тем выше рейтинг)
                const rating = 1500 - t * (1500 - 700);
                
                console.log(`Рассчитанный рейтинг для расстояния ${seaDistance}м: ${Math.round(rating)}`);
                return Math.round(rating);
            } else {
                console.log(`Не удалось извлечь числовое значение из строки: "${seaItem.Distance}"`);
            }
        } else {
            console.log(`Не найден элемент с "мор" в названии среди:`, distanceList.map(d => d.Name));
        }
    } else {
        console.log(`DistanceList пустой или отсутствует`);
    }

    // Fallback на цену, если не удалось найти расстояние до моря
    if (minPrice < 3700) return 900

    const min = 3700
    const max = 20000

    // нормализация от 0 до 1: дешёвые ближе к 0, дорогие ближе к 1
    const t = Math.min(1, Math.max(0, (minPrice - min) / (max - min)))

    // обратное масштабирование рейтинга
    const rating = 1500 - t * (1500 - 700)

    return Math.round(rating)
}

async function updateListingScores() {
    const listings = await prisma.listing.findMany({
        include: {
            statistics: true,
            aleanListingData: {
                include: {
                    DistanceList: true
                }
            },
            _count: {
                select: {
                    bookings: true,
                    reviews: true
                }
            }
        }
    })

    for (const listing of listings) {
        console.log(`\n=== Обрабатываем объект ID: ${listing.id}, sourceType: ${listing.sourceType} ===`);
        
        // Получаем DistanceList для алеановских объектов
        const distanceList = listing.sourceType === 'ALEAN' && listing.aleanListingData 
            ? listing.aleanListingData.DistanceList 
            : undefined;

        const freshnessBonus = calculateFreshnessBonus(
            listing.createdAt, 
            listing.minPrice || 0, 
            listing.sourceType,
            distanceList
        )

        console.log(`Итоговый freshnessBonus: ${freshnessBonus}`);

        let totalViews = 0
        let totalBookings = 0

        for (const stat of listing.statistics) {
            totalViews += stat.views
            totalBookings += stat.submits
        }

        const score = freshnessBonus + (listing._count.bookings * 200) + (totalViews);

        console.log(`Финальный score: ${score} (freshnessBonus: ${freshnessBonus} + bookings: ${listing._count.bookings * 200} + views: ${totalViews})`);

        await prisma.listing.update({
            where: { id: listing.id },
            data: { score },
        })
    }

    console.log('Все рейтинги успешно обновлены!')
}

updateListingScores()
