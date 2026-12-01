-- AlterTable
ALTER TABLE `organizacoes_candidatas` ADD COLUMN `comprovacaoAtuacao` TEXT NULL,
    ADD COLUMN `comprovacaoAtuacaoOutros` VARCHAR(191) NULL,
    ADD COLUMN `comprovacaoAtuacaoProjetos` TEXT NULL;

-- AlterTable
ALTER TABLE `organizacoes_eleitoras` ADD COLUMN `comprovacaoAtuacao` TEXT NULL,
    ADD COLUMN `comprovacaoAtuacaoOutros` VARCHAR(191) NULL,
    ADD COLUMN `comprovacaoAtuacaoProjetos` TEXT NULL;
