import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function exportData() {
    try {
        // Create output directory if it doesn't exist
        const outputDir = path.join(process.cwd(), 'prisma-export');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir);
        }

        // Export all models in parallel
        const exportPromises = [
            exportModel('Region', prisma.region.findMany()),
            exportModel('City', prisma.city.findMany({
                include: {
                    region: true
                }
            })),
            exportModel('SeoPage', prisma.seoPage.findMany()),
            exportModel('ListingType', prisma.listingType.findMany()),
            exportModel('Amenity', prisma.amenity.findMany()),
            exportModel('ListingAmenity', prisma.listingAmenity.findMany()),
            exportModel('Infrastructure', prisma.infrastructure.findMany()),
            exportModel('Food', prisma.food.findMany()),
            exportModel('ListingFood', prisma.listingFood.findMany()),
            exportModel('ListingInfrastructure', prisma.listingInfrastructure.findMany()),
            exportModel('Listing', prisma.listing.findMany({
                include: {
                    city: true,
                    type: true,
                    manager: true,
                    owner: true,
                    coords: true,
                    flatProperties: true
                }
            })),
            exportModel('User', prisma.user.findMany({
                include: {
                    avatar: true
                }
            })),
            exportModel('ClosedDates', prisma.closedDates.findMany()),
            exportModel('Video', prisma.video.findMany()),
            exportModel('FlatProperties', prisma.flatProperties.findMany()),
            exportModel('ListingStatistic', prisma.listingStatistic.findMany()),
            exportModel('Coords', prisma.coords.findMany()),
            exportModel('Photo', prisma.photo.findMany()),
            exportModel('Room', prisma.room.findMany()),
            exportModel('RoomAmenity', prisma.roomAmenity.findMany()),
            exportModel('PricePeriod', prisma.pricePeriod.findMany()),
            exportModel('Booking', prisma.booking.findMany()),
            exportModel('EmailVerificationCode', prisma.emailVerificationCode.findMany()),
            exportModel('BonusTransaction', prisma.bonusTransaction.findMany()),
            exportModel('Review', prisma.review.findMany())
        ];

        await Promise.all(exportPromises);
        console.log('All data exported successfully!');
    } catch (error) {
        console.error('Error exporting data:', error);
    } finally {
        await prisma.$disconnect();
    }
}

async function exportModel(modelName: string, queryPromise: Promise<any>) {
    try {
        const data = await queryPromise;
        const outputPath = path.join(process.cwd(), 'prisma-export', `${modelName}.json`);

        fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf-8');
        console.log(`Exported ${modelName} (${data.length} records)`);
    } catch (error) {
        console.error(`Error exporting ${modelName}:`, error);
    }
}

// Run the export
exportData();