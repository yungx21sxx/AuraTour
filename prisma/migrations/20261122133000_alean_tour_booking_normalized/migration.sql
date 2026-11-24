-- CreateTable
CREATE TABLE "AleanTourBookingChildAge" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "age" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    CONSTRAINT "AleanTourBookingChildAge_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "AleanTourBooking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanTourBookingTourist" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "touristKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "childAge" INTEGER,
    "position" INTEGER NOT NULL,
    "lastName" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT NOT NULL,
    "lastNameLat" TEXT NOT NULL,
    "firstNameLat" TEXT NOT NULL,
    "middleNameLat" TEXT NOT NULL,
    "birthday" DATETIME NOT NULL,
    "gender" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "documentNumber" TEXT NOT NULL,
    "documentIssuedAt" DATETIME NOT NULL,
    "documentCountry" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    CONSTRAINT "AleanTourBookingTourist_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "AleanTourBooking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanTourBookingFlight" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "flightKey" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "placeClass" TEXT,
    "withBaggage" BOOLEAN NOT NULL,
    "refundable" BOOLEAN NOT NULL,
    "backWithBaggage" BOOLEAN NOT NULL,
    "backRefundable" BOOLEAN NOT NULL,
    "baggagePlaces" INTEGER,
    "transportationLine" TEXT,
    CONSTRAINT "AleanTourBookingFlight_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "AleanTourBooking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanTourBookingFlightLeg" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "flightId" INTEGER NOT NULL,
    "direction" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "carrier" TEXT NOT NULL,
    "flightNumber" TEXT NOT NULL,
    "departureAirport" TEXT NOT NULL,
    "arrivalAirport" TEXT NOT NULL,
    "departureTime" TEXT NOT NULL,
    "arrivalTime" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    CONSTRAINT "AleanTourBookingFlightLeg_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "AleanTourBookingFlight" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanTourBookingFlightService" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "flightId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    CONSTRAINT "AleanTourBookingFlightService_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "AleanTourBookingFlight" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanTourBookingTransfer" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "transferKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "required" BOOLEAN NOT NULL,
    "line" TEXT NOT NULL,
    "forConnect" TEXT NOT NULL,
    "nameBoard" TEXT NOT NULL,
    CONSTRAINT "AleanTourBookingTransfer_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "AleanTourBooking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanTourBookingService" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "serviceKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "typeCid" TEXT NOT NULL,
    "typeName" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "isMeal" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "AleanTourBookingService_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "AleanTourBooking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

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
    CONSTRAINT "AleanTourBooking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_AleanTourBooking" ("abodeLine", "adults", "checkIn", "checkOut", "contactEmail", "contactPhone", "createdAt", "departCityCid", "hotelCid", "id", "listingId", "packageKey", "personalDataConsent", "roomCategoryCid", "searchToken", "status", "totalPrice", "tourCid", "transportationLine", "updatedAt", "uuid") SELECT "abodeLine", "adults", "checkIn", "checkOut", "contactEmail", "contactPhone", "createdAt", "departCityCid", "hotelCid", "id", "listingId", "packageKey", "personalDataConsent", "roomCategoryCid", "searchToken", "status", "totalPrice", "tourCid", "transportationLine", "updatedAt", "uuid" FROM "AleanTourBooking";
DROP TABLE "AleanTourBooking";
ALTER TABLE "new_AleanTourBooking" RENAME TO "AleanTourBooking";
CREATE UNIQUE INDEX "AleanTourBooking_uuid_key" ON "AleanTourBooking"("uuid");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "AleanTourBookingChildAge_bookingId_idx" ON "AleanTourBookingChildAge"("bookingId");

-- CreateIndex
CREATE INDEX "AleanTourBookingTourist_bookingId_idx" ON "AleanTourBookingTourist"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "AleanTourBookingFlight_bookingId_key" ON "AleanTourBookingFlight"("bookingId");

-- CreateIndex
CREATE INDEX "AleanTourBookingFlightLeg_flightId_idx" ON "AleanTourBookingFlightLeg"("flightId");

-- CreateIndex
CREATE INDEX "AleanTourBookingFlightService_flightId_idx" ON "AleanTourBookingFlightService"("flightId");

-- CreateIndex
CREATE UNIQUE INDEX "AleanTourBookingTransfer_bookingId_key" ON "AleanTourBookingTransfer"("bookingId");

-- CreateIndex
CREATE INDEX "AleanTourBookingService_bookingId_idx" ON "AleanTourBookingService"("bookingId");
