-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AleanTourBooking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "uuid" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NOT_CONFIRMED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "listingId" INTEGER,
    "userId" INTEGER,
    "aleanRoomId" INTEGER,
    "orderBookNumber" TEXT,
    "syncedWithAlean" BOOLEAN NOT NULL DEFAULT false,
    "aleanAutoAvoidDate" TEXT,
    "aleanInvoiceTotal" TEXT,
    "aleanCurrency" TEXT,
    "aleanPayDate" TEXT,
    "aleanInvoiceNumber" TEXT,
    "aleanInvoiceDate" TEXT,
    "aleanInvoiceStatus" TEXT,
    "aleanFullPayment" TEXT,
    "aleanPenalty" TEXT,
    "aleanCanAvoid" BOOLEAN,
    "aleanAvoidSum" TEXT,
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
    CONSTRAINT "AleanTourBooking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AleanTourBooking_aleanRoomId_fkey" FOREIGN KEY ("aleanRoomId") REFERENCES "RoomCategory" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_AleanTourBooking" ("abodeLine", "adults", "aleanAutoAvoidDate", "aleanAvoidSum", "aleanCanAvoid", "aleanCurrency", "aleanFullPayment", "aleanInvoiceDate", "aleanInvoiceNumber", "aleanInvoiceStatus", "aleanInvoiceTotal", "aleanPayDate", "aleanPenalty", "aleanRoomId", "checkIn", "checkOut", "confirmRequired", "contactEmail", "contactPhone", "createdAt", "departCityCid", "departCityName", "flightPrice", "hotelCid", "hotelName", "id", "listingId", "nights", "orderBookNumber", "packageKey", "packetName", "personalDataConsent", "placing", "roomCategoryCid", "roomName", "searchToken", "status", "stayPrice", "syncedWithAlean", "totalPrice", "tourCid", "tourName", "transferPrice", "transportationLine", "updatedAt", "userId", "uuid") SELECT "abodeLine", "adults", "aleanAutoAvoidDate", "aleanAvoidSum", "aleanCanAvoid", "aleanCurrency", "aleanFullPayment", "aleanInvoiceDate", "aleanInvoiceNumber", "aleanInvoiceStatus", "aleanInvoiceTotal", "aleanPayDate", "aleanPenalty", "aleanRoomId", "checkIn", "checkOut", "confirmRequired", "contactEmail", "contactPhone", "createdAt", "departCityCid", "departCityName", "flightPrice", "hotelCid", "hotelName", "id", "listingId", "nights", "orderBookNumber", "packageKey", "packetName", "personalDataConsent", "placing", "roomCategoryCid", "roomName", "searchToken", "status", "stayPrice", "syncedWithAlean", "totalPrice", "tourCid", "tourName", "transferPrice", "transportationLine", "updatedAt", "userId", "uuid" FROM "AleanTourBooking";
DROP TABLE "AleanTourBooking";
ALTER TABLE "new_AleanTourBooking" RENAME TO "AleanTourBooking";
CREATE UNIQUE INDEX "AleanTourBooking_uuid_key" ON "AleanTourBooking"("uuid");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
