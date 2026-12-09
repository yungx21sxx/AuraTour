import type { Prisma } from '~~/prisma/generated/client'
import { parseNumberOrNull } from './mapping'

interface IncomingImage {
  Url: string
  Index?: string | number | null
  Description?: string | null
}

export async function syncHotelImages(
  tx: Prisma.TransactionClient,
  hotelCID: string,
  relatedHotelCIDs: string[],
  images: IncomingImage[]
) {
  const existing = await tx.hotelImage.findMany({
    where: {
      hotelCID: {
        in: relatedHotelCIDs
      }
    },
    select: {
      id: true,
      Url: true
    }
  })
  const byUrl = new Map(existing.map(image => [image.Url, image]))
  const seen = new Set<string>()

  for (const image of images) {
    if (!image.Url || seen.has(image.Url))
      continue

    seen.add(image.Url)
    const current = byUrl.get(image.Url)
    const data = {
      Index: parseNumberOrNull(image.Index),
      Description: image.Description ?? null,
      pendingDelete: false,
      hotelCID
    }

    if (current) {
      await tx.hotelImage.update({
        where: { id: current.id },
        data
      })
      continue
    }

    await tx.hotelImage.create({
      data: {
        ...data,
        Url: image.Url,
        localUrl: null
      }
    })
  }

  const staleIds = existing
    .filter(image => !seen.has(image.Url))
    .map(image => image.id)

  if (!staleIds.length)
    return

  await tx.hotelImage.updateMany({
    where: {
      id: { in: staleIds }
    },
    data: { pendingDelete: true }
  })
}

export async function syncRoomImages(
  tx: Prisma.TransactionClient,
  roomCategoryId: number,
  images: IncomingImage[]
) {
  const existing = await tx.roomImage.findMany({
    where: { roomCategoryId },
    select: {
      id: true,
      Url: true
    }
  })
  const byUrl = new Map(existing.map(image => [image.Url, image]))
  const seen = new Set<string>()

  for (const image of images) {
    if (!image.Url || seen.has(image.Url))
      continue

    seen.add(image.Url)
    const current = byUrl.get(image.Url)
    const data = {
      Index: parseNumberOrNull(image.Index),
      Description: image.Description ?? null,
      pendingDelete: false
    }

    if (current) {
      await tx.roomImage.update({
        where: { id: current.id },
        data
      })
      continue
    }

    await tx.roomImage.create({
      data: {
        ...data,
        Url: image.Url,
        localUrl: null,
        roomCategoryId
      }
    })
  }

  const staleIds = existing
    .filter(image => !seen.has(image.Url))
    .map(image => image.id)

  if (!staleIds.length)
    return

  await tx.roomImage.updateMany({
    where: {
      id: { in: staleIds }
    },
    data: { pendingDelete: true }
  })
}
