import { redirect } from "next/navigation";
import FormularioInscricaoAiuacp from "./_components/formulario-inscricao";
import {
  periodoInscricaoCandidatosAiuacpAberto,
  periodoInscricaoEleitoresAiuacpAberto,
} from "@/lib/config";

export default async function InscricaoAiuacpPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const candidatosVisivel = periodoInscricaoCandidatosAiuacpAberto();
  const eleitoresVisivel = periodoInscricaoEleitoresAiuacpAberto();

  if (!candidatosVisivel && !eleitoresVisivel) {
    redirect("/aiuacp");
  }

  const { tipo } = await searchParams;

  // Só é "forçado" (etapa de escolha escondida) quando apenas um dos dois
  // períodos está aberto — aí não há escolha real a fazer.
  let tipoForcado: "CANDIDATO" | "ELEITOR" | undefined;
  if (candidatosVisivel && !eleitoresVisivel) {
    tipoForcado = "CANDIDATO";
  } else if (eleitoresVisivel && !candidatosVisivel) {
    tipoForcado = "ELEITOR";
  }

  const tipoPreSelecionado = tipoForcado ?? (tipo === "CANDIDATO" || tipo === "ELEITOR" ? tipo : undefined);

  return (
    <FormularioInscricaoAiuacp
      tipoInicial={tipoPreSelecionado}
      tipoForcado={!!tipoForcado}
      candidatosVisivel={candidatosVisivel}
      eleitoresVisivel={eleitoresVisivel}
    />
  );
}
