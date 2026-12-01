-- DropColumn (auth agora é via LDAP/AD, sem senha local)
ALTER TABLE `admins_gerais` DROP COLUMN `senha`;
ALTER TABLE `admins_gerais` DROP COLUMN `primeiroAcesso`;
