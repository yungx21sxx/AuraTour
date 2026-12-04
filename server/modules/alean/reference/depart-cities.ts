export interface AleanCountryLink {
  countryAleanId: number
  countryCid: string
  countryName: string | null
}

export interface AleanDepartCityRecord {
  aleanId: number
  cid: string
  name: string
  countryTo: AleanCountryLink[]
  countryFrom: AleanCountryLink[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value
  }

  if (isRecord(value)) {
    return [value]
  }

  return []
}

function pick(record: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    const value = record[key]

    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }

  return undefined
}

function asIdString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim()
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }

  return null
}

function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value)
  }

  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Math.trunc(Number(value))
  }

  return null
}

function asText(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim()
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }

  return null
}

function collectRecords(raw: unknown, collectionKeys: string[]): Record<string, unknown>[] {
  if (Array.isArray(raw)) {
    return raw.filter(isRecord)
  }

  if (!isRecord(raw)) {
    return []
  }

  for (const key of collectionKeys) {
    const nested = raw[key]

    if (Array.isArray(nested)) {
      return nested.filter(isRecord)
    }

    if (isRecord(nested)) {
      const nestedRecords = collectRecords(nested, collectionKeys)

      if (nestedRecords.length > 0) {
        return nestedRecords
      }

      return [nested]
    }
  }

  return []
}

function readCountryLinks(city: Record<string, unknown>, keys: string[]): AleanCountryLink[] {
  const links: AleanCountryLink[] = []

  for (const key of keys) {
    for (const item of asArray(city[key])) {
      if (!isRecord(item)) {
        continue
      }

      const countryAleanId = asInt(pick(item, ['id', 'countryId', 'Id']))
      const countryCid = asIdString(pick(item, [
        'cid',
        'CID',
        'countryCID',
        'countryCid'
      ]))

      if (countryAleanId === null || !countryCid) {
        continue
      }

      links.push({
        countryAleanId,
        countryCid,
        countryName: asText(pick(item, [
          'name',
          'Name',
          'countryName',
          'CountryName'
        ]))
      })
    }
  }

  return links
}

/** Приводит JSON или XML-подобный ответ GetDepartCities к списку городов вылета. countryCid Абхазии в живом ответе — `abhaziya`, имени страны нет. */
export function normalizeDepartCities(raw: unknown): AleanDepartCityRecord[] {
  const records = collectRecords(raw, [
    'data',
    'city',
    'cities',
    'City',
    'getDepartCitiesResult',
    'GetDepartCitiesResult'
  ])

  const cities: AleanDepartCityRecord[] = []

  for (const record of records) {
    const aleanId = asInt(pick(record, ['id', 'Id']))
    const cid = asIdString(pick(record, ['cid', 'CID']))
    const name = asText(pick(record, ['name', 'Name']))

    if (aleanId === null || !cid || !name) {
      continue
    }

    cities.push({
      aleanId,
      cid,
      name,
      countryTo: readCountryLinks(record, ['countryTo', 'CountryTo', 'countriesTo']),
      countryFrom: readCountryLinks(record, ['countryFrom', 'CountryFrom', 'countriesFrom'])
    })
  }

  if (cities.length === 0) {
    const hint = isRecord(raw)
      ? Object.keys(raw).join(', ')
      : typeof raw
    throw new Error(`GetDepartCities не разобран. Ключи ответа: ${hint}`)
  }

  return cities
}
