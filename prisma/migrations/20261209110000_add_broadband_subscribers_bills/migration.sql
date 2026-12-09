CREATE TABLE `BroadbandSubscriber` (
    `id` VARCHAR(191) NOT NULL,
    `accountNumber` VARCHAR(80) NOT NULL,
    `customerName` VARCHAR(160) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `phone` VARCHAR(32) NOT NULL,
    `address` TEXT NOT NULL,
    `planName` VARCHAR(160) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `BroadbandSubscriber_accountNumber_key`(`accountNumber`),
    INDEX `BroadbandSubscriber_phone_idx`(`phone`),
    INDEX `BroadbandSubscriber_isActive_updatedAt_idx`(`isActive`, `updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `BroadbandBill` (
    `id` VARCHAR(191) NOT NULL,
    `subscriberId` VARCHAR(191) NOT NULL,
    `invoiceNumber` VARCHAR(80) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `dueDate` DATETIME(3) NULL,
    `period` VARCHAR(80) NULL,
    `isCurrent` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `BroadbandBill_subscriberId_invoiceNumber_key`(`subscriberId`, `invoiceNumber`),
    INDEX `BroadbandBill_subscriberId_isCurrent_idx`(`subscriberId`, `isCurrent`),
    INDEX `BroadbandBill_dueDate_idx`(`dueDate`),
    PRIMARY KEY (`id`),
    CONSTRAINT `BroadbandBill_subscriberId_fkey`
      FOREIGN KEY (`subscriberId`) REFERENCES `BroadbandSubscriber`(`id`)
      ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `BillPaymentOtp` (
    `id` VARCHAR(191) NOT NULL,
    `subscriberId` VARCHAR(191) NULL,
    `billId` VARCHAR(191) NULL,
    `accountHash` CHAR(64) NOT NULL,
    `requestIpHash` CHAR(64) NOT NULL,
    `tokenHash` CHAR(64) NULL,
    `expiresAt` DATETIME(3) NULL,
    `consumedAt` DATETIME(3) NULL,
    `failedAttempts` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `BillPaymentOtp_accountHash_createdAt_idx`(`accountHash`, `createdAt`),
    INDEX `BillPaymentOtp_requestIpHash_createdAt_idx`(`requestIpHash`, `createdAt`),
    INDEX `BillPaymentOtp_subscriberId_idx`(`subscriberId`),
    INDEX `BillPaymentOtp_billId_idx`(`billId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `BillPaymentOtp_subscriberId_fkey`
      FOREIGN KEY (`subscriberId`) REFERENCES `BroadbandSubscriber`(`id`)
      ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `BillPaymentOtp_billId_fkey`
      FOREIGN KEY (`billId`) REFERENCES `BroadbandBill`(`id`)
      ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
