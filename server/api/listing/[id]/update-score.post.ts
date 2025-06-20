import {prisma} from "#server/service/prisma.service";

export default defineEventHandler(async (event) => {
    const listingID = getRouterParam(event, 'id');
    const { score } = await readBody<{score: number}>(event, {strict: true});
    return prisma.listing.update({
        where: {
            id: parseInt(<string>listingID),
        },
        data: {
            score,
            fixScore: true
        }
    })
})