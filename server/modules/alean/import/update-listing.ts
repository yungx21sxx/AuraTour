import type { Prisma } from '~~/prisma/generated/client'

import type { AleanHotelDescription, AleanHotelListItem } from '../rest'
import type { CityLookupItem, ExistingAleanListingItem, ListingTypeLookupItem } from './mapping'
import { prisma } from '#server/db/prisma'
import { movePublishedCityPosition } from '#server/modules/listing/position-place'
import {
  buildResultItem,

  getCitySlugByAleanResortId,
  getListingTypeSlug,

  parseLevel,
  parseNumberOrNull,
  parseNumberOrZero
} from './mapping'
import { unlinkAleanPhoto } from './photos'
import { syncHotelImages, syncRoomImages } from './sync-images'

export async function updateExistingListing({
  existingListing,
  hotel,
  hotelDescription,
  citiesBySlug,
  listingTypesByValue
}: {
  existingListing: ExistingAleanListingItem
  hotel: AleanHotelListItem
  hotelDescription: AleanHotelDescription
  citiesBySlug: Map<string, CityLookupItem>
  listingTypesByValue: Map<string, ListingTypeLookupItem>
}) {
  const citySlug = getCitySlugByAleanResortId(hotel.resortId)
  const city = citySlug
    ? citiesBySlug.get(citySlug)
    : null

  if (!city) {
    throw new Error(`Не найден город для resortId=${hotel.resortId}`)
  }

  const listingTypeSlug = getListingTypeSlug(hotelDescription.HotelTypeName)
  const listingType = listingTypesByValue.get(listingTypeSlug)

  if (!listingType) {
    throw new Error(`Не найден тип объекта для "${hotelDescription.HotelTypeName}"`)
  }

  const previousCID = existingListing.aleanListingData?.CID ?? existingListing.CID

  if (!previousCID) {
    throw new Error(`У объекта ${existingListing.id} отсутствует CID`)
  }

  const {
    Coordinates,
    DistanceList,
    WorkPeriod,
    RoomCategoryList,
    MealList,
    InfrastructureObjectList,
    HotelImageList,
    ServiceList: _serviceList,
    EntertainmentServiceList: _entertainmentServiceList,
    SportServiceList: _sportServiceList,
    MedicalService: _medicalService,
    SPAServiceList: _spaServiceList,
    BeachList: _beachList,
    ForChildren: _forChildren,
    ConferenceCapabilities: _conferenceCapabilities,
    GroupHotelList: _groupHotelList,
    ...hotelMainData
  } = hotelDescription

  const relatedHotelCIDs
    = previousCID === hotelMainData.CID
      ? [hotelMainData.CID]
      : [previousCID, hotelMainData.CID]
  const removedRoomPhotoUrls: string[] = []

  await prisma.$transaction(async (tx) => {
    const currentListing = await tx.listing.findUnique({
      where: { id: existingListing.id },
      select: { cityId: true }
    })
    const existingRoomCategories = await tx.roomCategory.findMany({
      where: {
        hotelCID: {
          in: relatedHotelCIDs
        }
      },
      select: {
        id: true,
        RoomCategoryCID: true
      }
    })

    const existingRoomCategoryIdsByCID = new Map(
      existingRoomCategories
        .filter((room): room is { id: number, RoomCategoryCID: string } => !!room.RoomCategoryCID)
        .map(room => [room.RoomCategoryCID, room.id] as const)
    )

    const existingRoomCategoryCIDs = new Set(
      existingRoomCategories
        .map(room => room.RoomCategoryCID)
        .filter((cid): cid is string => !!cid)
    )

    await tx.listing.update({
      where: {
        id: existingListing.id
      },
      data: {
        CID: hotelMainData.CID,
        title: hotelMainData.HotelName,
        address: hotelMainData.Address || 'Не указан',
        latitude: parseNumberOrZero(Coordinates?.Latitude),
        longitude: parseNumberOrZero(Coordinates?.Longitude),
        hotelLevel: parseLevel(hotelMainData.Level),
        cityId: city.id,
        typeId: listingType.id
      }
    })

    await tx.aleanListingData.update({
      where: {
        listingId: existingListing.id
      },
      data: {
        CatalogID: hotel.id,
        CID: hotelMainData.CID,
        HotelTypeCID: hotelMainData.HotelTypeCID,
        HotelTypeName: hotelMainData.HotelTypeName,
        HotelTypeShortName: hotelMainData.HotelTypeShortName,
        HotelCategoryCID: hotelMainData.HotelCategoryCID,
        HotelCategoryName: hotelMainData.HotelCategoryName,
        HotelName: hotelMainData.HotelName,
        HotelShortName: hotelMainData.HotelShortName,
        TownShortName: hotelMainData.TownShortName,
        TownName: hotelMainData.TownName,
        AreaName: hotelMainData.AreaName,
        RegionName: hotelMainData.RegionName,
        CountryName: hotelMainData.CountryName,
        Address: hotelMainData.Address,
        Level: hotelMainData.Level,
        DescriptionHTML: hotelMainData.Description,
        Announcement: hotelMainData.Announcement,
        AdvantagesHTML: hotelMainData.Advantages,
        QuantitySeats: hotelMainData.QuantitySeats,
        CheckInTime: hotelMainData.CheckInTime,
        CheckOutTime: hotelMainData.CheckOutTime,
        FirstLastService: hotelMainData.FirstLastService,
        BuiltYear: hotelMainData.BuiltYear,
        ReconstructionYear: hotelMainData.ReconstructionYear,
        PriceIncludesHTML: hotelMainData.PriceIncludes,
        ExtraChargedHTML: hotelMainData.ExtraCharged,
        SpecialRequirements: hotelMainData.SpecialRequirements,
        RequiredDocuments: hotelMainData.RequiredDocuments,
        AnimalsAllowed: hotelMainData.AnimalsAllowed,
        ChildrenCampCategory: hotelMainData.ChildrenCampCategory,
        Territory: hotelMainData.Territory,
        WaterSupply: hotelMainData.WaterSupply,
        HowToReachHTML: hotelMainData.HowToReach,
        VideoIFrame: hotelMainData.Video,
        MapUrl: hotelMainData.MapUrl,
        CoordinatesLatitude: Coordinates
          ? parseNumberOrZero(Coordinates.Latitude)
          : null,
        CoordinatesLongitude: Coordinates
          ? parseNumberOrZero(Coordinates.Longitude)
          : null,
        CoordinatesMaxZoom: Coordinates?.MaxZoom ?? null,
        WorkPeriodName: WorkPeriod?.Name,
        WorkPeriodDescription: WorkPeriod?.Description,
        WorkPeriodDescriptionUrl: WorkPeriod?.DescriptionUrl,
        InfrastructureObjectList: (InfrastructureObjectList
          ?? []) as unknown as Prisma.InputJsonValue
      }
    })

    await syncHotelImages(
      tx,
      hotelMainData.CID,
      relatedHotelCIDs,
      HotelImageList ?? []
    )

    await tx.meal.deleteMany({
      where: {
        hotelCID: {
          in: relatedHotelCIDs
        }
      }
    })

    for (const meal of MealList ?? []) {
      await tx.meal.create({
        data: {
          Period: meal.Period,
          System: meal.System,
          Kind: meal.Kind,
          Description: meal.Description,
          hotelCID: hotelMainData.CID
        }
      })
    }

    await tx.distance.deleteMany({
      where: {
        hotelCID: {
          in: relatedHotelCIDs
        }
      }
    })

    for (const distance of DistanceList ?? []) {
      await tx.distance.create({
        data: {
          Name: distance.Name,
          Distance: distance.Distance,
          hotelCID: hotelMainData.CID
        }
      })
    }

    const apiRoomCategoryCIDs = new Set(
      (RoomCategoryList ?? [])
        .map(room => room.RoomCategoryCID)
        .filter((cid): cid is string => !!cid)
    )

    for (const room of RoomCategoryList ?? []) {
      if (!room.RoomCategoryCID) {
        continue
      }

      const roomPayload = {
        RoomCategoryShortName: room.RoomCategoryShortName,
        RoomCategoryName: room.RoomCategoryName,
        RoomCategoryDescription: room.RoomCategoryDescription,
        RoomTypeCID: room.RoomTypeCID,
        RoomTypeShortName: room.RoomTypeShortName,
        RoomTypeName: room.RoomTypeName,
        Quantity: room.Quantity,
        Building: room.Building,
        RoomArea: room.RoomArea,
        BaseSeatQuantity: parseNumberOrNull(room.BaseSeatQuantity),
        ExtSeatQuantity: parseNumberOrNull(room.ExtSeatQuantity),
        ExtSeatKind: room.ExtSeatKind,
        View: room.View,
        Announcement: room.Announcement,
        Inactive:
          typeof room.Inactive === 'string'
            ? room.Inactive === 'true'
            : room.Inactive || false,
        InteriorList: (room.InteriorList ?? []) as unknown as Prisma.InputJsonValue,
        hotelCID: hotelMainData.CID
      }

      const existingRoomCategoryId = existingRoomCategoryIdsByCID.get(room.RoomCategoryCID)
      const roomCategory = existingRoomCategoryId
        ? await tx.roomCategory.update({
            where: {
              RoomCategoryCID: room.RoomCategoryCID
            },
            data: roomPayload
          })
        : await tx.roomCategory.create({
            data: {
              ...roomPayload,
              RoomCategoryCID: room.RoomCategoryCID
            }
          })

      await syncRoomImages(tx, roomCategory.id, room.RoomImageList ?? [])
    }

    for (const existingRoomCategoryCID of existingRoomCategoryCIDs) {
      if (!apiRoomCategoryCIDs.has(existingRoomCategoryCID)) {
        const doomedPhotos = await tx.roomImage.findMany({
          where: {
            roomCategory: {
              RoomCategoryCID: existingRoomCategoryCID
            }
          },
          select: { localUrl: true }
        })

        for (const photo of doomedPhotos) {
          if (photo.localUrl)
            removedRoomPhotoUrls.push(photo.localUrl)
        }

        await tx.roomCategory.delete({
          where: {
            RoomCategoryCID: existingRoomCategoryCID
          }
        })
      }
    }

    if (!RoomCategoryList?.length) {
      const doomedPhotos = await tx.roomImage.findMany({
        where: {
          roomCategory: {
            hotelCID: {
              in: relatedHotelCIDs
            }
          }
        },
        select: { localUrl: true }
      })

      for (const photo of doomedPhotos) {
        if (photo.localUrl)
          removedRoomPhotoUrls.push(photo.localUrl)
      }

      await tx.roomCategory.deleteMany({
        where: {
          hotelCID: {
            in: relatedHotelCIDs
          }
        }
      })
    }

    if (currentListing && currentListing.cityId !== city.id)
      await movePublishedCityPosition(tx, existingListing.id, currentListing.cityId)
  })

  for (const localUrl of removedRoomPhotoUrls) {
    try {
      await unlinkAleanPhoto(localUrl)
    } catch (error) {
      console.error('Не удалось удалить файл фото номера', localUrl, error)
    }
  }

  return buildResultItem({
    catalogId: hotel.id,
    cid: hotelMainData.CID,
    title: hotelMainData.HotelName,
    cityName: city.name
  })
}
