-- CreateTable
CREATE TABLE `users` (
    `userId` VARCHAR(11) NOT NULL,
    `firstName` VARCHAR(100) NOT NULL,
    `lastName` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `address` VARCHAR(255) NULL,
    `city` VARCHAR(100) NULL,
    `state` VARCHAR(50) NULL,
    `zipCode` VARCHAR(10) NULL,
    `phone` VARCHAR(20) NULL,
    `profileImageUrl` VARCHAR(500) NULL,
    `creditCardLast4` VARCHAR(4) NULL,
    `creditCardType` VARCHAR(20) NULL,
    `creditCardExpiry` VARCHAR(7) NULL,
    `role` VARCHAR(20) NOT NULL DEFAULT 'user',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_email_idx`(`email`),
    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reviews` (
    `reviewId` VARCHAR(50) NOT NULL,
    `userId` VARCHAR(11) NOT NULL,
    `listingId` VARCHAR(50) NOT NULL,
    `listingType` VARCHAR(20) NOT NULL,
    `rating` SMALLINT NOT NULL,
    `comment` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `reviews_userId_idx`(`userId`),
    INDEX `reviews_listingId_idx`(`listingId`),
    INDEX `reviews_listingType_idx`(`listingType`),
    PRIMARY KEY (`reviewId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`userId`) ON DELETE CASCADE ON UPDATE CASCADE;
