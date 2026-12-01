import { TableSkeleton } from "@/components/data-table";
import { Filtros } from "@/components/filtros";
import Pagination from "@/components/pagination";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CandidaturasTable } from "./_components/candidaturas-table";
import { buscarCandidaturasAiuacp, IAiuacpCandidatura, IAiuacpCandidaturaPaginada } from "@/services/candidaturas-aiuacp";
import { validaUsuarioAiuacp } from "@/services/usuario-aiuacp";
import DialogExportar from "@/components/dialog-exportar";

export default async function CandidaturasAiuacpSuspense({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <CandidaturasAiuacp searchParams={searchParams} />
    </Suspense>
  );
}

async function CandidaturasAiuacp({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const usuario = await validaUsuarioAiuacp();
  if (!usuario?.permissao || !["DEV", "ADM"].includes(usuario.permissao)) redirect("/aiuacp/login");

  const isDev = usuario.permissao === "DEV";

  let { pagina = 1, limite = 10, total = 0 } = await searchParams;
  const { busca = "", status = "", segmento = "" } = await searchParams;
  let dados: IAiuacpCandidatura[] = [];

  const response = await buscarCandidaturasAiuacp(+pagina, +limite, busca as string, status as string, segmento as string);
  if (response) {
    const paginado = response as IAiuacpCandidaturaPaginada;
    pagina = paginado.pagina || 1;
    limite = paginado.limite || 10;
    total = paginado.total || 0;
    dados = paginado.data || [];
  }

  const statusSelect = [
    { label: "Em Análise", value: "EM_ANALISE" },
    { label: "Deferido", value: "DEFERIDO" },
    { label: "Indeferido", value: "INDEFERIDO" },
  ];

  const segmentoSelect = [
    { label: "Entidade Acadêmica", value: "ENTIDADE_ACADEMICA" },
    { label: "Setor Empresarial", value: "REP_EMPRESARIAL" },
    { label: "Movimento de Moradia", value: "MOVIMENTO_MORADIA" },
    { label: "Associação de Bairro", value: "ASSOCIACAO_BAIRRO" },
  ];

  return (
    <div className="px-0 md:px-8 relative pb-20 md:pb-14 h-full w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-xl md:text-4xl font-bold">Candidaturas AIU-ACP</h1>
        <DialogExportar
          url="/api/aiuacp/candidaturas/exportar"
          filtros={{ busca: busca as string, status: status as string, segmento: segmento as string }}
          grupos={[
            { id: "inscricao", label: "Dados da Inscrição", descricao: "Status e data de criação" },
            { id: "entidade", label: "Entidade", descricao: "Razão social, CNPJ, segmento, e-mail, telefone, sede" },
            { id: "representante", label: "Representante Legal", descricao: "Nome, CPF e título de eleitor do representante" },
            { id: "titular", label: "Candidato Titular", descricao: "Nome, CPF, e-mail e dados pessoais do titular" },
            { id: "suplente", label: "Candidato Suplente", descricao: "Nome, CPF, e-mail e dados pessoais do suplente" },
          ]}
        />
      </div>
      <div className="grid grid-cols-1 gap-y-3 my-5">
        <Filtros
          camposFiltraveis={[
            {
              nome: "Busca",
              tag: "busca",
              tipo: 0,
              placeholder: "Protocolo, razão social, CNPJ ou e-mail",
            },
            {
              nome: "Status",
              tag: "status",
              tipo: 2,
              valores: statusSelect,
            },
            {
              nome: "Segmento",
              tag: "segmento",
              tipo: 2,
              valores: segmentoSelect,
            },
          ]}
        />
        <div className="w-full">
          <CandidaturasTable dados={dados} isDev={isDev} />
        </div>
        {dados.length > 0 && (
          <Pagination total={+total} pagina={+pagina} limite={+limite} />
        )}
      </div>
    </div>
  );
}
