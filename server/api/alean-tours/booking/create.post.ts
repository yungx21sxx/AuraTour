import { createError, defineEventHandler, readBody, sendError } from 'h3'
import { v1 as uuidv1 } from 'uuid'
import { z } from 'zod'
import { prisma } from '#server/db/prisma'
import { telegramService } from '#server/modules/telegram'

const documentSchema = z
  .object({
    type: z.enum(['PASSPORT', 'FOREIGN_PASSPORT', 'BIRTH_CERTIFICATE']),
    number: z.string().min(1),
    issuedAt: z.string().min(1),
    country: z.string().min(1)
  })
  .superRefine((document, ctx) => {
    if (document.type !== 'BIRTH_CERTIFICATE') {
      return
    }

    if (!/^[IVX]{1,5}[А-Я]{2}\d{6}$/.test(document.number.replace(/[-\s]/g, ''))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Свидетельство: формат IVАА123456 (без дефиса)',
        path: ['number']
      })
    }
  })
  .transform(document =>
    document.type === 'BIRTH_CERTIFICATE'
      ? {
          ...document,
          number: document.number.replace(/[-\s]/g, '')
        }
      : document
  )

const touristSchema = z.object({
  touristId: z.string().min(1),
  kind: z.enum(['adult', 'child']),
  childAge: z.number().int().nullable(),
  lastName: z.string().min(1),
  firstName: z.string().min(1),
  middleName: z.string().nullable().optional().default(null),
  lastNameLat: z.string().min(1),
  firstNameLat: z.string().min(1),
  middleNameLat: z.string().nullable().optional().default(null),
  birthday: z.string().min(1),
  gender: z.enum(['MALE', 'FEMALE']),
  document: documentSchema,
  phone: z.string().min(1)
})

const flightLegSchema = z.object({
  date: z.string().min(1),
  carrier: z.string(),
  flightNumber: z.string().min(1),
  departureAirport: z.string(),
  arrivalAirport: z.string(),
  departureTime: z.string(),
  arrivalTime: z.string(),
  duration: z.string()
})

const serviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  typeCid: z.string(),
  typeName: z.string(),
  method: z.string()
})

const bodySchema = z.object({
  package: z.object({
    searchToken: z.string().nullable(),
    abodeLine: z.string().nullable(),
    transportationLine: z.string().nullable(),
    packageKey: z.string().min(1),
    hotelCid: z.string().min(1),
    hotelName: z.string(),
    roomCategoryCid: z.string().min(1),
    roomName: z.string(),
    departCityCid: z.string().min(1),
    departCityName: z.string(),
    tourCid: z.string().nullable(),
    tourName: z.string().nullable(),
    packetName: z.string(),
    placing: z.string(),
    checkIn: z.string().min(1),
    checkOut: z.string().min(1),
    nights: z.number().int().min(1),
    adults: z.number().int().min(1),
    childrenAges: z.array(z.number().int()),
    stayPrice: z.number().finite().nonnegative(),
    flightPrice: z.number().finite().nonnegative(),
    transferPrice: z.number().finite().nonnegative(),
    totalPrice: z.number().finite().nonnegative(),
    confirmRequired: z.boolean(),
    flight: z
      .object({
        id: z.string().min(1),
        price: z.number().finite().nonnegative(),
        placeClass: z.string().nullable(),
        withBaggage: z.boolean(),
        refundable: z.boolean(),
        backWithBaggage: z.boolean(),
        backRefundable: z.boolean(),
        baggagePlaces: z.number().int().nullable(),
        services: z.array(z.string()),
        outbound: flightLegSchema,
        inbound: flightLegSchema
      })
      .nullable(),
    transfer: z
      .object({
        id: z.string().min(1),
        name: z.string().min(1),
        price: z.number().finite().nonnegative(),
        required: z.boolean(),
        line: z.string(),
        forConnect: z.string().min(1),
        nameBoard: z.string().min(1),
        wishes: z.string().default('')
      })
      .nullable(),
    services: z.array(serviceSchema),
    mealServices: z.array(serviceSchema)
  }),
  tourists: z.array(touristSchema).min(1),
  contact: z.object({
    email: z.string().email(),
    phone: z.string().min(1)
  }),
  personalDataConsent: z.literal(true)
})

function parseLocalDate(value: string) {
  const date = new Date(`${value}T12:00:00`)

  if (Number.isNaN(date.getTime())) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректная дата' })
  }

  return date
}

export default defineEventHandler(async (event) => {
  try {
    const body = bodySchema.parse(await readBody(event))
    const checkIn = parseLocalDate(body.package.checkIn)
    const checkOut = parseLocalDate(body.package.checkOut)

    if (checkOut <= checkIn) {
      throw createError({ statusCode: 400, statusMessage: 'Дата выезда должна быть позже заезда' })
    }

    const listing = await prisma.listing.findFirst({
      where: { CID: body.package.hotelCid },
      select: { id: true, title: true, CID: true }
    })

    const aleanRoom = await prisma.roomCategory.findUnique({
      where: { RoomCategoryCID: body.package.roomCategoryCid },
      select: { id: true, RoomCategoryName: true, RoomCategoryShortName: true }
    })

    const pkg = body.package
    const flight = pkg.flight

    const booking = await prisma.aleanTourBooking.create({
      data: {
        uuid: uuidv1(),
        listingId: listing?.id ?? null,
        userId: event.context.user?.id ?? null,
        aleanRoomId: aleanRoom?.id ?? null,
        packageKey: pkg.packageKey,
        searchToken: pkg.searchToken,
        abodeLine: pkg.abodeLine,
        transportationLine: pkg.transportationLine,
        hotelCid: pkg.hotelCid,
        hotelName: pkg.hotelName || listing?.title || pkg.hotelCid,
        roomCategoryCid: pkg.roomCategoryCid,
        roomName:
          pkg.roomName
          || aleanRoom?.RoomCategoryName
          || aleanRoom?.RoomCategoryShortName
          || pkg.roomCategoryCid,
        departCityCid: pkg.departCityCid,
        departCityName: pkg.departCityName,
        tourCid: pkg.tourCid,
        tourName: pkg.tourName,
        packetName: pkg.packetName,
        placing: pkg.placing,
        checkIn,
        checkOut,
        nights: pkg.nights,
        adults: pkg.adults,
        stayPrice: Math.round(pkg.stayPrice),
        flightPrice: Math.round(pkg.flightPrice),
        transferPrice: Math.round(pkg.transferPrice),
        totalPrice: Math.round(pkg.totalPrice),
        confirmRequired: pkg.confirmRequired,
        contactEmail: body.contact.email,
        contactPhone: body.contact.phone,
        personalDataConsent: body.personalDataConsent,
        childAges: {
          create: pkg.childrenAges.map((age, position) => ({ age, position }))
        },
        tourists: {
          create: body.tourists.map((tourist, position) => ({
            touristKey: tourist.touristId,
            kind: tourist.kind === 'child'
              ? 'CHILD'
              : 'ADULT',
            childAge: tourist.childAge,
            position,
            lastName: tourist.lastName,
            firstName: tourist.firstName,
            middleName: tourist.middleName?.trim() || null,
            lastNameLat: tourist.lastNameLat,
            firstNameLat: tourist.firstNameLat,
            middleNameLat: tourist.middleNameLat?.trim() || null,
            birthday: parseLocalDate(tourist.birthday),
            gender: tourist.gender,
            documentType: tourist.document.type,
            documentNumber: tourist.document.number,
            documentIssuedAt: parseLocalDate(tourist.document.issuedAt),
            documentCountry: tourist.document.country,
            phone: tourist.phone || body.contact.phone
          }))
        },
        flight: flight
          ? {
              create: {
                flightKey: flight.id,
                price: Math.round(flight.price),
                placeClass: flight.placeClass,
                withBaggage: flight.withBaggage,
                refundable: flight.refundable,
                backWithBaggage: flight.backWithBaggage,
                backRefundable: flight.backRefundable,
                baggagePlaces: flight.baggagePlaces,
                transportationLine: pkg.transportationLine,
                legs: {
                  create: [
                    {
                      direction: 'OUTBOUND',
                      ...flight.outbound
                    },
                    {
                      direction: 'INBOUND',
                      ...flight.inbound
                    }
                  ]
                },
                services: {
                  create: flight.services.map(name => ({ name }))
                }
              }
            }
          : undefined,
        transfer: pkg.transfer
          ? {
              create: {
                transferKey: pkg.transfer.id,
                name: pkg.transfer.name,
                price: Math.round(pkg.transfer.price),
                required: pkg.transfer.required,
                line: pkg.transfer.line,
                forConnect: pkg.transfer.forConnect,
                nameBoard: pkg.transfer.nameBoard,
                wishes: pkg.transfer.wishes.trim()
              }
            }
          : undefined,
        services: {
          create: [
            ...pkg.services.map(service => ({
              serviceKey: service.id,
              name: service.name,
              typeCid: service.typeCid,
              typeName: service.typeName,
              method: service.method,
              isMeal: false
            })),
            ...pkg.mealServices.map(service => ({
              serviceKey: service.id,
              name: service.name,
              typeCid: service.typeCid,
              typeName: service.typeName,
              method: service.method,
              isMeal: true
            }))
          ]
        }
      },
      include: {
        flight: {
          include: { legs: true }
        },
        transfer: true,
        tourists: true
      }
    })

    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        telegramId: { not: null }
      },
      select: { telegramId: true }
    })
    const adminIds = admins
      .map(admin => admin.telegramId)
      .filter((id): id is number => id !== null)

    if (adminIds.length > 0) {
      const outbound = booking.flight?.legs.find(leg => leg.direction === 'OUTBOUND')
      const inbound = booking.flight?.legs.find(leg => leg.direction === 'INBOUND')

      await telegramService.notifyAleanTourBookingAdmins(adminIds, {
        hotelTitle: booking.hotelName,
        hotelCid: booking.hotelCid,
        roomName: booking.roomName,
        departCityName: booking.departCityName,
        checkIn: pkg.checkIn,
        checkOut: pkg.checkOut,
        adults: booking.adults,
        childrenAges: pkg.childrenAges,
        totalPrice: booking.totalPrice,
        contactEmail: booking.contactEmail,
        contactPhone: booking.contactPhone,
        flightOutbound: outbound
          ? {
              date: outbound.date,
              flightNumber: outbound.flightNumber,
              departureAirport: outbound.departureAirport,
              arrivalAirport: outbound.arrivalAirport,
              departureTime: outbound.departureTime,
              arrivalTime: outbound.arrivalTime
            }
          : null,
        flightInbound: inbound
          ? {
              date: inbound.date,
              flightNumber: inbound.flightNumber,
              departureAirport: inbound.departureAirport,
              arrivalAirport: inbound.arrivalAirport,
              departureTime: inbound.departureTime,
              arrivalTime: inbound.arrivalTime
            }
          : null,
        tourists: booking.tourists.map(tourist => ({
          kind: tourist.kind === 'CHILD'
            ? 'child'
            : 'adult',
          lastName: tourist.lastName,
          firstName: tourist.firstName,
          middleName: tourist.middleName
        })),
        transfer: booking.transfer
          ? {
              forConnect: booking.transfer.forConnect,
              nameBoard: booking.transfer.nameBoard,
              name: booking.transfer.name,
              wishes: booking.transfer.wishes
            }
          : null
      })
    }

    return {
      id: booking.id,
      uuid: booking.uuid
    }
  } catch (error) {
    console.error('Error in alean-tours booking create:', error)

    if (error instanceof z.ZodError) {
      return sendError(
        event,
        createError({
          statusCode: 400,
          statusMessage: 'Ошибка валидации',
          data: error.issues
        })
      )
    }

    const apiError = error as { statusCode?: number, statusMessage?: string }
    return sendError(
      event,
      createError({
        statusCode: apiError.statusCode || 500,
        statusMessage: apiError.statusMessage || 'Внутренняя ошибка сервера'
      })
    )
  }
})
