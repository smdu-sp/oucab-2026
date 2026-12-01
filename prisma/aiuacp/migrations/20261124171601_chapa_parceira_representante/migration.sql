-- AlterTable
ALTER TABLE `organizacoes_candidatas` ADD COLUMN `chapaParceiraRepCpf` VARCHAR(191) NULL,
    ADD COLUMN `chapaParceiraRepDomicilio` VARCHAR(191) NULL,
    ADD COLUMN `chapaParceiraRepNome` VARCHAR(191) NULL,
    ADD COLUMN `chapaParceiraRepTituloEleitor` VARCHAR(191) NULL;
