/*
  Warnings:

  - You are about to drop the column `amount` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - You are about to drop the column `dueDate` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - You are about to drop the column `isPaid` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - You are about to drop the column `paidAt` on the `AleanPaymentTicket` table. All the data in the column will be lost.
  - Added the required column `prepayAmount` to the `AleanPaymentTicket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `prepayDate` to the `AleanPaymentTicket` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AleanPaymentTicket" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "prepayDate" DATETIME NOT NULL,
    "prepayAmount" INTEGER NOT NULL,
    "mainPaymentDate" DATETIME,
    "mainPaymentAmount" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AleanPaymentTicket_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AleanPaymentTicket" ("bookingId", "createdAt", "id", "type") SELECT "bookingId", "createdAt", "id", "type" FROM "AleanPaymentTicket";
DROP TABLE "AleanPaymentTicket";
ALTER TABLE "new_AleanPaymentTicket" RENAME TO "AleanPaymentTicket";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
