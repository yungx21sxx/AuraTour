import {prisma} from "~/server/service/prisma.service";
import {CacheUtils} from "~/server/utils/cache.utils";

export default defineEventHandler(async event => {
    const listingId = parseInt(event.context.params.listingId);
    CacheUtils.updateCache()
    return  prisma.listing.update({
        where: {
            id: listingId,
        },
        data: {
            validated: true,
        }
    })
})