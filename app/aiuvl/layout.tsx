import { verificarEntidadeAtiva } from "@/lib/core/entidade-ativa";
import EntidadeIndisponivel from "@/components/entidade-indisponivel";

export default async function AiuvlAppLayout({ children }: { children: React.ReactNode }) {
  const ativa = await verificarEntidadeAtiva("aiuvl");
  if (!ativa) return <EntidadeIndisponivel />;
  return <>{children}</>;
}
