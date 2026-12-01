import { dbAiuacp as db } from "@/lib/prisma-aiuacp";

export { pareceProtocoloAiuacp } from "@/lib/protocolo-aiuacp-format";

const ANO_PROCESSO_AIUACP = "2027";

/**
 * Gera um protocolo único no formato AIUACP-2027-XXXXXXXXX, usando o
 * auto-incremento do MySQL (via tabela sequencia_protocolo) como fonte do
 * número sequencial — evita colisão mesmo com cadastros concorrentes.
 */
export async function gerarProtocoloAiuacp(tx: Pick<typeof db, "sequenciaProtocolo"> = db): Promise<string> {
  const seq = await tx.sequenciaProtocolo.create({ data: {} });
  const numero = String(seq.id).padStart(9, "0");
  return `AIUACP-${ANO_PROCESSO_AIUACP}-${numero}`;
}
