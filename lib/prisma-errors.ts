/**
 * No MySQL (usado em produção), o Prisma devolve `error.meta.target` de um
 * P2002 como uma STRING com o nome do índice (ex: "Usuario_cpf_key"), e não
 * como array de colunas (como no Postgres). Indexar com `[0]` ou chamar
 * `.map()` direto nesse valor quebra em produção. Esta função cobre os dois
 * formatos.
 */
export function campoDuplicadoP2002(
  error: unknown,
  labels: Record<string, string>,
): string | undefined {
  const target = (error as any)?.meta?.target;
  const targetStr = Array.isArray(target) ? target.join("_") : String(target ?? "");
  const campo = Object.keys(labels).find((c) => targetStr.includes(c));
  return campo ? labels[campo] : undefined;
}
