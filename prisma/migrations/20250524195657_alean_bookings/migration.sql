-- CreateTable
CREATE TABLE "AleanBookingPacket" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "amount" INTEGER NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "nightsCount" INTEGER NOT NULL,
    "dailyPrice" INTEGER NOT NULL,
    "placingName" TEXT NOT NULL,
    "packetName" TEXT NOT NULL,
    "bookingId" INTEGER NOT NULL,
    CONSTRAINT "AleanBookingPacket_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "AleanBookingPacket_bookingId_key" ON "AleanBookingPacket"("bookingId");
