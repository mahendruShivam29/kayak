-- CreateTable
CREATE TABLE `flights` (
    `flightId` VARCHAR(50) NOT NULL,
    `airlineNumber` VARCHAR(50) NOT NULL,
    `airlineName` VARCHAR(100) NOT NULL,
    `departureAirport` VARCHAR(10) NOT NULL,
    `arrivalAirport` VARCHAR(10) NOT NULL,
    `departureDateTime` DATETIME(3) NOT NULL,
    `arrivalDateTime` DATETIME(3) NOT NULL,
    `duration` INTEGER NOT NULL,
    `flightClass` VARCHAR(20) NOT NULL,
    `fare` DECIMAL(10, 2) NOT NULL,
    `totalSeats` INTEGER NOT NULL,
    `profileImage` VARCHAR(500) NULL,
    `economyReward` DECIMAL(10, 2) NULL,
    `businessReward` DECIMAL(10, 2) NULL,
    `firstClassReward` DECIMAL(10, 2) NULL,
    `rating` DECIMAL(3, 2) NULL,
    `reviewCount` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `flights_departureAirport_arrivalAirport_idx`(`departureAirport`, `arrivalAirport`),
    INDEX `flights_departureDateTime_idx`(`departureDateTime`),
    INDEX `flights_flightClass_idx`(`flightClass`),
    PRIMARY KEY (`flightId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hotels` (
    `hotelId` VARCHAR(50) NOT NULL,
    `hotelName` VARCHAR(200) NOT NULL,
    `address` VARCHAR(255) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `state` VARCHAR(50) NOT NULL,
    `zipCode` VARCHAR(10) NOT NULL,
    `starRating` SMALLINT NOT NULL,
    `numRooms` INTEGER NOT NULL,
    `roomType` VARCHAR(100) NOT NULL,
    `pricePerNight` DECIMAL(10, 2) NOT NULL,
    `amenities` JSON NOT NULL,
    `profileImage` VARCHAR(500) NULL,
    `guestReviews` TEXT NULL,
    `rating` DECIMAL(3, 2) NULL,
    `reviewCount` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `hotels_city_state_idx`(`city`, `state`),
    INDEX `hotels_starRating_idx`(`starRating`),
    INDEX `hotels_pricePerNight_idx`(`pricePerNight`),
    PRIMARY KEY (`hotelId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cars` (
    `carId` VARCHAR(50) NOT NULL,
    `companyName` VARCHAR(100) NOT NULL,
    `modelName` VARCHAR(100) NOT NULL,
    `carType` VARCHAR(50) NOT NULL,
    `transmissionType` VARCHAR(20) NOT NULL,
    `numSeats` SMALLINT NOT NULL,
    `dailyFamilyPrice` DECIMAL(10, 2) NOT NULL,
    `location` VARCHAR(100) NOT NULL,
    `availabilityStatus` VARCHAR(20) NOT NULL,
    `profileImage` VARCHAR(500) NULL,
    `rating` DECIMAL(3, 2) NULL,
    `reviewCount` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `cars_location_idx`(`location`),
    INDEX `cars_carType_idx`(`carType`),
    INDEX `cars_availabilityStatus_idx`(`availabilityStatus`),
    PRIMARY KEY (`carId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
