-- CreateTable
CREATE TABLE "AleanTourBooking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "uuid" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "listingId" INTEGER,
    "hotelCid" TEXT NOT NULL,
    "roomCategoryCid" TEXT NOT NULL,
    "departCityCid" TEXT NOT NULL,
    "tourCid" TEXT,
    "packageKey" TEXT NOT NULL,
    "searchToken" TEXT,
    "abodeLine" TEXT,
    "transportationLine" TEXT,
    "transferLine" TEXT,
    "transferId" TEXT,
    "checkIn" DATETIME NOT NULL,
    "checkOut" DATETIME NOT NULL,
    "adults" INTEGER NOT NULL,
    "childrenAges" JSONB NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "tourists" JSONB NOT NULL,
    "transferContact" JSONB,
    "personalDataConsent" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "AleanTourBooking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "AleanTourBooking_uuid_key" ON "AleanTourBooking"("uuid");
