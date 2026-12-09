import type { Prisma } from '~~/prisma/generated/client'

import type { AleanHotelDescription, AleanHotelListItem } from '../rest'
import type { CityLookupItem, ListingTypeLookupItem } from './mapping'
import { prisma } from '#server/db/prisma'
import { appendListingPositions } from '#server/modules/listing/position-place'
import {
  buildResultItem,

  getCitySlugByAleanResortId,
  getListingTypeSlug,

  parseLevel,
  parseNumberOrNull,
  parseNumberOrZero
} from './mapping'

export async function createListing({
  hotel,
  hotelDescription,
  citiesBySlug,
  listingTypesByValue
}: {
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

  await prisma.$transaction(async (tx) => {
    const listing = await tx.listing.create({
      data: {
        CID: hotelMainData.CID,
        title: hotelMainData.HotelName,
        address: hotelMainData.Address || 'Не указан',
        latitude: parseNumberOrZero(Coordinates?.Latitude),
        longitude: parseNumberOrZero(Coordinates?.Longitude),
        hotelLevel: parseLevel(hotelMainData.Level),
        sourceType: 'ALEAN',
        validated: true,
        cityId: city.id,
        typeId: listingType.id,
        managerId: 1,
        freshnessOverrideStart: new Date(),
        score: 2000
      }
    })

    await appendListingPositions(listing.id, tx)

    await tx.aleanListingData.create({
      data: {
        listingId: listing.id,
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

    for (const image of HotelImageList ?? []) {
      await tx.hotelImage.create({
        data: {
          Url: image.Url,
          Index: parseNumberOrNull(image.Index),
          Description: image.Description,
          localUrl: null,
          pendingDelete: false,
          hotelCID: hotelMainData.CID
        }
      })
    }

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

    for (const distance of DistanceList ?? []) {
      await tx.distance.create({
        data: {
          Name: distance.Name,
          Distance: distance.Distance,
          hotelCID: hotelMainData.CID
        }
      })
    }

    for (const room of RoomCategoryList ?? []) {
      if (!room.RoomCategoryCID) {
        continue
      }

      const roomCategory = await tx.roomCategory.create({
        data: {
          RoomCategoryShortName: room.RoomCategoryShortName,
          RoomCategoryName: room.RoomCategoryName,
          RoomCategoryDescription: room.RoomCategoryDescription,
          RoomTypeCID: room.RoomTypeCID,
          RoomTypeShortName: room.RoomTypeShortName,
          RoomTypeName: room.RoomTypeName,
          RoomCategoryCID: room.RoomCategoryCID,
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
      })

      for (const image of room.RoomImageList ?? []) {
        await tx.roomImage.create({
          data: {
            Url: image.Url,
            Index: parseNumberOrNull(image.Index),
            Description: image.Description,
            localUrl: null,
            pendingDelete: false,
            roomCategoryId: roomCategory.id
          }
        })
      }
    }
  })

  return buildResultItem({
    catalogId: hotel.id,
    cid: hotelMainData.CID,
    title: hotelMainData.HotelName,
    cityName: city.name
  })
}
