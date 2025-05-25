/*
  Warnings:

  - You are about to drop the column `mainPaymentAmount` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - You are about to drop the column `mainPaymentDate` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - You are about to drop the column `prepayAmount` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - You are about to drop the column `prepayDate` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - Added the required column `amount` to the `AleanPaymentTicket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `dueDate` to the `AleanPaymentTicket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `AleanPaymentTicket` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "aleanBookingStatus" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AleanPaymentTicket" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "amount" INTEGER NOT NULL,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AleanPaymentTicket_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AleanPaymentTicket" ("bookingId", "createdAt", "id") SELECT "bookingId", "createdAt", "id" FROM "AleanPaymentTicket";
DROP TABLE "AleanPaymentTicket";
ALTER TABLE "new_AleanPaymentTicket" RENAME TO "AleanPaymentTicket";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
