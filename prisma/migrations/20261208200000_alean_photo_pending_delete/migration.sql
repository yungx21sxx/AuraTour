-- AlterTable
ALTER TABLE "HotelImage" ADD COLUMN "pendingDelete" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "RoomImage" ADD COLUMN "pendingDelete" BOOLEAN NOT NULL DEFAULT false;
