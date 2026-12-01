import { dbAiuacp as db } from "../lib/prisma-aiuacp";
import { gerarProtocoloAiuacp } from "../lib/protocolo-aiuacp";

// Gera protocolo pros cadastros feitos antes da introdução desse campo.
// Idempotente: só afeta registros com protocolo ainda nulo. A ordem (por
// criadoEm, candidaturas e eleitores intercaladas) mantém os números em
// ordem cronológica de cadastro.
async function main() {
  const candidaturas = await db.candidatura.findMany({
    where: { protocolo: null },
    select: { id: true, criadoEm: true },
  });
  const eleitores = await db.eleitor.findMany({
    where: { protocolo: null },
    select: { id: true, criadoEm: true },
  });

  const pendentes = [
    ...candidaturas.map((c) => ({ tipo: "candidatura" as const, id: c.id, criadoEm: c.criadoEm })),
    ...eleitores.map((e) => ({ tipo: "eleitor" as const, id: e.id, criadoEm: e.criadoEm })),
  ].sort((a, b) => a.criadoEm.getTime() - b.criadoEm.getTime());

  console.log(`[backfill-protocolo-aiuacp] ${pendentes.length} cadastro(s) sem protocolo encontrados.`);

  for (const item of pendentes) {
    const protocolo = await gerarProtocoloAiuacp();
    if (item.tipo === "candidatura") {
      await db.candidatura.update({ where: { id: item.id }, data: { protocolo } });
    } else {
      await db.eleitor.update({ where: { id: item.id }, data: { protocolo } });
    }
    console.log(`[backfill-protocolo-aiuacp] ${item.tipo} ${item.id} -> ${protocolo}`);
  }

  console.log("[backfill-protocolo-aiuacp] Concluído.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
