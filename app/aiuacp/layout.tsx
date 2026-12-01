import { verificarEntidadeAtiva } from "@/lib/core/entidade-ativa";
import EntidadeIndisponivel from "@/components/entidade-indisponivel";

export default async function AiuacpAppLayout({ children }: { children: React.ReactNode }) {
  const ativa = await verificarEntidadeAtiva("aiuacp");
  if (!ativa) return <EntidadeIndisponivel />;
  return <div className="theme-aiuacp contents">{children}</div>;
}
