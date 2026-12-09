import type { AleanHotelDescription, ContentTreeType } from '#shared/types/response/alean.response'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

function isContentTreeTypeArray(value: unknown): value is ContentTreeType[] {
  return (
    Array.isArray(value)
    && value.every(
      item =>
        item
        && typeof item === 'object'
        && 'Name' in item
        && typeof item.Name === 'string'
        && (!('ContentList' in item) || item.ContentList == null || Array.isArray(item.ContentList))
    )
  )
}

export default defineEventHandler(async (event): Promise<AleanHotelDescription> => {
  const cid = getRouterParam(event, 'CID')

  if (!cid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'CID параметр обязателен'
    })
  }

  try {
    // Получаем данные отеля Алеана по CID
    const aleanListing = await prisma.listing.findUnique({
      where: {
        CID: cid
      },
      include: {
        city: {
          include: {
            region: true
          }
        },
        type: true,
        manager: true,
        owner: true,
        amenities: {
          include: {
            amenity: true
          }
        },
        food: {
          include: {
            food: true
          }
        },
        infrastructure: {
          include: {
            infrastructure: true
          }
        },
        statistics: true,
        aleanListingData: {
          include: {
            MealList: true,
            RoomCategoryList: {
              include: {
                RoomImageList: true
              }
            },
            HotelImageList: true,
            DistanceList: true
          }
        },
        _count: {
          select: {
            reviews: true
          }
        }
      }
    })

    if (!aleanListing || !aleanListing.aleanListingData) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Отель не найден'
      })
    }

    // Преобразуем данные в формат, соответствующий интерфейсу AleanHotelDescription
    const aleanData = aleanListing.aleanListingData

    const mapPhoto = (photo: {
      id: number
      Index: number | null
      Url: string
      localUrl?: string | null
      Description: string | null
    }) => ({
      id: photo.id,
      Index: photo.Index ?? 0,
      Url: aleanPhotoUrl(photo),
      Description: photo.Description ?? undefined
    })

    const lowestRatedListing = await prisma.listing.findFirst({
      orderBy: {
        score: 'asc'
      }
    })

    const highestRatedListing = await prisma.listing.findFirst({
      orderBy: {
        score: 'desc'
      }
    })

    // Формируем объект ответа
    const response: AleanHotelDescription = {
      // Базовые идентификаторы из MainListingData
      score: aleanListing.score,
      highestScore: highestRatedListing?.score ?? 0,
      lowestScore: lowestRatedListing?.score ?? 0,

      id: aleanListing.id,
      createdAt: aleanListing.createdAt.toISOString(),
      CID: aleanListing.CID || '',
      isHotelType: true,

      // Статусы и источники из MainListingData
      validated: aleanListing.validated,
      sourceType: aleanListing.sourceType as 'ALEAN' | 'MANUAL',

      // География из MainListingData
      city: {
        id: aleanListing.city.id,
        name: aleanListing.city.name,
        slug: aleanListing.city.slug,
        region: {
          id: aleanListing.city.region.id,
          name: aleanListing.city.region.name
        }
      },
      type: {
        id: aleanListing.type.id,
        name: aleanListing.type.name,
        value: aleanListing.type.value
      },
      seaDistance: aleanListing.seaDistance,
      address: aleanListing.address,

      // Для карточек из MainListingData
      title: aleanListing.title,
      minPrice: aleanListing.minPrice || 0,
      hotelLevel: aleanListing.hotelLevel,

      // Пространственные данные из MainListingData
      longitude: aleanListing.longitude,
      latitude: aleanListing.latitude,

      // Владельцы и менеджеры из MainListingData
      manager: aleanListing.manager
        ? {
            id: aleanListing.manager.id,
            avatar: aleanListing.manager.avatar ?? null,
            name: aleanListing.manager.name,
            phone: aleanListing.manager.phone ?? null,
            maxMessengerLink: aleanListing.manager.maxMessengerLink ?? null,
            telegram: aleanListing.manager.telegram ?? null
          }
        : undefined,

      // Связанные сущности из MainListingData
      amenities: aleanListing.amenities.map(a => a.amenity.name),
      food: aleanListing.food.map(f => f.food.name),
      infrastructure: aleanListing.infrastructure.map(i => i.infrastructure.name),
      owner: aleanListing.owner
        ? {
            id: aleanListing.owner.id,
            name: aleanListing.owner.name,
            phone: aleanListing.owner.phone || ''
          }
        : undefined,
      calculatedPrices: null, // Расчет цен не требуется для этого эндпоинта

      // Специфичные поля AleanHotelDescription
      HotelTypeCID: aleanData.HotelTypeCID,
      HotelTypeName: aleanData.HotelTypeName,
      HotelTypeShortName: aleanData.HotelTypeShortName,
      HotelCategoryCID: aleanData.HotelCategoryCID ?? undefined,
      HotelCategoryName: aleanData.HotelCategoryName ?? undefined,
      HotelName: aleanData.HotelName,
      HotelShortName: aleanData.HotelShortName,
      TownShortName: aleanData.TownShortName,
      TownName: aleanData.TownName,
      AreaName: aleanData.AreaName ?? undefined,
      RegionName: aleanData.RegionName ?? undefined,
      CountryName: aleanData.CountryName,
      Level: aleanData.Level ?? undefined,
      DescriptionHTML: aleanData.DescriptionHTML ?? undefined,
      Announcement: aleanData.Announcement ?? undefined,
      AdvantagesHTML: aleanData.AdvantagesHTML ?? undefined,
      QuantitySeats: aleanData.QuantitySeats ?? undefined,
      CheckInTime: aleanData.CheckInTime ?? undefined,
      CheckOutTime: aleanData.CheckOutTime ?? undefined,
      FirstLastService: aleanData.FirstLastService ?? undefined,
      BuiltYear: aleanData.BuiltYear ?? undefined,
      ReconstructionYear: aleanData.ReconstructionYear ?? undefined,
      PriceIncludes: aleanData.PriceIncludesHTML ?? undefined,
      ExtraCharged: aleanData.ExtraChargedHTML ?? undefined,
      SpecialRequirements: aleanData.SpecialRequirements ?? undefined,
      RequiredDocuments: aleanData.RequiredDocuments ?? undefined,
      AnimalsAllowed: aleanData.AnimalsAllowed ?? undefined,
      ChildrenCampCategory: aleanData.ChildrenCampCategory ?? undefined,
      Territory: aleanData.Territory ?? undefined,
      WaterSupply: aleanData.WaterSupply ?? undefined,
      HowToReach: aleanData.HowToReachHTML ?? undefined,
      Video: aleanData.VideoIFrame ?? undefined,
      MapUrl: aleanData.MapUrl ?? undefined,

      CoordinatesLatitude: aleanData.CoordinatesLatitude || aleanListing.latitude,
      CoordinatesLongitude: aleanData.CoordinatesLongitude || aleanListing.longitude,

      // Преобразуем связанные сущности
      DistanceList: aleanData.DistanceList.map(d => ({
        Name: d.Name,
        Distance: d.Distance
      })),

      WorkPeriodName: aleanData.WorkPeriodName || '',
      WorkPeriodDescription: aleanData.WorkPeriodDescription || '',
      WorkPeriodDescriptionUrl: aleanData.WorkPeriodDescriptionUrl || '',

      RoomCategoryList: aleanData.RoomCategoryList.map(rc => ({
        id: rc.id,
        RoomCategoryShortName: rc.RoomCategoryShortName,
        RoomCategoryName: rc.RoomCategoryName ?? undefined,
        RoomCategoryDescription: rc.RoomCategoryDescription ?? undefined,
        RoomTypeCID: rc.RoomTypeCID ?? undefined,
        RoomTypeShortName: rc.RoomTypeShortName,
        RoomTypeName: rc.RoomTypeName ?? undefined,
        RoomCategoryCID: rc.RoomCategoryCID ?? undefined,
        Quantity: rc.Quantity ?? undefined,
        Building: rc.Building ?? undefined,
        RoomArea: rc.RoomArea ?? undefined,
        BaseSeatQuantity: rc.BaseSeatQuantity?.toString(),
        ExtSeatQuantity: rc.ExtSeatQuantity?.toString(),
        ExtSeatKind: rc.ExtSeatKind ?? undefined,
        View: rc.View ?? undefined,
        Announcement: rc.Announcement ?? undefined,
        Inactive: rc.Inactive ?? undefined,
        minPrice: rc.minPrice,
        InteriorList: isContentTreeTypeArray(rc.InteriorList)
          ? rc.InteriorList
          : undefined,
        RoomImageList: rc.RoomImageList.map(mapPhoto).sort((a, b) => a.Index - b.Index)
      })).filter(room => !room.Inactive),

      MealList: aleanData.MealList.map(m => ({
        Period: m.Period ?? undefined,
        System: m.System ?? undefined,
        Kind: m.Kind ?? undefined,
        Description: m.Description ?? undefined
      })),

      InfrastructureObjectList: isContentTreeTypeArray(aleanData.InfrastructureObjectList)
        ? aleanData.InfrastructureObjectList
        : undefined,

      HotelImageList: aleanData.HotelImageList.map(mapPhoto).sort((a, b) => a.Index - b.Index),
      averageRating: aleanListing.averageRating,
      reviewCount: aleanListing._count.reviews
    }

    return response
  } catch (error) {
    console.error('Ошибка при получении данных отеля Алеана:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Ошибка сервера при получении данных отеля'
    })
  }
})
