import { verificarEntidadeAtiva } from "@/lib/core/entidade-ativa";
import EntidadeIndisponivel from "@/components/entidade-indisponivel";

export default async function AiusceAppLayout({ children }: { children: React.ReactNode }) {
  const ativa = await verificarEntidadeAtiva("aiusce");
  if (!ativa) return <EntidadeIndisponivel />;
  return <>{children}</>;
}
