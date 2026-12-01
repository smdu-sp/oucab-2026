"use client";

import { useFormContext } from "react-hook-form";
import { Building2, Vote, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FormularioAiuacpData } from "@/lib/schemas/formulario-aiuacp";

const DOCUMENTOS_REFERENCIA = [
  { nome: "Edital nº 001/2026/SPUrbanismo/AIU-ACP", arquivo: "/aiuacp/editais/Edital de Eleição AIU-ACP.pdf" },
  { nome: "Anexo I — Requerimento de Inscrição", arquivo: "/aiuacp/editais/anexos/Anexo I - Requerimento de Inscrição.pdf" },
  { nome: "Anexo II — Comprovação de Atuação", arquivo: "/aiuacp/editais/anexos/Anexo II - Comprovação de Atuação.pdf" },
  { nome: "Anexo III — Requerimento de Entidade Eleitora", arquivo: "/aiuacp/editais/anexos/Anexo III - Requerimento de Inscrição Entidade Eleitora.pdf" },
  { nome: "Anexo IV — Requerimento de Inscrição de Chapa", arquivo: "/aiuacp/editais/anexos/Anexo IV - Requerimento de Inscrição de Chapa.pdf" },
];

const opcoes: {
  valor: "CANDIDATO" | "ELEITOR";
  label: string;
  descricao: string;
  periodo: string;
  icone: React.ElementType;
  cor: "blue" | "green";
}[] = [
  {
    valor: "CANDIDATO",
    label: "Inscrição como Candidato",
    descricao: "A entidade deseja se candidatar para ocupar uma vaga no Conselho Gestor da AIU-ACP, indicando 01 representante titular e 01 suplente.",
    periodo: "01 de dezembro de 2026 a 15 de janeiro de 2027",
    icone: Building2,
    cor: "blue",
  },
  {
    valor: "ELEITOR",
    label: "Inscrição como Eleitor",
    descricao: "A entidade deseja apenas se habilitar para votar na eleição do Conselho Gestor da AIU-ACP, sem se candidatar a uma vaga.",
    periodo: "01 de dezembro de 2026 a 16 de fevereiro de 2027",
    icone: Vote,
    cor: "green",
  },
];

const cores = {
  blue: {
    card: "border-blue-500 bg-blue-50 dark:bg-blue-950",
    cardIdle: "border-border hover:border-blue-300",
    iconBg: "bg-blue-100 dark:bg-blue-900",
    icon: "text-blue-600 dark:text-blue-400",
    iconBgIdle: "bg-muted",
    iconIdle: "text-muted-foreground",
  },
  green: {
    card: "border-green-500 bg-green-50 dark:bg-green-950",
    cardIdle: "border-border hover:border-green-300",
    iconBg: "bg-green-100 dark:bg-green-900",
    icon: "text-green-600 dark:text-green-400",
    iconBgIdle: "bg-muted",
    iconIdle: "text-muted-foreground",
  },
};

function EtapaTipoInscricaoAiuacpBase({ candidatosVisivel, eleitoresVisivel }: { candidatosVisivel: boolean; eleitoresVisivel: boolean }) {
  const { setValue, watch, formState: { errors } } = useFormContext<FormularioAiuacpData>();
  const tipoInscricao = watch("tipoInscricao");

  const opcoesVisiveis = opcoes.filter((o) =>
    o.valor === "CANDIDATO" ? candidatosVisivel : eleitoresVisivel
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {opcoesVisiveis.map(({ valor, label, descricao, periodo, icone: Icone, cor }) => {
          const selecionado = tipoInscricao === valor;
          const c = cores[cor];

          return (
            <button
              key={valor}
              type="button"
              onClick={() => setValue("tipoInscricao", valor, { shouldValidate: true })}
              className={cn(
                "w-full rounded-xl border-2 p-6 text-left transition-all duration-200 hover:shadow-md",
                selecionado ? c.card : c.cardIdle
              )}
            >
              <div className={cn("mb-4 flex h-12 w-12 items-center justify-center rounded-full", selecionado ? c.iconBg : c.iconBgIdle)}>
                <Icone className={cn("h-6 w-6", selecionado ? c.icon : c.iconIdle)} />
              </div>
              <p className="text-base font-semibold">{label}</p>
              <p className="mt-2 text-sm text-muted-foreground">{descricao}</p>
              <p className="mt-3 text-xs font-medium text-muted-foreground border-t pt-2">{periodo}</p>
            </button>
          );
        })}
      </div>

      {errors.tipoInscricao && (
        <p className="text-center text-sm text-destructive">{errors.tipoInscricao.message}</p>
      )}

      <div className="rounded-lg bg-muted/50 p-4">
        <h4 className="mb-2 font-medium text-sm">Sobre a inscrição:</h4>
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>• Podem se inscrever entidades dos segmentos: <strong>Entidade Acadêmica/Pesquisa, Setor Empresarial, Movimento de Moradia e Associação de Bairro</strong></li>
          <li>• A entidade deve comprovar atuação no perímetro da AIU-ACP; movimentos de moradia e associações de bairro devem ter sede dentro do perímetro</li>
          <li>• Candidaturas exigem indicação de representante titular e suplente, sendo no mínimo 01 (um) do gênero feminino ou que se autodeclare como tal</li>
          <li>• A inscrição é realizada em nome da entidade (pessoa jurídica)</li>
        </ul>
      </div>

      <div className="rounded-lg border p-4">
        <h4 className="mb-2 font-medium text-sm flex items-center gap-1.5"><FileText className="w-4 h-4" />Edital e anexos (consulte quando precisar, durante o preenchimento):</h4>
        <ul className="space-y-1 text-sm">
          {DOCUMENTOS_REFERENCIA.map((doc) => (
            <li key={doc.arquivo}>
              <a href={doc.arquivo} target="_blank" rel="noopener noreferrer" className="text-primary underline hover:no-underline">
                {doc.nome}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function criarEtapaTipoInscricao(candidatosVisivel: boolean, eleitoresVisivel: boolean) {
  function EtapaTipoInscricaoFiltrada() {
    return <EtapaTipoInscricaoAiuacpBase candidatosVisivel={candidatosVisivel} eleitoresVisivel={eleitoresVisivel} />;
  }
  return EtapaTipoInscricaoFiltrada;
}

export default function EtapaTipoInscricaoAiuacp() {
  return <EtapaTipoInscricaoAiuacpBase candidatosVisivel={true} eleitoresVisivel={true} />;
}
