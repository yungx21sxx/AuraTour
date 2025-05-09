-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "freshnessOverrideStart" DATETIME;
ALTER TABLE "Booking" ADD COLUMN "score" INTEGER DEFAULT 0;
