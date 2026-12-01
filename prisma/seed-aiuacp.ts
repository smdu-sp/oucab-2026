import { PrismaClient } from "../lib/generated/aiuacp";

const prisma = new PrismaClient();

async function main() {
  await prisma.usuario.upsert({
    where: { email: "vmabreu@prefeitura.sp.gov.br" },
    update: {
      nome: "Victor Abreu",
      permissao: "DEV",
      status: true,
      login: "d927014",
    },
    create: {
      email: "vmabreu@prefeitura.sp.gov.br",
      nome: "Victor Abreu",
      permissao: "DEV",
      status: true,
      login: "d927014",
    },
  });
  console.log("AIUACP: usuário DEV criado/atualizado");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
