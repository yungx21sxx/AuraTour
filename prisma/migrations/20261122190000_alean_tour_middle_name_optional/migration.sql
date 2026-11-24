-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AleanTourBookingTourist" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bookingId" INTEGER NOT NULL,
    "touristKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "childAge" INTEGER,
    "position" INTEGER NOT NULL,
    "lastName" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastNameLat" TEXT NOT NULL,
    "firstNameLat" TEXT NOT NULL,
    "middleNameLat" TEXT,
    "birthday" DATETIME NOT NULL,
    "gender" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "documentNumber" TEXT NOT NULL,
    "documentIssuedAt" DATETIME NOT NULL,
    "documentCountry" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    CONSTRAINT "AleanTourBookingTourist_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "AleanTourBooking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AleanTourBookingTourist" ("id", "bookingId", "touristKey", "kind", "childAge", "position", "lastName", "firstName", "middleName", "lastNameLat", "firstNameLat", "middleNameLat", "birthday", "gender", "documentType", "documentNumber", "documentIssuedAt", "documentCountry", "phone") SELECT "id", "bookingId", "touristKey", "kind", "childAge", "position", "lastName", "firstName", NULLIF("middleName", ''), "lastNameLat", "firstNameLat", NULLIF("middleNameLat", ''), "birthday", "gender", "documentType", "documentNumber", "documentIssuedAt", "documentCountry", "phone" FROM "AleanTourBookingTourist";
DROP TABLE "AleanTourBookingTourist";
ALTER TABLE "new_AleanTourBookingTourist" RENAME TO "AleanTourBookingTourist";
CREATE INDEX "AleanTourBookingTourist_bookingId_idx" ON "AleanTourBookingTourist"("bookingId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
