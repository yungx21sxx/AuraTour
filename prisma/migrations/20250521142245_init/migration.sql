-- CreateTable
CREATE TABLE "Region" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "City" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "regionId" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,
    CONSTRAINT "City_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SeoPage" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "path" TEXT NOT NULL,
    "photoUrl" TEXT NOT NULL DEFAULT '/seo/listing-type.jpg',
    "smallTitle" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "lastModified" DATETIME NOT NULL,
    "priority" REAL NOT NULL DEFAULT 0.8,
    "changefreq" TEXT NOT NULL DEFAULT 'monthly',
    "isIndexable" BOOLEAN NOT NULL DEFAULT true,
    "cityId" INTEGER,
    "listingTypeId" INTEGER,
    CONSTRAINT "SeoPage_listingTypeId_fkey" FOREIGN KEY ("listingTypeId") REFERENCES "ListingType" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SeoPage_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingType" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "value" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Amenity" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "value" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "ListingAmenity" (
    "listingId" INTEGER NOT NULL,
    "amenityId" INTEGER NOT NULL,

    PRIMARY KEY ("listingId", "amenityId"),
    CONSTRAINT "ListingAmenity_amenityId_fkey" FOREIGN KEY ("amenityId") REFERENCES "Amenity" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ListingAmenity_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Infrastructure" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "value" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Food" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "value" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "ListingFood" (
    "listingId" INTEGER NOT NULL,
    "foodId" INTEGER NOT NULL,

    PRIMARY KEY ("listingId", "foodId"),
    CONSTRAINT "ListingFood_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ListingFood_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingInfrastructure" (
    "listingId" INTEGER NOT NULL,
    "infrastructureId" INTEGER NOT NULL,

    PRIMARY KEY ("listingId", "infrastructureId"),
    CONSTRAINT "ListingInfrastructure_infrastructureId_fkey" FOREIGN KEY ("infrastructureId") REFERENCES "Infrastructure" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ListingInfrastructure_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CID" TEXT,
    "validated" BOOLEAN NOT NULL DEFAULT true,
    "sourceType" TEXT NOT NULL DEFAULT 'MANUAL',
    "cityId" INTEGER NOT NULL,
    "typeId" INTEGER NOT NULL,
    "seaDistance" INTEGER,
    "address" TEXT NOT NULL DEFAULT 'Не указан',
    "title" TEXT NOT NULL,
    "minPrice" INTEGER,
    "hotelLevel" INTEGER,
    "longitude" REAL NOT NULL,
    "latitude" REAL NOT NULL,
    "managerId" INTEGER,
    "ownerId" INTEGER,
    "score" REAL NOT NULL DEFAULT 0,
    "freshnessOverrideStart" DATETIME,
    "note" TEXT,
    CONSTRAINT "Listing_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Listing_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "ListingType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Listing_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Listing_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ManualListingData" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "listingId" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "minDaysOrder" INTEGER NOT NULL DEFAULT 3,
    "places" INTEGER DEFAULT 2,
    "roomCount" INTEGER DEFAULT 1,
    "area" INTEGER,
    "foodDescription" TEXT,
    CONSTRAINT "ManualListingData_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanListingData" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "CatalogID" INTEGER NOT NULL,
    "CID" TEXT NOT NULL,
    "HotelTypeCID" TEXT NOT NULL,
    "HotelTypeName" TEXT NOT NULL,
    "HotelTypeShortName" TEXT NOT NULL,
    "HotelCategoryCID" TEXT,
    "HotelCategoryName" TEXT,
    "HotelName" TEXT NOT NULL,
    "HotelShortName" TEXT NOT NULL,
    "TownShortName" TEXT NOT NULL,
    "TownName" TEXT NOT NULL,
    "AreaName" TEXT,
    "RegionName" TEXT,
    "CountryName" TEXT NOT NULL,
    "Address" TEXT,
    "Level" TEXT,
    "DescriptionHTML" TEXT,
    "Announcement" TEXT,
    "AdvantagesHTML" TEXT,
    "QuantitySeats" TEXT,
    "CheckInTime" TEXT,
    "CheckOutTime" TEXT,
    "FirstLastService" TEXT,
    "BuiltYear" TEXT,
    "ReconstructionYear" TEXT,
    "PriceIncludesHTML" TEXT,
    "ExtraChargedHTML" TEXT,
    "SpecialRequirements" TEXT,
    "RequiredDocuments" TEXT,
    "AnimalsAllowed" TEXT,
    "ChildrenCampCategory" TEXT,
    "Territory" TEXT,
    "WaterSupply" TEXT,
    "HowToReachHTML" TEXT,
    "VideoIFrame" TEXT,
    "MapUrl" TEXT,
    "CoordinatesLatitude" REAL,
    "CoordinatesLongitude" REAL,
    "CoordinatesMaxZoom" INTEGER,
    "WorkPeriodName" TEXT,
    "WorkPeriodDescription" TEXT,
    "WorkPeriodDescriptionUrl" TEXT,
    "InfrastructureObjectList" JSONB NOT NULL,
    "listingId" INTEGER NOT NULL,
    CONSTRAINT "AleanListingData_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "role" TEXT NOT NULL DEFAULT 'TOURIST',
    "isTemporary" BOOLEAN NOT NULL DEFAULT true,
    "name" TEXT NOT NULL,
    "surname" TEXT,
    "email" TEXT,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "phone" TEXT,
    "vk_id" TEXT,
    "vk_token" TEXT,
    "bonusPoints" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "createdByAdmin" BOOLEAN NOT NULL DEFAULT false,
    "telegram" TEXT,
    "telegramId" INTEGER,
    "avatar" TEXT,
    "avatarId" INTEGER
);

-- CreateTable
CREATE TABLE "AleanSession" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sessionId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ClosedDates" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "listingId" INTEGER NOT NULL,
    "checkIn" DATETIME NOT NULL,
    "checkOut" DATETIME NOT NULL,
    "closedBy" TEXT NOT NULL,
    "comment" TEXT,
    "roomId" INTEGER,
    CONSTRAINT "ClosedDates_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClosedDates_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Video" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "formatedDuration" TEXT NOT NULL,
    "listingId" INTEGER,
    CONSTRAINT "Video_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "ManualListingData" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FlatProperties" (
    "floor" INTEGER NOT NULL,
    "maxFloor" INTEGER NOT NULL,
    "elevator" BOOLEAN NOT NULL,
    "flatId" INTEGER NOT NULL,
    CONSTRAINT "FlatProperties_flatId_fkey" FOREIGN KEY ("flatId") REFERENCES "ManualListingData" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingStatistic" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "listingId" INTEGER NOT NULL,
    "date" DATETIME NOT NULL DEFAULT CURRENT_DATE,
    "views" INTEGER NOT NULL DEFAULT 0,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "favorites" INTEGER NOT NULL DEFAULT 0,
    "bookings" INTEGER NOT NULL DEFAULT 0,
    "submits" INTEGER NOT NULL DEFAULT 0,
    "revenue" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ListingStatistic_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Photo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "urlMin" TEXT NOT NULL,
    "urlFull" TEXT NOT NULL,
    "rotation" INTEGER NOT NULL DEFAULT 0,
    "listingId" INTEGER,
    "roomId" INTEGER,
    "position" INTEGER DEFAULT 2,
    CONSTRAINT "Photo_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "ManualListingData" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Photo_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Room" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "listingId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "places" INTEGER NOT NULL,
    "extraPlaces" INTEGER DEFAULT 0,
    "area" INTEGER NOT NULL,
    "includedDescription" TEXT,
    "roomCount" INTEGER NOT NULL DEFAULT 1,
    "minPrice" INTEGER NOT NULL,
    CONSTRAINT "Room_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "ManualListingData" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RoomAmenity" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "roomId" INTEGER NOT NULL,
    CONSTRAINT "RoomAmenity_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PricePeriod" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "price" INTEGER NOT NULL,
    "startDay" INTEGER NOT NULL,
    "startMonth" INTEGER NOT NULL,
    "endDay" INTEGER NOT NULL,
    "endMonth" INTEGER NOT NULL,
    "listingId" INTEGER,
    "roomId" INTEGER,
    CONSTRAINT "PricePeriod_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PricePeriod_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "ManualListingData" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "status" TEXT NOT NULL,
    "userName" TEXT NOT NULL,
    "userSurname" TEXT NOT NULL,
    "userPhone" TEXT NOT NULL,
    "userEmail" TEXT,
    "isUserCreated" BOOLEAN NOT NULL DEFAULT false,
    "uuid" TEXT NOT NULL,
    "bonusApplied" BOOLEAN,
    "bonusAppliedCount" INTEGER,
    "isLandlordCreated" BOOLEAN NOT NULL DEFAULT false,
    "sourceType" TEXT NOT NULL DEFAULT 'MANUAL',
    "totalPriceWithBonus" INTEGER,
    "prepayWithBonus" INTEGER,
    "checkIn" DATETIME NOT NULL,
    "checkOut" DATETIME NOT NULL,
    "adults" INTEGER NOT NULL,
    "childrens" INTEGER NOT NULL,
    "childrenAges" JSONB,
    "comment" TEXT,
    "transfer" BOOLEAN NOT NULL,
    "transferComment" TEXT,
    "nightsCount" INTEGER NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "prepay" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isAdminCreated" BOOLEAN NOT NULL DEFAULT false,
    "roomId" INTEGER,
    "aleanRoomId" INTEGER,
    "listingId" INTEGER NOT NULL,
    "userId" INTEGER,
    "managerId" INTEGER,
    CONSTRAINT "Booking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_aleanRoomId_fkey" FOREIGN KEY ("aleanRoomId") REFERENCES "RoomCategory" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EmailVerificationCode" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastAttempt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailVerificationCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BonusTransaction" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "bookingId" INTEGER,
    "amount" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BonusTransaction_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BonusTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Review" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "text" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "userName" TEXT,
    "isAdminCreated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "listingCheckIn" DATETIME,
    "listingCheckOut" DATETIME,
    "userId" INTEGER,
    "listingId" INTEGER NOT NULL,
    CONSTRAINT "Review_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Meal" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "Period" TEXT,
    "System" TEXT,
    "Kind" TEXT,
    "Description" TEXT,
    "hotelCID" TEXT NOT NULL,
    CONSTRAINT "Meal_hotelCID_fkey" FOREIGN KEY ("hotelCID") REFERENCES "AleanListingData" ("CID") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AleanPricePeriod" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "price" INTEGER NOT NULL,
    "roomCategoryCID" TEXT NOT NULL,
    CONSTRAINT "AleanPricePeriod_roomCategoryCID_fkey" FOREIGN KEY ("roomCategoryCID") REFERENCES "RoomCategory" ("RoomCategoryCID") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RoomCategory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "RoomCategoryShortName" TEXT NOT NULL,
    "RoomCategoryName" TEXT,
    "RoomCategoryDescription" TEXT,
    "RoomTypeCID" TEXT,
    "RoomTypeShortName" TEXT NOT NULL,
    "RoomTypeName" TEXT,
    "RoomCategoryCID" TEXT,
    "Quantity" TEXT,
    "Building" TEXT,
    "RoomArea" TEXT,
    "BaseSeatQuantity" INTEGER,
    "ExtSeatQuantity" INTEGER,
    "ExtSeatKind" TEXT,
    "View" TEXT,
    "Announcement" TEXT,
    "Inactive" BOOLEAN,
    "InteriorList" JSONB NOT NULL,
    "hotelCID" TEXT NOT NULL,
    "minPrice" INTEGER,
    CONSTRAINT "RoomCategory_hotelCID_fkey" FOREIGN KEY ("hotelCID") REFERENCES "AleanListingData" ("CID") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HotelImage" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "Url" TEXT NOT NULL,
    "Index" INTEGER,
    "Description" TEXT,
    "hotelCID" TEXT NOT NULL,
    CONSTRAINT "HotelImage_hotelCID_fkey" FOREIGN KEY ("hotelCID") REFERENCES "AleanListingData" ("CID") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RoomImage" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "Url" TEXT NOT NULL,
    "Index" INTEGER,
    "Description" TEXT,
    "roomCategoryId" INTEGER NOT NULL,
    CONSTRAINT "RoomImage_roomCategoryId_fkey" FOREIGN KEY ("roomCategoryId") REFERENCES "RoomCategory" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Distance" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "Name" TEXT NOT NULL,
    "Distance" TEXT NOT NULL,
    "hotelCID" TEXT NOT NULL,
    CONSTRAINT "Distance_hotelCID_fkey" FOREIGN KEY ("hotelCID") REFERENCES "AleanListingData" ("CID") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Region_name_key" ON "Region"("name");

-- CreateIndex
CREATE UNIQUE INDEX "City_name_key" ON "City"("name");

-- CreateIndex
CREATE UNIQUE INDEX "City_slug_key" ON "City"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "City_id_slug_key" ON "City"("id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Listing_CID_key" ON "Listing"("CID");

-- CreateIndex
CREATE UNIQUE INDEX "ManualListingData_listingId_key" ON "ManualListingData"("listingId");

-- CreateIndex
CREATE UNIQUE INDEX "AleanListingData_CatalogID_key" ON "AleanListingData"("CatalogID");

-- CreateIndex
CREATE UNIQUE INDEX "AleanListingData_CID_key" ON "AleanListingData"("CID");

-- CreateIndex
CREATE UNIQUE INDEX "AleanListingData_listingId_key" ON "AleanListingData"("listingId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_vk_id_key" ON "User"("vk_id");

-- CreateIndex
CREATE UNIQUE INDEX "User_avatarId_key" ON "User"("avatarId");

-- CreateIndex
CREATE UNIQUE INDEX "FlatProperties_flatId_key" ON "FlatProperties"("flatId");

-- CreateIndex
CREATE UNIQUE INDEX "ListingStatistic_listingId_date_key" ON "ListingStatistic"("listingId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_uuid_key" ON "Booking"("uuid");

-- CreateIndex
CREATE UNIQUE INDEX "BonusTransaction_bookingId_key" ON "BonusTransaction"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "RoomCategory_RoomCategoryCID_key" ON "RoomCategory"("RoomCategoryCID");
