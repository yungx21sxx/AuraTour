/*
  Warnings:

  - You are about to drop the `AleanPaymentTicket` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `aleanBookingStatus` on the `Booking` table. All the data in the column will be lost.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "AleanPaymentTicket";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "AleanPaymentInfo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "prepayDate" DATETIME NOT NULL,
    "mainPaymentDate" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentStatus" TEXT NOT NULL,
    CONSTRAINT "AleanPaymentInfo_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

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
    "isUserCreated" BOOLEAN NOT NULL DEFAULT false,
    "uuid" TEXT NOT NULL,
    "bonusApplied" BOOLEAN,
    "bonusAppliedCount" INTEGER,
    "isLandlordCreated" BOOLEAN NOT NULL DEFAULT false,
    "sourceType" TEXT NOT NULL DEFAULT 'MANUAL',
    "totalPriceWithBonus" INTEGER,
    "prepayWithBonus" INTEGER,
    "checkIn" DATETIME NOT NULL,
    "checkOut" DATETIME NOT NULL,
    "adults" INTEGER NOT NULL,
    "childrens" INTEGER NOT NULL,
    "childrenAges" JSONB,
    "comment" TEXT,
    "transfer" BOOLEAN NOT NULL,
    "transferComment" TEXT,
    "nightsCount" INTEGER NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "prepay" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isAdminCreated" BOOLEAN NOT NULL DEFAULT false,
    "roomId" INTEGER,
    "aleanRoomId" INTEGER,
    "listingId" INTEGER NOT NULL,
    "userId" INTEGER,
    "managerId" INTEGER,
    CONSTRAINT "Booking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_aleanRoomId_fkey" FOREIGN KEY ("aleanRoomId") REFERENCES "RoomCategory" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("adults", "aleanRoomId", "bonusApplied", "bonusAppliedCount", "checkIn", "checkOut", "childrenAges", "childrens", "comment", "createdAt", "id", "isAdminCreated", "isLandlordCreated", "isUserCreated", "listingId", "managerId", "nightsCount", "prepay", "prepayWithBonus", "roomId", "sourceType", "status", "totalPrice", "totalPriceWithBonus", "transfer", "transferComment", "userEmail", "userId", "userName", "userPhone", "userSurname", "uuid") SELECT "adults", "aleanRoomId", "bonusApplied", "bonusAppliedCount", "checkIn", "checkOut", "childrenAges", "childrens", "comment", "createdAt", "id", "isAdminCreated", "isLandlordCreated", "isUserCreated", "listingId", "managerId", "nightsCount", "prepay", "prepayWithBonus", "roomId", "sourceType", "status", "totalPrice", "totalPriceWithBonus", "transfer", "transferComment", "userEmail", "userId", "userName", "userPhone", "userSurname", "uuid" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE UNIQUE INDEX "Booking_uuid_key" ON "Booking"("uuid");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "AleanPaymentInfo_bookingId_key" ON "AleanPaymentInfo"("bookingId");
