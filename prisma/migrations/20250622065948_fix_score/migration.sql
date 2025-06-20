-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Listing" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CID" TEXT,
    "validated" BOOLEAN NOT NULL DEFAULT true,
    "sourceType" TEXT NOT NULL DEFAULT 'MANUAL',
    "cityId" INTEGER NOT NULL,
    "typeId" INTEGER NOT NULL,
    "seaDistance" INTEGER,
    "address" TEXT NOT NULL DEFAULT 'Не указан',
    "title" TEXT NOT NULL,
    "minPrice" INTEGER,
    "hotelLevel" INTEGER,
    "longitude" REAL NOT NULL,
    "latitude" REAL NOT NULL,
    "managerId" INTEGER,
    "ownerId" INTEGER,
    "score" REAL NOT NULL DEFAULT 0,
    "fixScore" BOOLEAN NOT NULL DEFAULT false,
    "freshnessOverrideStart" DATETIME,
    "note" TEXT,
    CONSTRAINT "Listing_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Listing_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "ListingType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Listing_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Listing_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Listing" ("CID", "address", "cityId", "createdAt", "freshnessOverrideStart", "hotelLevel", "id", "latitude", "longitude", "managerId", "minPrice", "note", "ownerId", "score", "seaDistance", "sourceType", "title", "typeId", "validated") SELECT "CID", "address", "cityId", "createdAt", "freshnessOverrideStart", "hotelLevel", "id", "latitude", "longitude", "managerId", "minPrice", "note", "ownerId", "score", "seaDistance", "sourceType", "title", "typeId", "validated" FROM "Listing";
DROP TABLE "Listing";
ALTER TABLE "new_Listing" RENAME TO "Listing";
CREATE UNIQUE INDEX "Listing_CID_key" ON "Listing"("CID");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
