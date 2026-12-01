-- AlterTable
ALTER TABLE `candidaturas` ADD COLUMN `protocolo` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `eleitores` ADD COLUMN `protocolo` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `sequencia_protocolo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `candidaturas_protocolo_key` ON `candidaturas`(`protocolo`);

-- CreateIndex
CREATE UNIQUE INDEX `eleitores_protocolo_key` ON `eleitores`(`protocolo`);
