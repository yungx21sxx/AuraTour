import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { prisma } from '#server/db/prisma'
import { parseTourPackageRooms } from '../hotel/rooms'
import { getAuthorizedAleanService } from '../session'

const MAX_HOTELS = 2
const DEPARTURE_TOWN_CID = 'moskva'
const BEGIN_DATE_FROM = '2027-01-10'
const BEGIN_DATE_TILL = '2027-01-12'

async function hotelCidsFromReport() {
  const reportPath = join(process.cwd(), 'reports', 'tour-match.json')
  const report = JSON.parse(await readFile(reportPath, 'utf8')) as {
    examples?: Array<{ hotelCid?: string, roomMatch?: string }>
  }
  const cids = report.examples?.flatMap(example =>
    example.roomMatch && example.roomMatch !== 'unique' && example.hotelCid
      ? [example.hotelCid]
      : []
  )

  return [
    ...new Set(cids ?? [])
  ].slice(0, MAX_HOTELS)
}

async function main() {
  const hotelCids = await hotelCidsFromReport()

  if (hotelCids.length === 0) {
    throw new Error('В reports/tour-match.json нет отелей с неоднозначным номером')
  }

  const { sessionId, aleanService } = await getAuthorizedAleanService()
  const hotels = []

  for (const hotelCid of hotelCids) {
    const catalogRooms = await prisma.roomCategory.findMany({
      where: { hotelCID: hotelCid },
      select: {
        id: true,
        RoomCategoryCID: true,
        RoomTypeName: true,
        RoomCategoryName: true
      }
    })
    const soapXml = await aleanService.getTourPackageReservationTable({
      sessionId,
      hotelCid,
      departureTownCid: DEPARTURE_TOWN_CID,
      beginDateFrom: BEGIN_DATE_FROM,
      beginDateTill: BEGIN_DATE_TILL,
      durationFrom: 7,
      durationTill: 10
    })
    const rooms = parseTourPackageRooms(soapXml)
    const matches = rooms.map((room) => {
      const catalog = catalogRooms.filter(item => item.RoomCategoryCID === room.roomCategoryCid)

      return {
        roomCategoryCid: room.roomCategoryCid,
        roomTypeName: room.roomTypeName,
        name: room.name,
        catalogMatch: catalog.length === 1
          ? 'unique'
          : catalog.length > 1
            ? 'ambiguous'
            : 'none',
        catalogRoomId: catalog.length === 1
          ? catalog[0]?.id
          : null
      }
    })

    hotels.push({
      hotelCid,
      catalogRooms: catalogRooms.length,
      soapRooms: rooms.length,
      uniqueCid: matches.filter(match => match.catalogMatch === 'unique').length,
      ambiguousCid: matches.filter(match => match.catalogMatch === 'ambiguous').length,
      missingCid: matches.filter(match => match.catalogMatch === 'none').length,
      rooms: matches
    })
  }

  const report = {
    generatedAt: new Date().toISOString(),
    departureTownCid: DEPARTURE_TOWN_CID,
    beginDateFrom: BEGIN_DATE_FROM,
    beginDateTill: BEGIN_DATE_TILL,
    hotels
  }
  const reportPath = join(process.cwd(), 'reports', 'soap-room-match.json')
  await mkdir(dirname(reportPath), { recursive: true })
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`)

  for (const hotel of hotels) {
    console.log(
      `${hotel.hotelCid}: SOAP-категорий ${hotel.soapRooms}, по CID unique/ambiguous/none ${hotel.uniqueCid}/${hotel.ambiguousCid}/${hotel.missingCid}`
    )
  }

  console.log(`Отчёт: ${reportPath}`)
}

// main()
//   .catch((error: unknown) => {
//     console.error(error instanceof Error ? error.message : error);
//     process.exitCode = 1;
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });
