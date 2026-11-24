-- AlterTable
ALTER TABLE "User" ADD COLUMN "patronymic" TEXT;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "userPatronymic" TEXT;

-- AlterTable
ALTER TABLE "Guest" ADD COLUMN "patronymic" TEXT;
