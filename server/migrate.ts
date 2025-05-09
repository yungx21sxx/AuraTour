import { PrismaClient } from '@prisma/client'
import { subDays, differenceInDays } from 'date-fns'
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

updateListingScores()

// migrate()