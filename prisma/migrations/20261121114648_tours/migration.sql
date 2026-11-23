-- CreateTable
CREATE TABLE "CityAleanResort" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cityId" INTEGER NOT NULL,
    "resortId" INTEGER NOT NULL,
    CONSTRAINT "CityAleanResort_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanDepartCity" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "aleanId" INTEGER NOT NULL,
    "cid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AleanDepartCityCountry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "departCityId" INTEGER NOT NULL,
    "direction" TEXT NOT NULL,
    "countryAleanId" INTEGER NOT NULL,
    "countryCid" TEXT NOT NULL,
    "countryName" TEXT,
    CONSTRAINT "AleanDepartCityCountry_departCityId_fkey" FOREIGN KEY ("departCityId") REFERENCES "AleanDepartCity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CityAleanResort_resortId_key" ON "CityAleanResort"("resortId");

-- CreateIndex
CREATE UNIQUE INDEX "AleanDepartCity_aleanId_key" ON "AleanDepartCity"("aleanId");

-- CreateIndex
CREATE UNIQUE INDEX "AleanDepartCity_cid_key" ON "AleanDepartCity"("cid");

-- CreateIndex
CREATE UNIQUE INDEX "AleanDepartCityCountry_departCityId_direction_countryCid_key" ON "AleanDepartCityCountry"("departCityId", "direction", "countryCid");
