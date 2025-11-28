-- CreateTable
CREATE TABLE `bookings` (
    `bookingId` VARCHAR(50) NOT NULL,
    `userId` VARCHAR(11) NOT NULL,
    `bookingType` VARCHAR(20) NOT NULL,
    `listingId` VARCHAR(50) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `bookingDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `checkInDate` DATETIME(3) NULL,
    `checkOutDate` DATETIME(3) NULL,
    `departureDate` DATETIME(3) NULL,
    `returnDate` DATETIME(3) NULL,
    `guests` INTEGER NOT NULL DEFAULT 1,
    `totalAmount` DECIMAL(10, 2) NOT NULL,
    `traceId` VARCHAR(100) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `bookings_userId_idx`(`userId`),
    INDEX `bookings_bookingType_idx`(`bookingType`),
    INDEX `bookings_status_idx`(`status`),
    INDEX `bookings_traceId_idx`(`traceId`),
    PRIMARY KEY (`bookingId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `billing` (
    `billingId` VARCHAR(50) NOT NULL,
    `userId` VARCHAR(11) NOT NULL,
    `bookingType` VARCHAR(20) NOT NULL,
    `bookingId` VARCHAR(50) NOT NULL,
    `dateOfTransaction` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `totalAmountPaid` DECIMAL(10, 2) NOT NULL,
    `paymentMethod` VARCHAR(50) NOT NULL,
    `transactionStatus` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `invoiceDetails` JSON NULL,
    `receiptUrl` VARCHAR(500) NULL,
    `transactionId` VARCHAR(100) NULL,
    `cardLast4` VARCHAR(4) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `billing_userId_idx`(`userId`),
    INDEX `billing_bookingId_idx`(`bookingId`),
    INDEX `billing_transactionStatus_idx`(`transactionStatus`),
    INDEX `billing_dateOfTransaction_idx`(`dateOfTransaction`),
    PRIMARY KEY (`billingId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `billing` ADD CONSTRAINT `billing_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `bookings`(`bookingId`) ON DELETE CASCADE ON UPDATE CASCADE;
