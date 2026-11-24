-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AleanTourBooking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "uuid" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "listingId" INTEGER,
    "userId" INTEGER,
    "orderBookNumber" TEXT,
    "packageKey" TEXT NOT NULL,
    "searchToken" TEXT,
    "abodeLine" TEXT,
    "transportationLine" TEXT,
    "hotelCid" TEXT NOT NULL,
    "hotelName" TEXT NOT NULL,
    "roomCategoryCid" TEXT NOT NULL,
    "roomName" TEXT NOT NULL,
    "departCityCid" TEXT NOT NULL,
    "departCityName" TEXT NOT NULL,
    "tourCid" TEXT,
    "tourName" TEXT,
    "packetName" TEXT NOT NULL,
    "placing" TEXT NOT NULL,
    "checkIn" DATETIME NOT NULL,
    "checkOut" DATETIME NOT NULL,
    "nights" INTEGER NOT NULL,
    "adults" INTEGER NOT NULL,
    "stayPrice" INTEGER NOT NULL,
    "flightPrice" INTEGER NOT NULL,
    "transferPrice" INTEGER NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "confirmRequired" BOOLEAN NOT NULL DEFAULT false,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "personalDataConsent" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "AleanTourBooking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AleanTourBooking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_AleanTourBooking" ("id", "uuid", "status", "createdAt", "updatedAt", "listingId", "orderBookNumber", "packageKey", "searchToken", "abodeLine", "transportationLine", "hotelCid", "hotelName", "roomCategoryCid", "roomName", "departCityCid", "departCityName", "tourCid", "tourName", "packetName", "placing", "checkIn", "checkOut", "nights", "adults", "stayPrice", "flightPrice", "transferPrice", "totalPrice", "confirmRequired", "contactEmail", "contactPhone", "personalDataConsent") SELECT "id", "uuid", "status", "createdAt", "updatedAt", "listingId", "orderBookNumber", "packageKey", "searchToken", "abodeLine", "transportationLine", "hotelCid", "hotelName", "roomCategoryCid", "roomName", "departCityCid", "departCityName", "tourCid", "tourName", "packetName", "placing", "checkIn", "checkOut", "nights", "adults", "stayPrice", "flightPrice", "transferPrice", "totalPrice", "confirmRequired", "contactEmail", "contactPhone", "personalDataConsent" FROM "AleanTourBooking";
DROP TABLE "AleanTourBooking";
ALTER TABLE "new_AleanTourBooking" RENAME TO "AleanTourBooking";
CREATE UNIQUE INDEX "AleanTourBooking_uuid_key" ON "AleanTourBooking"("uuid");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
