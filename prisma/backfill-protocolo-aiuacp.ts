import { dbAiuacp as db } from "../lib/prisma-aiuacp";
import { gerarProtocoloAiuacp } from "../lib/protocolo-aiuacp";
import { sendEmail, emailProtocoloAtualizado } from "../lib/email";

// Garante protocolo aleatório em todo cadastro:
// - gera para quem ainda não tem (cadastros anteriores ao campo);
// - troca os gerados pela versão sequencial antiga. Esses vinham de um
//   contador que começava em 1, então nunca passam do total de cadastros —
//   um número aleatório só cairia nessa faixa com chance desprezível.
//   Quem teve o protocolo trocado recebe um e-mail com o número novo.
// Idempotente: rodar de novo não altera nada nem reenvia e-mails.
async function main() {
  const org = { select: { razaoSocial: true, emailEntidade: true } };
  const [candidaturas, eleitores] = await Promise.all([
    db.candidatura.findMany({ select: { id: true, protocolo: true, organizacao: org } }),
    db.eleitor.findMany({ select: { id: true, protocolo: true, organizacao: org } }),
  ]);
  const total = candidaturas.length + eleitores.length;

  const precisaGerar = (protocolo: string | null) => {
    if (!protocolo) return true;
    const numero = Number(protocolo.split("-").pop());
    return numero <= total;
  };

  const pendentes = [
    ...candidaturas.filter((c) => precisaGerar(c.protocolo)).map((c) => ({ tipo: "candidatura" as const, ...c })),
    ...eleitores.filter((e) => precisaGerar(e.protocolo)).map((e) => ({ tipo: "eleitor" as const, ...e })),
  ];

  console.log(`[backfill-protocolo-aiuacp] ${pendentes.length} cadastro(s) sem protocolo ou com protocolo sequencial.`);

  const consultaUrl = `${process.env.APP_URL ?? ""}/aiuacp/consulta-cadastro`;

  for (const item of pendentes) {
    const protocolo = await gerarProtocoloAiuacp();
    if (item.tipo === "candidatura") {
      await db.candidatura.update({ where: { id: item.id }, data: { protocolo } });
    } else {
      await db.eleitor.update({ where: { id: item.id }, data: { protocolo } });
    }
    console.log(`[backfill-protocolo-aiuacp] ${item.tipo} ${item.id}: ${item.protocolo ?? "(sem)"} -> ${protocolo}`);

    if (item.protocolo && item.organizacao?.emailEntidade) {
      try {
        await sendEmail({
          to: item.organizacao.emailEntidade,
          subject: "AIU-ACP 2026 — Seu número de protocolo foi atualizado",
          ...emailProtocoloAtualizado({
            razaoSocial: item.organizacao.razaoSocial,
            protocoloAntigo: item.protocolo,
            protocoloNovo: protocolo,
            sistemaLabel: "AIU-ACP 2026",
            consultaUrl,
          }),
        });
        console.log(`[backfill-protocolo-aiuacp]   aviso enviado para ${item.organizacao.emailEntidade}`);
      } catch (e) {
        console.error(`[backfill-protocolo-aiuacp]   FALHA ao enviar aviso para ${item.organizacao.emailEntidade}:`, e);
      }
    }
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
