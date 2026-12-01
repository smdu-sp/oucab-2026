-- CreateTable
CREATE TABLE `usuarios` (
    `id` VARCHAR(191) NOT NULL,
    `tipo` ENUM('INTERNO', 'EXTERNO') NOT NULL DEFAULT 'INTERNO',
    `nome` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `login` VARCHAR(191) NULL,
    `permissao` ENUM('DEV', 'ADM', 'USR') NULL,
    `status` BOOLEAN NOT NULL DEFAULT true,
    `senha` VARCHAR(191) NULL,
    `primeiroAcesso` BOOLEAN NOT NULL DEFAULT true,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `usuarios_email_key`(`email`),
    UNIQUE INDEX `usuarios_login_key`(`login`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `candidaturas` (
    `id` VARCHAR(191) NOT NULL,
    `tipoInscricao` ENUM('CANDIDATO', 'ELEITOR') NOT NULL,
    `status` ENUM('EM_ANALISE', 'DEFERIDO', 'INDEFERIDO') NOT NULL DEFAULT 'EM_ANALISE',
    `oculto` BOOLEAN NOT NULL DEFAULT false,
    `motivoIndeferimento` TEXT NULL,
    `rodada` INTEGER NOT NULL DEFAULT 1,
    `usuarioId` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `candidaturas_usuarioId_rodada_key`(`usuarioId`, `rodada`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organizacoes_candidatas` (
    `id` VARCHAR(191) NOT NULL,
    `razaoSocial` VARCHAR(191) NOT NULL,
    `cnpj` VARCHAR(191) NOT NULL,
    `segmento` ENUM('MOVIMENTO_MORADIA', 'ASSOCIACAO_BAIRRO', 'ENTIDADE_ACADEMICA', 'REP_EMPRESARIAL') NOT NULL,
    `dataAbertura` DATE NOT NULL,
    `sede` VARCHAR(191) NOT NULL,
    `repNome` VARCHAR(191) NOT NULL,
    `repCpf` VARCHAR(191) NOT NULL,
    `repTituloEleitor` VARCHAR(191) NULL,
    `repDomicilio` VARCHAR(191) NULL,
    `emailEntidade` VARCHAR(191) NOT NULL,
    `telefone` VARCHAR(191) NULL,
    `candidaturaId` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `organizacoes_candidatas_candidaturaId_key`(`candidaturaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `candidatos` (
    `id` VARCHAR(191) NOT NULL,
    `tipoCandidato` ENUM('TITULAR', 'SUPLENTE') NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `nomeSocial` VARCHAR(191) NULL,
    `genero` ENUM('MASCULINO', 'FEMININO', 'OUTRO') NOT NULL,
    `dataNascimento` DATE NOT NULL,
    `cpf` VARCHAR(191) NOT NULL,
    `tituloEleitor` VARCHAR(191) NULL,
    `domicilioEleitoral` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `telefone` VARCHAR(191) NULL,
    `candidaturaId` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `candidatos_cpf_candidaturaId_key`(`cpf`, `candidaturaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `eleitores` (
    `id` VARCHAR(191) NOT NULL,
    `status` ENUM('EM_ANALISE', 'DEFERIDO', 'INDEFERIDO') NOT NULL DEFAULT 'EM_ANALISE',
    `oculto` BOOLEAN NOT NULL DEFAULT false,
    `motivoIndeferimento` TEXT NULL,
    `usuarioId` VARCHAR(191) NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `eleitores_usuarioId_key`(`usuarioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organizacoes_eleitoras` (
    `id` VARCHAR(191) NOT NULL,
    `razaoSocial` VARCHAR(191) NOT NULL,
    `cnpj` VARCHAR(191) NOT NULL,
    `segmento` ENUM('MOVIMENTO_MORADIA', 'ASSOCIACAO_BAIRRO', 'ENTIDADE_ACADEMICA', 'REP_EMPRESARIAL') NOT NULL,
    `segmentoVotacao` ENUM('MOVIMENTO_MORADIA', 'ASSOCIACAO_BAIRRO', 'ENTIDADE_ACADEMICA', 'REP_EMPRESARIAL') NOT NULL,
    `dataAbertura` DATE NOT NULL,
    `sede` VARCHAR(191) NOT NULL,
    `repNome` VARCHAR(191) NOT NULL,
    `repCpf` VARCHAR(191) NOT NULL,
    `repTituloEleitor` VARCHAR(191) NULL,
    `repDomicilio` VARCHAR(191) NULL,
    `emailEntidade` VARCHAR(191) NOT NULL,
    `telefone` VARCHAR(191) NULL,
    `eleitorId` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `organizacoes_eleitoras_cnpj_key`(`cnpj`),
    UNIQUE INDEX `organizacoes_eleitoras_eleitorId_key`(`eleitorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `arquivos` (
    `id` VARCHAR(191) NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `tipo` VARCHAR(191) NOT NULL,
    `tamanho` INTEGER NOT NULL,
    `caminho` TEXT NOT NULL,
    `categoria` ENUM('CAND_ENT_REQUERIMENTO', 'CAND_ENT_DECLARACAO_ATUACAO', 'CAND_ENT_ESTATUTO', 'CAND_ENT_ATA_ELEICAO', 'CAND_ENT_CNPJ', 'CAND_ENT_DECLARACAO_IDONEIDADE', 'CAND_ENT_COMPROVANTE_ENDERECO', 'CAND_REP_IDENTIDADE', 'CAND_REP_CPF', 'CAND_REP_TITULO_ELEITOR', 'CAND_REP_COMPROVANTE_RESIDENCIA', 'CAND_CAN_IDENTIDADE', 'CAND_CAN_CPF', 'CAND_CAN_FOTO', 'CAND_CAN_TITULO_ELEITOR', 'CAND_CAN_COMPROVANTE_RESIDENCIA', 'CAND_CAN_DECLARACAO', 'ELEIT_ENT_REQUERIMENTO', 'ELEIT_ENT_DECLARACAO_ATUACAO', 'ELEIT_ENT_ESTATUTO', 'ELEIT_ENT_ATA_ELEICAO', 'ELEIT_ENT_CNPJ', 'ELEIT_ENT_DECLARACAO_IDONEIDADE', 'ELEIT_ENT_COMPROVANTE_ENDERECO', 'ELEIT_REP_IDENTIDADE', 'ELEIT_REP_CPF', 'ELEIT_REP_TITULO_ELEITOR', 'ELEIT_REP_COMPROVANTE_RESIDENCIA', 'COMPLEMENTAR') NOT NULL,
    `candidaturaId` VARCHAR(191) NULL,
    `candidatoId` VARCHAR(191) NULL,
    `orgCandidataId` VARCHAR(191) NULL,
    `eleitorId` VARCHAR(191) NULL,
    `orgEleitoraId` VARCHAR(191) NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `candidaturas` ADD CONSTRAINT `candidaturas_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organizacoes_candidatas` ADD CONSTRAINT `organizacoes_candidatas_candidaturaId_fkey` FOREIGN KEY (`candidaturaId`) REFERENCES `candidaturas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidatos` ADD CONSTRAINT `candidatos_candidaturaId_fkey` FOREIGN KEY (`candidaturaId`) REFERENCES `candidaturas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `eleitores` ADD CONSTRAINT `eleitores_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organizacoes_eleitoras` ADD CONSTRAINT `organizacoes_eleitoras_eleitorId_fkey` FOREIGN KEY (`eleitorId`) REFERENCES `eleitores`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `arquivos` ADD CONSTRAINT `arquivos_candidaturaId_fkey` FOREIGN KEY (`candidaturaId`) REFERENCES `candidaturas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `arquivos` ADD CONSTRAINT `arquivos_candidatoId_fkey` FOREIGN KEY (`candidatoId`) REFERENCES `candidatos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `arquivos` ADD CONSTRAINT `arquivos_orgCandidataId_fkey` FOREIGN KEY (`orgCandidataId`) REFERENCES `organizacoes_candidatas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `arquivos` ADD CONSTRAINT `arquivos_eleitorId_fkey` FOREIGN KEY (`eleitorId`) REFERENCES `eleitores`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `arquivos` ADD CONSTRAINT `arquivos_orgEleitoraId_fkey` FOREIGN KEY (`orgEleitoraId`) REFERENCES `organizacoes_eleitoras`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
