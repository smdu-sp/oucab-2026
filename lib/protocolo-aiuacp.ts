import { randomInt } from "crypto";
import { dbAiuacp as db } from "@/lib/prisma-aiuacp";

export { pareceProtocoloAiuacp } from "@/lib/protocolo-aiuacp-format";

const ANO_PROCESSO_AIUACP = "2027";
const MAX_TENTATIVAS = 10;

/**
 * Gera um protocolo único e aleatório no formato AIUACP-2027-XXXXXXXXX.
 * Aleatório para não permitir adivinhar protocolos de outros cadastros;
 * a unicidade é conferida nas duas tabelas (e garantida pelos índices únicos).
 */
export async function gerarProtocoloAiuacp(
  tx: Pick<typeof db, "candidatura" | "eleitor"> = db,
): Promise<string> {
  for (let i = 0; i < MAX_TENTATIVAS; i++) {
    const numero = String(randomInt(0, 1_000_000_000)).padStart(9, "0");
    const protocolo = `AIUACP-${ANO_PROCESSO_AIUACP}-${numero}`;
    const [cand, eleit] = await Promise.all([
      tx.candidatura.findUnique({ where: { protocolo }, select: { id: true } }),
      tx.eleitor.findUnique({ where: { protocolo }, select: { id: true } }),
    ]);
    if (!cand && !eleit) return protocolo;
  }
  throw new Error("Não foi possível gerar um protocolo único.");
}
