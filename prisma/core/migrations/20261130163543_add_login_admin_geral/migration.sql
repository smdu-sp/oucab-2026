-- AddColumn (nullable first, to backfill existing rows)
ALTER TABLE `admins_gerais` ADD COLUMN `login` VARCHAR(191) NULL;

-- Backfill existing admins with the local part of their e-mail as a default login
UPDATE `admins_gerais` SET `login` = SUBSTRING_INDEX(`email`, '@', 1) WHERE `login` IS NULL;

-- Make it required now that every row has a value
ALTER TABLE `admins_gerais` MODIFY `login` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `admins_gerais_login_key` ON `admins_gerais`(`login`);
