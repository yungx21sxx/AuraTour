import { decode } from 'html-entities';
import { z } from 'zod';
import { formatLocalDate, parseLocalDate } from '#shared/booking/stayQuery';
import { getAuthorizedAleanService } from '#server/modules/alean/session';

const TOUR_CID = 'abhaziya_turpaket';

const bodySchema = z.object({
  departCityCid: z.string().trim().min(1),
  checkIn: z.string().trim().min(1),
  checkOut: z.string().trim().min(1),
});

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function collectDepartureDates(soapXml: string): string[] {
  const encoded = soapXml.match(/<return[^>]*>([\s\S]*?)<\/return>/)?.[1] ?? '';
  const inner = decode(encoded);
  const days = [...inner.matchAll(/DepartureDate="([^"]+)"/g)].map((match) => {
    const parsed = parseLocalDate(match[1]);
    return parsed ? formatLocalDate(parsed) : null;
  });

  return [...new Set(days.filter((day): day is string => day !== null))].sort();
}

export default defineEventHandler(async (event) => {
  const parsed = bodySchema.safeParse(await readBody(event));

  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректные даты вылета' });
  }

  const checkIn = parseLocalDate(parsed.data.checkIn);
  const checkOut = parseLocalDate(parsed.data.checkOut);

  if (!checkIn || !checkOut || checkOut.getTime() <= checkIn.getTime()) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректные даты вылета' });
  }

  const { aleanService, sessionId } = await getAuthorizedAleanService();

  let xml: string;
  try {
    xml = await aleanService.getTransportationTimetable({
      sessionId,
      tourCids: [TOUR_CID],
      departureBeginDate: formatLocalDate(addDays(checkIn, -10)),
      departureEndDate: formatLocalDate(addDays(checkOut, 10)),
      departureTownCid: parsed.data.departCityCid,
      transportTypeCid: 'samolet',
      tripDetail: false,
    });
  } catch (error) {
    console.error('GetTransportationTimetable failed', error);
    throw createError({ statusCode: 502, statusMessage: 'Не удалось получить даты вылета' });
  }

  const searchedDay = formatLocalDate(checkIn);
  const dates = collectDepartureDates(xml).filter((day) => day !== searchedDay);

  return { dates };
});
