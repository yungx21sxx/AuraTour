import process from 'node:process'
import { prisma } from '#server/db/prisma'

async function main() {
  const listings = await prisma.listing.findMany({
    where: { validated: true },
    orderBy: [
      { score: 'desc' },
      { id: 'asc' }
    ],
    select: {
      id: true,
      cityId: true
    }
  })

  const cityCounters = new Map<number, number>()

  await prisma.$transaction(async (transaction) => {
    await transaction.listing.updateMany({
      data: {
        catalogPosition: null,
        cityPosition: null
      }
    })

    for (const [index, listing] of listings.entries()) {
      const cityPosition = (cityCounters.get(listing.cityId) ?? 0) + 1
      cityCounters.set(listing.cityId, cityPosition)

      await transaction.listing.update({
        where: { id: listing.id },
        data: {
          catalogPosition: index + 1,
          cityPosition
        }
      })
    }
  })

  console.log(`Позиции проставлены для опубликованных объектов: ${listings.length}`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
