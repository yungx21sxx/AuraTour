/*
  Warnings:

  - You are about to drop the column `amount` on the `AleanBookingPacket` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AleanBookingPacket" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "totalPrice" INTEGER NOT NULL,
    "nightsCount" INTEGER NOT NULL,
    "dailyPrice" INTEGER NOT NULL,
    "placingName" TEXT NOT NULL,
    "packetName" TEXT NOT NULL,
    "bookingId" INTEGER NOT NULL,
    CONSTRAINT "AleanBookingPacket_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AleanBookingPacket" ("bookingId", "dailyPrice", "id", "nightsCount", "packetName", "placingName", "totalPrice") SELECT "bookingId", "dailyPrice", "id", "nightsCount", "packetName", "placingName", "totalPrice" FROM "AleanBookingPacket";
DROP TABLE "AleanBookingPacket";
ALTER TABLE "new_AleanBookingPacket" RENAME TO "AleanBookingPacket";
CREATE UNIQUE INDEX "AleanBookingPacket_bookingId_key" ON "AleanBookingPacket"("bookingId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
