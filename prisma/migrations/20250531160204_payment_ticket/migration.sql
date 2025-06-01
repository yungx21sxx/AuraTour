-- CreateTable
CREATE TABLE "AleanPaymentTicket" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "prepayDate" DATETIME NOT NULL,
    "prepayAmount" INTEGER NOT NULL,
    "mainPaymentDate" DATETIME,
    "mainPaymentAmount" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AleanPaymentTicket_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
