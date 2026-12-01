import { verificarEntidadeAtiva } from "@/lib/core/entidade-ativa";
import EntidadeIndisponivel from "@/components/entidade-indisponivel";

export default async function OucabAppLayout({ children }: { children: React.ReactNode }) {
  const ativa = await verificarEntidadeAtiva("oucab");
  if (!ativa) return <EntidadeIndisponivel />;
  return <>{children}</>;
}
