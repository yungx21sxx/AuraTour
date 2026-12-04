import { z } from 'zod'

const childrenAgesSchema = z.array(z.number().int().min(0))

const tourSearchFields = {
  checkIn: z.string().trim().min(1),
  checkOut: z.string().trim().min(1),
  departCityCid: z.string().trim().min(1),
  adults: z.number().int().positive(),
  childrenAges: childrenAgesSchema
}

const filtersSchema = z.object({
  priceFrom: z.number().nullable().default(null),
  priceTo: z.number().nullable().default(null),
  amenitiesId: z.array(z.number().int()).default([]),
  foodsId: z.array(z.number().int()).default([]),
  housingTypesId: z.array(z.number().int()).default([]),
  minRoomCount: z.number().int().nullable().default(null),
  infrastructureId: z.array(z.number().int()).default([]),
  listingTypes: z.array(z.enum(['ALEAN', 'MANUAL'])).default([])
})

export const aleanTourCatalogBodySchema = z.object({
  booking: z.object({
    citySlug: z
      .string()
      .trim()
      .nullable()
      .transform(value => (value || null)),
    ...tourSearchFields
  }),
  filters: filtersSchema,
  sortBy: z.enum([
    'increase',
    'decrease',
    'popularity',
    'sea-distance',
    'early',
    'last'
  ]),
  managerId: z.number().int().positive().nullable().default(null)
})

export const aleanTourFiltersBodySchema = z.object({
  cityId: z.number().int().positive().nullable(),
  ...tourSearchFields
})
