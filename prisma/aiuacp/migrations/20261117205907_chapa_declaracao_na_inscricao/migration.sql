/*
  Warnings:

  - You are about to drop the column `chapaId` on the `arquivos` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `arquivos` DROP FOREIGN KEY `arquivos_chapaId_fkey`;

-- DropIndex
DROP INDEX `arquivos_chapaId_fkey` ON `arquivos`;

-- AlterTable
ALTER TABLE `arquivos` DROP COLUMN `chapaId`;

-- AlterTable
ALTER TABLE `organizacoes_candidatas` ADD COLUMN `chapaCnpjParceiro` VARCHAR(191) NULL,
    ADD COLUMN `chapaPapel` ENUM('TITULAR', 'SUPLENTE') NULL,
    ADD COLUMN `fazParteChapa` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `nomeChapa` VARCHAR(191) NULL;
