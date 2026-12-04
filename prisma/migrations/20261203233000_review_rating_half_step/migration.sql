-- Оценка хранится как число от 0.5 до 5 с шагом 0.5.
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Review" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "source" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "userName" TEXT,
    "rating" REAL,
    "serviceLiked" BOOLEAN,
    "reviewedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "listingCheckIn" DATETIME,
    "listingCheckOut" DATETIME,
    "userId" INTEGER,
    "listingId" INTEGER NOT NULL,
    CONSTRAINT "Review_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "new_Review" (
    "id", "source", "text", "userName", "rating", "serviceLiked", "reviewedAt", "createdAt",
    "listingCheckIn", "listingCheckOut", "userId", "listingId"
)
SELECT
    "id", "source", "text", "userName", "rating", "serviceLiked", "reviewedAt", "createdAt",
    "listingCheckIn", "listingCheckOut", "userId", "listingId"
FROM "Review";

DROP TABLE "Review";
ALTER TABLE "new_Review" RENAME TO "Review";

CREATE INDEX "Review_listingId_source_idx" ON "Review"("listingId", "source");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
