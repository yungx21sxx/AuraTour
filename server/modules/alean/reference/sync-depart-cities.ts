import type { AleanCountryLink } from './depart-cities'
import { prisma } from '#server/db/prisma'
import { AleanRestService } from '../rest'

function dedupeCountries(links: AleanCountryLink[]) {
  const unique = new Map<string, AleanCountryLink>()

  for (const link of links) {
    unique.set(link.countryCid, link)
  }

  return [
    ...unique.values()
  ]
}

/** Загружает GetDepartCities в AleanDepartCity. Повторный запуск обновляет строки и удаляет города, которых больше нет в ответе. */
export async function syncDepartCities() {
  const service = new AleanRestService()
  const cities = await service.getDepartCities()

  if (cities.length === 0) {
    throw new Error('GetDepartCities вернул пустой список, справочник не изменён')
  }

  const seenCids = new Set(cities.map(city => city.cid))

  const removed = await prisma.$transaction(async (tx) => {
    for (const city of cities) {
      const occupied = await tx.aleanDepartCity.findUnique({
        where: { aleanId: city.aleanId }
      })

      if (occupied && occupied.cid !== city.cid) {
        await tx.aleanDepartCity.delete({
          where: { id: occupied.id }
        })
      }

      const saved = await tx.aleanDepartCity.upsert({
        where: { cid: city.cid },
        create: {
          aleanId: city.aleanId,
          cid: city.cid,
          name: city.name
        },
        update: {
          aleanId: city.aleanId,
          name: city.name
        }
      })

      await tx.aleanDepartCityCountry.deleteMany({
        where: { departCityId: saved.id }
      })

      const countries = [
        ...dedupeCountries(city.countryTo).map(country => ({
          departCityId: saved.id,
          direction: 'TO' as const,
          countryAleanId: country.countryAleanId,
          countryCid: country.countryCid,
          countryName: country.countryName
        })),
        ...dedupeCountries(city.countryFrom).map(country => ({
          departCityId: saved.id,
          direction: 'FROM' as const,
          countryAleanId: country.countryAleanId,
          countryCid: country.countryCid,
          countryName: country.countryName
        }))
      ]

      if (countries.length > 0) {
        await tx.aleanDepartCityCountry.createMany({ data: countries })
      }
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

  return {
    upserted: cities.length,
    removed
  }
}

const isDirectRun = process.argv[1]?.endsWith('sync-depart-cities.ts')

if (isDirectRun) {
  syncDepartCities()
    .then((result) => {
      console.log(
        `Города вылета: записано ${result.upserted}, удалено устаревших ${result.removed}`
      )
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error
        ? error.message
        : error)
      process.exitCode = 1
    })
    .finally(async () => {
      await prisma.$disconnect()
    })
}
