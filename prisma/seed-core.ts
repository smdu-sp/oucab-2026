import { PrismaClient } from "../lib/generated/core";

const prisma = new PrismaClient();

// ativaInicial só é usado na criação do registro (primeiro deploy); depois disso
// o estado real é controlado pelo switch em /admin/entidades e o seed nunca o sobrescreve.
const ENTIDADES = [
  { slug: "oucab", nome: "Operação Urbana Consorciada Água Branca", ativaInicial: false },
  { slug: "aiusce", nome: "Área de Intervenção Urbana do Setor Central", ativaInicial: false },
  { slug: "aiuvl", nome: "Área de Intervenção Urbana da Vila Leopoldina-Villa Lobos", ativaInicial: false },
  { slug: "aiuacp", nome: "Área de Intervenção Urbana do Arco Pinheiros", ativaInicial: true },
];

async function main() {
  for (const e of ENTIDADES) {
    await prisma.entidadeEleitoral.upsert({
      where: { slug: e.slug },
      update: { nome: e.nome },
      create: { slug: e.slug, nome: e.nome, ativa: e.ativaInicial },
    });
  }
  console.log(`CORE: ${ENTIDADES.length} entidades seedadas/atualizadas (apenas AIU-ACP ativa na criação inicial).`);

  const totalAdmins = await prisma.adminGeral.count();
  if (totalAdmins === 0) {
    await prisma.adminGeral.create({
      data: {
        nome: "Victor Abreu",
        login: "d927014",
        email: "vmabreu@prefeitura.sp.gov.br",
      },
    });
    console.log("CORE: admin geral criado (login via LDAP/AD da prefeitura).");
    console.log(`  Usuário: d927014`);
  } else {
    console.log("CORE: já existe admin geral cadastrado, nenhum criado.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
