import {prisma} from "#server/service/prisma.service";
import {AleanHotelDescription} from '#shared/types/response/alean.response';
import {PhotoResponse} from "#shared/types/response/listing.response";

export default defineEventHandler<AleanHotelDescription>(async (event) => {
    const cid = getRouterParam(event, 'CID');
    
    if (!cid) {
        throw createError({
            statusCode: 400,
            statusMessage: 'CID параметр обязателен',
        });
    }

    try {
        // Получаем данные отеля Алеана по CID
        const aleanListing = await prisma.listing.findUnique({
            where: {
                CID: cid,
            },
            include: {
                city: {
                    include: {
                        region: true,
                    },
                },
                type: true,
                manager: true,
                owner: true,
                amenities: {
                    include: {
                        amenity: true,
                    },
                },
                food: {
                    include: {
                        food: true,
                    },
                },
                infrastructure: {
                    include: {
                        infrastructure: true,
                    },
                },
                statistics: true,
                aleanListingData: {
                    include: {
                        MealList: true,
                        RoomCategoryList: {
                            include: {
                                RoomImageList: true,
                                pricePeriods: true,
                            },
                        },
                        HotelImageList: true,
                        DistanceList: true,
                    },
                },
            },
        });

        if (!aleanListing || !aleanListing.aleanListingData) {
            throw createError({
                statusCode: 404,
                statusMessage: 'Отель не найден',
            });
        }

        // Преобразуем данные в формат, соответствующий интерфейсу AleanHotelDescription
        const aleanData = aleanListing.aleanListingData;

        const mapPhoto = (photo: { id: number; Index: String; Url: string; Description?: string }) => ({
            id: photo.id,
            Index: photo.Index ? parseInt(photo.Index) : 0,
            Url: photo.Url,
            Description: photo.Description
        });

        const lowestRatedListing = await prisma.listing.findFirst({
            orderBy: {
                score: 'asc',
            },
        });

        const highestRatedListing = await prisma.listing.findFirst({
            orderBy: {
                score: 'desc',
            },
        });
        
        // Формируем объект ответа
        const response: AleanHotelDescription = {
            // Базовые идентификаторы из MainListingData
            score: aleanListing.score,
            highestScore: highestRatedListing.score,
            lowestScore: lowestRatedListing.score,

            id: aleanListing.id,
            createdAt: aleanListing.createdAt.toISOString(),
            CID: aleanListing.CID || '',
            isHotelType: true,
            
            // Статусы и источники из MainListingData
            validated: aleanListing.validated,
            sourceType: aleanListing.sourceType as "ALEAN" | "MANUAL",
            
            // География из MainListingData
            city: {
                id: aleanListing.city.id,
                name: aleanListing.city.name,
                slug: aleanListing.city.slug,
                region: {
                    id: aleanListing.city.region.id,
                    name: aleanListing.city.region.name,
                },
            },
            type: {
                id: aleanListing.type.id,
                name: aleanListing.type.name,
                value: aleanListing.type.value,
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
            manager: aleanListing.manager ? {
                id: aleanListing.manager.id,
                avatar: aleanListing.manager.avatar || '',
                name: aleanListing.manager.name,
                phone: aleanListing.manager.phone || undefined,
            } : undefined,
            
            // Связанные сущности из MainListingData
            amenities: aleanListing.amenities.map(a => a.amenity.name),
            food: aleanListing.food.map(f => f.food.name),
            infrastructure: aleanListing.infrastructure.map(i => i.infrastructure.name),
            owner: aleanListing.owner ? {
                id: aleanListing.owner.id,
                name: aleanListing.owner.name,
                phone: aleanListing.owner.phone || '',
            } : undefined,
            calculatedPrices: null, // Расчет цен не требуется для этого эндпоинта
            
            // Специфичные поля AleanHotelDescription
            HotelTypeCID: aleanData.HotelTypeCID,
            HotelTypeName: aleanData.HotelTypeName,
            HotelTypeShortName: aleanData.HotelTypeShortName,
            HotelCategoryCID: aleanData.HotelCategoryCID,
            HotelCategoryName: aleanData.HotelCategoryName,
            HotelName: aleanData.HotelName,
            HotelShortName: aleanData.HotelShortName,
            TownShortName: aleanData.TownShortName,
            TownName: aleanData.TownName,
            AreaName: aleanData.AreaName,
            RegionName: aleanData.RegionName,
            CountryName: aleanData.CountryName,
            Level: aleanData.Level,
            DescriptionHTML: aleanData.DescriptionHTML,
            Announcement: aleanData.Announcement,
            AdvantagesHTML: aleanData.AdvantagesHTML,
            QuantitySeats: aleanData.QuantitySeats,
            CheckInTime: aleanData.CheckInTime,
            CheckOutTime: aleanData.CheckOutTime,
            FirstLastService: aleanData.FirstLastService,
            BuiltYear: aleanData.BuiltYear,
            ReconstructionYear: aleanData.ReconstructionYear,
            PriceIncludes: aleanData.PriceIncludesHTML,
            ExtraCharged: aleanData.ExtraChargedHTML,
            SpecialRequirements: aleanData.SpecialRequirements,
            RequiredDocuments: aleanData.RequiredDocuments,
            AnimalsAllowed: aleanData.AnimalsAllowed,
            ChildrenCampCategory: aleanData.ChildrenCampCategory,
            Territory: aleanData.Territory,
            WaterSupply: aleanData.WaterSupply,
            HowToReach: aleanData.HowToReachHTML,
            Video: aleanData.VideoIFrame,
            MapUrl: aleanData.MapUrl,
            
            CoordinatesLatitude: aleanData.CoordinatesLatitude || aleanListing.latitude,
            CoordinatesLongitude: aleanData.CoordinatesLongitude || aleanListing.longitude,
            
            // Преобразуем связанные сущности
            DistanceList: aleanData.DistanceList.map(d => ({
                Name: d.Name,
                Distance: d.Distance,
            })),
            
            WorkPeriodName: aleanData.WorkPeriodName || '',
            WorkPeriodDescription: aleanData.WorkPeriodDescription || '',
            WorkPeriodDescriptionUrl: aleanData.WorkPeriodDescriptionUrl || '',
            
            RoomCategoryList: aleanData.RoomCategoryList.map(rc => ({
                id: rc.id,
                RoomCategoryShortName: rc.RoomCategoryShortName,
                RoomCategoryName: rc.RoomCategoryName,
                RoomCategoryDescription: rc.RoomCategoryDescription,
                RoomTypeCID: rc.RoomTypeCID,
                RoomTypeShortName: rc.RoomTypeShortName,
                RoomTypeName: rc.RoomTypeName,
                RoomCategoryCID: rc.RoomCategoryCID,
                Quantity: rc.Quantity,
                Building: rc.Building,
                RoomArea: rc.RoomArea,
                BaseSeatQuantity: rc.BaseSeatQuantity?.toString(),
                ExtSeatQuantity: rc.ExtSeatQuantity?.toString(),
                ExtSeatKind: rc.ExtSeatKind,
                View: rc.View,
                Announcement: rc.Announcement,
                Inactive: rc.Inactive,
                minPrice: rc.minPrice,
                
                InteriorList: rc.InteriorList as any,
                
                RoomImageList: rc.RoomImageList.map(mapPhoto).sort((a, b) => a.Index - b.Index),
                
                pricePeriods: rc.pricePeriods.map(pp => ({
                    id: pp.id,
                    startDate: pp.startDate,
                    endDate: pp.endDate,
                    price: pp.price,
                    roomCategoryCID: pp.roomCategoryCID,
                })),
            })).filter(room => !room.Inactive),
            
            MealList: aleanData.MealList.map(m => ({
                Period: m.Period,
                System: m.System,
                Kind: m.Kind,
                Description: m.Description,
            })),
            
            InfrastructureObjectList: aleanData.InfrastructureObjectList as string,
            
            HotelImageList: aleanData.HotelImageList.map(mapPhoto).sort((a, b) => a.Index - b.Index),
        };
        
        return response;
    } catch (error) {
        console.error('Ошибка при получении данных отеля Алеана:', error);
        throw createError({
            statusCode: 500,
            statusMessage: 'Ошибка сервера при получении данных отеля',
        });
    }
});