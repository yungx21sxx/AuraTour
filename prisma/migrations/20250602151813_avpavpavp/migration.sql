/*
  Warnings:

  - Added the required column `mainPaymentAmount` to the `AleanPaymentInfo` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AleanPaymentInfo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "prepayDate" DATETIME NOT NULL,
    "mainPaymentDate" DATETIME NOT NULL,
    "mainPaymentAmount" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentStatus" TEXT NOT NULL,
    CONSTRAINT "AleanPaymentInfo_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AleanPaymentInfo" ("bookingId", "createdAt", "id", "mainPaymentDate", "paymentStatus", "prepayDate") SELECT "bookingId", "createdAt", "id", "mainPaymentDate", "paymentStatus", "prepayDate" FROM "AleanPaymentInfo";
DROP TABLE "AleanPaymentInfo";
ALTER TABLE "new_AleanPaymentInfo" RENAME TO "AleanPaymentInfo";
CREATE UNIQUE INDEX "AleanPaymentInfo_bookingId_key" ON "AleanPaymentInfo"("bookingId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
