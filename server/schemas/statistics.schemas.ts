import { z } from 'zod';

export const statisticsDateRangeSchema = z
  .object({
    startDate: z
      .string()
      .refine((date) => !isNaN(Date.parse(date)), {
        message: 'Некорректная дата начала',
      })
      .optional(),
    endDate: z
      .string()
      .refine((date) => !isNaN(Date.parse(date)), {
        message: 'Некорректная дата окончания',
      })
      .optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        return start <= end;
      }
      return true;
    },
    {
      message: 'Дата начала должна быть раньше даты окончания',
    },
  );

export const metricsSchema = z.object({
  submits: z.number().nonnegative(),
  bookings: z.number().nonnegative(),
  whatsup: z.number().nonnegative(),
  revenue: z.number().nonnegative(),
});

export const listingTypeMetricsSchema = z.object({
  listingType: z.string(),
  metrics: metricsSchema,
});

export const cityStatisticsSchema = z.object({
  cityName: z.string(),
  metrics: metricsSchema,
  listingTypes: z.array(listingTypeMetricsSchema),
});

export const cityStatisticsResponseSchema = z.object({
  data: z.array(cityStatisticsSchema),
});
