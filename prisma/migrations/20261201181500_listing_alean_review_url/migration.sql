-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "aleanReviewUrl" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Listing_aleanReviewUrl_key" ON "Listing"("aleanReviewUrl");
