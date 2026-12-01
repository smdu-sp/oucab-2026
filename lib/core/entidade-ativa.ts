import { dbCore } from "@/lib/prisma-core";

/**
 * Consulta se a entidade (slug) está ativa no banco core (dbCore.entidadeEleitoral).
 * Fail-open por design: se o registro ainda não existe (entidade nova, seed
 * pendente) ou o banco core está indisponível, não bloqueia a entidade — uma
 * falha/atraso no core nunca deve derrubar os processos eleitorais em si.
 */
export async function verificarEntidadeAtiva(slug: string): Promise<boolean> {
  try {
    const entidade = await dbCore.entidadeEleitoral.findUnique({ where: { slug } });
    return entidade?.ativa ?? true;
  } catch (error) {
    console.error(`[core] Erro ao verificar se a entidade "${slug}" está ativa:`, error);
    return true;
  }
}
