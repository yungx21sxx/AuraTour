import { prisma } from "#server/service/prisma.service";

export default defineEventHandler(async (event) => {
    const listingId = getRouterParam(event, 'id');
    const { score } = await readBody<{ score: number }>(event, { strict: true });

    try {
        // Получаем listing, чтобы узнать его город
        const listing = await prisma.listing.findUnique({
            where: { id: parseInt(<string>listingId) },
        })

        if (!listing || !listing.cityId) {
            throw new Error("Listing not found or citySlug is missing");
        }

        // Позиция в общем каталоге
        const globalCount = await prisma.listing.count({
            where: {
                score: {
                    gt: score,
                },
            },
        })

        const globalPosition = globalCount + 1

        // Позиция в пределах города
        const cityCount = await prisma.listing.count({
            where: {
                cityId: listing.cityId,
                score: {
                    gt: score,
                },
            },
        })

        const cityPosition = cityCount + 1

        return {
            globalPosition,
            cityPosition,
        }
    } catch (error) {
        console.error('Error calculating position:', error)
        return createError({
            statusCode: 500,
            statusMessage: 'Error calculating position',
        })
    }
})