import { PrismaClient } from '@prisma/client'
import { subDays, differenceInDays } from 'date-fns'
import fs from "fs";
const prisma = new PrismaClient()


async function migrate() {
    await prisma.listing.updateMany({
        where: {
            createdAt: {
                gte: new Date('2025-04-02'),
            },
        },
        data: {
            freshnessOverrideStart: new Date('2025-04-02T00:00:00.000Z'),
        },
    });
}

function calculateFreshnessBonus(createdAt: Date): number {
    const now = new Date('2025-04-03T00:00:00.000Z')
    const daysOld = differenceInDays(now, createdAt)
    if (daysOld > 14) return 0
    return Math.round(1000 * Math.pow(0.95, daysOld))
}

async function updateListingScores() {
    const listings = await prisma.listing.findMany({
        include: {
            statistics: true,
            _count: {
                select: {
                    bookings: true,
                    reviews: true
                }
            }
        }
    })

    for (const listing of listings) {
        const freshnessBonus = calculateFreshnessBonus(listing.freshnessOverrideStart ?? listing.createdAt)

        let totalViews = 0
        let totalBookings = 0

        for (const stat of listing.statistics) {
            totalViews += stat.views
            totalBookings += stat.submits
        }

        const score = freshnessBonus + (listing._count.bookings * 100) + (listing._count.reviews * 60) + (totalViews * 0.5);

        await prisma.listing.update({
            where: { id: listing.id },
            data: { score },
        })
    }

    console.log('Все рейтинги успешно обновлены!')
}

// updateListingScores()

// migrate()

function toMoscowDateStringFromTimestamp(timestampStr: string): string {
    const timestamp = Number(timestampStr);
    const date = new Date(timestamp);

    // Переводим в московское время
    const utc = date.getTime() + date.getTimezoneOffset() * 60 * 1000;
    const moscowTime = new Date(utc + 3 * 60 * 60 * 1000);

    // Возвращаем только дату в формате YYYY-MM-DD
    return moscowTime.toISOString().split("T")[0];
}

function toMoscowDateString(date: Date): Date {
    // Москва UTC+3
    const utc = date.getTime() + date.getTimezoneOffset() * 60 * 1000;
    const moscow = new Date(utc + 3 * 60 * 60 * 1000);

    const year = moscow.getFullYear();
    const month = String(moscow.getMonth() + 1).padStart(2, '0');
    const day = String(moscow.getDate()).padStart(2, '0');

    return new Date(`${year}-${month}-${day}`);
}

// console.log(toMoscowDateString(new Date('2025-06-22T21:00:00.000Z')));
// console.log(new Date('2025-06-23T00:00:00.000Z').toLocaleDateString('ru-RU'))

async function migrateDates() {
    const bookings = await prisma.booking.findMany({
        orderBy: {
            id: 'desc'
        }
    });

    // fs.writeFileSync('bookings.json', JSON.stringify(bookings, null, 2), 'utf-8');
    for (const booking of bookings) {
        await prisma.booking.update({
            where: {
                id: booking.id
            },
            data: {
                checkIn: toMoscowDateString(new Date(booking.checkIn)),
                checkOut: toMoscowDateString(new Date(booking.checkOut))
            }
        })
    }
}

// migrateDates()


const listings = await prisma.listing.findMany({
    include: {
        aleanListingData: {
            include: {
                RoomCategoryList: {
                    include: {
                        pricePeriods: true
                    }
                }
            },
        },
        manualListingData: {
            include: {
                rooms: {
                    include: {
                        pricePeriods: true
                    }
                }
            }
        }
    }
});
const infrastructure = new Set<string>();
for (const listing of listings) {


    if (listing?.aleanListingData?.InfrastructureObjectList) {
        listing.aleanListingData.InfrastructureObjectList.map(i => {
            infrastructure.add(i.Name);
        });
    }

    if (listing.aleanListingData && listing.aleanListingData.RoomCategoryList.length > 0) {
        const allMinPrices = listing.aleanListingData.RoomCategoryList.map(i => i.minPrice);
        const minPrice = Math.min(...allMinPrices.filter(i => i !== null));
        await prisma.listing.update({
            where: {
                id: listing.id
            },
            data: {
                minPrice
            }
        })
    }
    if (listing.manualListingData && listing.manualListingData.rooms.length > 0) {
        const allMinPrices = listing.manualListingData.rooms.map(i => i.minPrice);
        const minPrice = Math.min(...allMinPrices.filter(i => i !== null));
        await prisma.listing.update({
            where: {
                id: listing.id
            },
            data: {
                minPrice
            }
        })
    }
}


console.log(infrastructure)