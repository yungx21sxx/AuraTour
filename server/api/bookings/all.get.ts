import { prisma } from '#server/service/prisma.service'
import {Prisma} from "@prisma/client";

export default defineEventHandler(async (event) => {
    try {
        // Получение параметров запроса
        const {
            page = '1',
            pageSize = '10',
            cityId,
            managerId,
            status,
            sortBy = 'createdAt', //
        } = getQuery(event);

        const pageNumber = parseInt(page as string, 10);
        const pageSizeNumber = parseInt(pageSize as string, 10);
        const skip = (pageNumber - 1) * pageSizeNumber;
        const take = pageSizeNumber;

        // Формирование условий фильтрации
        const filters: any = {};

        if (managerId) {
            filters.managerId = parseInt(managerId as string, 10);
        }

        if (status) {
            filters.status = status;
        }

        if (cityId) {
            filters.listing = {
                cityId: parseInt(cityId as string, 10),
            };
        }


        // Определение поля для сортировки
        const validSortFields = ['createdAt', 'checkIn'];
        const sortField = validSortFields.includes(sortBy as string) ? (sortBy as string) : 'createdAt';

        // Получение общего количества записей
        const totalCount = await prisma.booking.count({
            where: filters,
        });

        // Получение списка бронирований с учётом пагинации, фильтров и сортировки
        const bookings = await prisma.booking.findMany({
            where: filters,
            skip,
            take,
            orderBy: {
                [sortField]: 'desc', // Сортировка по выбранному полю в порядке убывания
            },

            include: {
                aleanPaymentInfo: true,
                listing: {
                    include: {
                        city: true,
                        manualListingData: {
                            select: {
                                photos: {
                                    select: {
                                        urlMin: true
                                    }
                                }
                            }
                        },
                        aleanListingData: {
                            select: {
                                HotelImageList: true
                            }
                        }

                    },
                },
                user: {
                    select: {
                        id: true,
                        name: true,
                        surname: true,
                        email: true,
                        bonusPoints: true,
                        phone: true,
                    }
                },
                managedBy: {
                    select: {
                        name: true,
                        surname: true,
                        id: true,
                    }
                },
                room: {
                    select: {
                        name: true
                    }
                },
            },
        });

        const parsedBookings = bookings.map(booking => {
            const {listing, ...bookingData} = booking;
            
            // Безопасное получение фото
            let photo = undefined;
            try {
                if (listing?.manualListingData?.photos && listing.manualListingData.photos.length > 0) {
                    photo = listing.manualListingData.photos[0]?.urlMin;
                } else if (listing?.aleanListingData?.HotelImageList && listing.aleanListingData.HotelImageList.length > 0) {
                    photo = listing.aleanListingData.HotelImageList[0]?.Url;
                }
            } catch (photoError) {
                console.warn('Error getting photo for listing:', listing?.id, photoError);
            }
            
            return {
                ...bookingData,
                listing: {
                    CID: listing?.CID || null,
                    id: listing?.id || 0,
                    photo,
                    city: listing?.city?.name || 'Неизвестно',
                    address: listing?.address || '',
                    title: listing?.title || '',
                }
            }
        });

        const result = {
            totalCount,
            page: pageNumber,
            pageSize: take,
            bookings: parsedBookings,
        };
        
        return result;
    } catch (error) {
        console.error('Bookings API Error:', error);
        return {
            error: 'Ошибка сервера при получении бронирований',
        };
    }
});