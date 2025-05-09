/*
  Warnings:

  - You are about to drop the column `freshnessOverrideStart` on the `Booking` table. All the data in the column will be lost.
  - You are about to drop the column `score` on the `Booking` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "freshnessOverrideStart" DATETIME;
ALTER TABLE "Listing" ADD COLUMN "score" INTEGER DEFAULT 0;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "status" TEXT NOT NULL,
    "userName" TEXT NOT NULL,
    "userSurname" TEXT NOT NULL,
    "userPhone" TEXT NOT NULL,
    "userEmail" TEXT,
    "uuid" TEXT NOT NULL,
    "bonusApplied" BOOLEAN,
    "bonusAppliedCount" INTEGER,
    "isLandlordCreated" BOOLEAN NOT NULL DEFAULT false,
    "totalPriceWithBonus" INTEGER,
    "prepayWithBonus" INTEGER,
    "checkIn" DATETIME NOT NULL,
    "checkOut" DATETIME NOT NULL,
    "adults" INTEGER NOT NULL,
    "childrens" INTEGER NOT NULL,
    "comment" TEXT,
    "transfer" BOOLEAN NOT NULL,
    "transferComment" TEXT,
    "daysCount" INTEGER NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "prepay" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isAdminCreated" BOOLEAN NOT NULL DEFAULT false,
    "roomId" INTEGER,
    "listingId" INTEGER NOT NULL,
    "userId" INTEGER,
    "managerId" INTEGER,
    CONSTRAINT "Booking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("adults", "bonusApplied", "bonusAppliedCount", "checkIn", "checkOut", "childrens", "comment", "createdAt", "daysCount", "id", "isAdminCreated", "isLandlordCreated", "listingId", "managerId", "prepay", "prepayWithBonus", "roomId", "status", "totalPrice", "totalPriceWithBonus", "transfer", "transferComment", "userEmail", "userId", "userName", "userPhone", "userSurname", "uuid") SELECT "adults", "bonusApplied", "bonusAppliedCount", "checkIn", "checkOut", "childrens", "comment", "createdAt", "daysCount", "id", "isAdminCreated", "isLandlordCreated", "listingId", "managerId", "prepay", "prepayWithBonus", "roomId", "status", "totalPrice", "totalPriceWithBonus", "transfer", "transferComment", "userEmail", "userId", "userName", "userPhone", "userSurname", "uuid" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE UNIQUE INDEX "Booking_uuid_key" ON "Booking"("uuid");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
