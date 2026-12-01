-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "averageRating" REAL;

-- CreateTable
CREATE TABLE "AleanReview" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "authorName" TEXT NOT NULL,
    "reviewedAt" DATETIME NOT NULL,
    "serviceLiked" BOOLEAN NOT NULL,
    "text" TEXT NOT NULL,
    "listingId" INTEGER NOT NULL,
    CONSTRAINT "AleanReview_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AleanReview_listingId_idx" ON "AleanReview"("listingId");
