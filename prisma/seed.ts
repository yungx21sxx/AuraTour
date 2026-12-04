import { resolve } from 'node:path'

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { citiesSlugsCompareWithAleanResortIDs } from './alean/city-resorts.ts'
import { PrismaClient } from './generated/client.ts'

export const abhaziyaDepartCitiesWithFlights = [
  { cid: 'adler', name: 'Адлер' },
  { cid: 'ekaterinburg', name: 'Екатеринбург' },
  { cid: 'kazan\'', name: 'Казань' },
  { cid: 'moskva', name: 'Москва' },
  { cid: 'novosibirsk', name: 'Новосибирск' },
  { cid: 'sankt-peterburg', name: 'Санкт-Петербург' },
  { cid: 'suhum', name: 'Сухум' },
  { cid: 'ufa', name: 'Уфа' },
  { cid: 'krasnoyarsk', name: 'Красноярск' },
  { cid: 'perm\'', name: 'Пермь' },
  { cid: 'chelyabinsk', name: 'Челябинск' },
  { cid: 'mineral\'nye_vody', name: 'Минеральные Воды' },
  { cid: 'tbilisi', name: 'Тбилиси' },
  { cid: 'samara', name: 'Самара' },
  { cid: 'saratov', name: 'Саратов' },
  { cid: 'tyumen\'', name: 'Тюмень' },
  { cid: 'surgut_(hmao)', name: 'Сургут' },
  { cid: 'nizhnii_novgorod', name: 'Нижний Новгород' },
  { cid: 'erevan', name: 'Ереван' },
  { cid: 'kirov', name: 'Киров' },
  { cid: 'yaroslavl\'', name: 'Ярославль' },
  { cid: 'omsk', name: 'Омск' },
  { cid: 'novyi_urengoi_(yanao)', name: 'Новый Уренгой' },
  { cid: 'orenburg', name: 'Оренбург' },
  { cid: 'penza', name: 'Пенза' },
  { cid: 'ul\'yanovsk', name: 'Ульяновск' },
  { cid: 'cheboksary', name: 'Чебоксары' },
  { cid: 'ivanovo', name: 'Иваново' },
  { cid: 'nizhnevartovsk_(hmao)', name: 'Нижневартовск' }
]

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: `file:${resolve(process.cwd(), 'prisma/dev.db')}`
  })
})

const ABKHAZIA_COUNTRY_ID = 5

/** Пишет в базу города вылета и id курортов Алеан для городов каталога. Сеть не вызывает. */
export async function seedAleanReference() {
  const departCities = abhaziyaDepartCitiesWithFlights
  const seenCids = new Set(departCities.map(city => city.cid))

  const removedDepartCities = await prisma.$transaction(async (tx) => {
    for (const [index, city] of departCities.entries()) {
      const aleanId = index + 1
      const occupied = await tx.aleanDepartCity.findUnique({
        where: { aleanId }
      })

      if (occupied && occupied.cid !== city.cid) {
        await tx.aleanDepartCity.delete({
          where: { id: occupied.id }
        })
      }

      const saved = await tx.aleanDepartCity.upsert({
        where: { cid: city.cid },
        create: {
          aleanId,
          cid: city.cid,
          name: city.name
        },
        update: {
          aleanId,
          name: city.name
        }
      })

      await tx.aleanDepartCityCountry.deleteMany({
        where: { departCityId: saved.id }
      })

      await tx.aleanDepartCityCountry.create({
        data: {
          departCityId: saved.id,
          direction: 'TO',
          countryAleanId: ABKHAZIA_COUNTRY_ID,
          countryCid: 'abhaziya',
          countryName: null
        }
      })
    }

    const stale = await tx.aleanDepartCity.findMany({
      where: {
        cid: {
          notIn: [...seenCids]
        }
      },
      select: { id: true }
    })

    if (stale.length > 0) {
      await tx.aleanDepartCity.deleteMany({
        where: {
          id: {
            in: stale.map(city => city.id)
          }
        }
      })
    }

    return stale.length
  })

  const resortRows: Array<{ cityId: number, resortId: number }> = []

  for (const [slug, resortIds] of Object.entries(citiesSlugsCompareWithAleanResortIDs)) {
    const city = await prisma.city.findUnique({
      where: { slug }
    })

    if (!city) {
      throw new Error(`В каталоге нет города со slug ${slug}`)
    }

    for (const resortId of resortIds) {
      resortRows.push({ cityId: city.id, resortId })
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.cityAleanResort.deleteMany()
    await tx.cityAleanResort.createMany({ data: resortRows })
  })

  return {
    departCities: departCities.length,
    removedDepartCities,
    resorts: resortRows.length
  }
}

try {
  const result = await seedAleanReference()
  console.log(
    `Города вылета: ${result.departCities}, удалено устаревших ${result.removedDepartCities}, курортов на городах: ${result.resorts}`
  )
} catch (error: unknown) {
  console.error(error instanceof Error
    ? error.message
    : error)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
