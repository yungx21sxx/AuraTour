UPDATE "AleanTourBooking"
SET "status" = 'NOT_CONFIRMED'
WHERE "status" IN ('PENDING', 'PROCESSING', 'CONFIRMED');

ALTER TABLE "AleanTourBooking" ADD COLUMN "syncedWithAlean" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanAutoAvoidDate" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanInvoiceTotal" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanCurrency" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanPayDate" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanInvoiceNumber" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanInvoiceDate" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanInvoiceStatus" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanFullPayment" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanPenalty" TEXT;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanCanAvoid" BOOLEAN;
ALTER TABLE "AleanTourBooking" ADD COLUMN "aleanAvoidSum" TEXT;
