import { notFound, redirect } from "next/navigation";
import { buscarCandidaturaAiuacpPorId } from "@/services/candidaturas-aiuacp";
import { validaUsuarioAiuacp } from "@/services/usuario-aiuacp";
import { ArrowLeft, EyeOff, RefreshCw, History, FileDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusActions } from "./_components/status-actions";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatDateBR } from "@/lib/utils";
import { BASE_PATH, DOC_COMPLEMENTAR_INICIO_AIUACP, DOC_COMPLEMENTAR_FIM_AIUACP } from "@/lib/config";
import VisualizadorArquivo from "@/components/visualizador-arquivo";
import { EnumBadge } from "@/components/enum-badge";
import { STATUS_INFO, SEGMENTO_AIUACP_INFO, TIPO_CANDIDATO_INFO, COMPROVACAO_ATUACAO_AIUACP_LABEL, getInfo } from "@/lib/labels";
import BtnDownloadArquivos from "@/components/btn-download-arquivos";

function isComplementar(atualizadoEm: Date): boolean {
  return atualizadoEm >= DOC_COMPLEMENTAR_INICIO_AIUACP && atualizadoEm <= DOC_COMPLEMENTAR_FIM_AIUACP;
}

const generoLabel: Record<string, string> = {
  MASCULINO: "Masculino",
  FEMININO: "Feminino",
  OUTRO: "Outro / Autodeclarado",
};

const categoriaLabel: Record<string, string> = {
  CAND_ENT_REQUERIMENTO:         "Requerimento (Entidade)",
  CAND_ENT_DECLARACAO_ATUACAO:   "Comprovação de Atuação",
  CAND_ENT_COMPROVANTE_ENDERECO: "Comprovante de Endereço da Sede",
  CAND_ENT_ESTATUTO:             "Estatuto Social",
  CAND_ENT_ATA_ELEICAO:          "Ata de Eleição",
  CAND_ENT_CNPJ:                 "Comprovante CNPJ",
  CAND_CAN_IDENTIDADE:           "RG/Doc. de Identidade",
  CAND_CAN_CPF:                  "CPF",
  CAND_CAN_FOTO:                 "Foto 3×4",
  CAND_CAN_TITULO_ELEITOR:       "Título de Eleitor",
  CHAPA_REQUERIMENTO:               "Requerimento de Chapa (Anexo IV)",
  CHAPA_PARCEIRA_ESTATUTO:          "Estatuto Social (Parceira)",
  CHAPA_PARCEIRA_ATA_ELEICAO:       "Ata de Eleição (Parceira)",
  CHAPA_PARCEIRA_CNPJ:             "Comprovante CNPJ (Parceira)",
  CHAPA_PARCEIRA_DECLARACAO_ATUACAO: "Comprovação de Atuação (Parceira)",
  CHAPA_PARCEIRA_COMPROVANTE_ENDERECO: "Comprovante de Endereço (Parceira)",
  CAND_PROCURACAO:                  "Anexo III + Procuração",
};

export default async function CandidaturaAiuacpDetalhe({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const usuario = await validaUsuarioAiuacp();
  if (!usuario?.permissao || !["DEV", "ADM"].includes(usuario.permissao)) redirect("/aiuacp/login");

  const isDev = usuario.permissao === "DEV";
  const { id } = await params;
  const candidatura = await buscarCandidaturaAiuacpPorId(id);
  if (!candidatura) notFound();

  const org = candidatura.organizacao;
  const fmt = (d: Date) => format(new Date(d), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

  const arquivosChapa = candidatura.arquivos.filter((a) => a.categoria.startsWith("CHAPA_"));

  return (
    <div className="px-0 md:px-8 pb-20 container mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="ghost" size="icon">
          <Link href="/aiuacp/candidaturas">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl md:text-4xl font-bold">Candidatura AIU-ACP</h1>
          <p className="text-muted-foreground text-sm mt-1">Criada em {fmt(candidatura.criadoEm)}</p>
          {candidatura.protocolo && (
            <p className="text-muted-foreground text-sm font-mono">Protocolo: {candidatura.protocolo}</p>
          )}
        </div>
        <BtnDownloadArquivos
          url={`${BASE_PATH}/api/aiuacp/candidaturas/${candidatura.id}/arquivos-zip`}
          filename={`arquivos-${candidatura.organizacao?.razaoSocial ?? candidatura.id}.zip`}
        />
        <EnumBadge info={getInfo(STATUS_INFO, candidatura.status)} className="text-sm px-3 py-1" />
      </div>

      {candidatura.status === "INDEFERIDO" && candidatura.motivoIndeferimento && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive space-y-0.5">
          <p className="font-semibold">Motivo do indeferimento</p>
          <p className="whitespace-pre-wrap">{candidatura.motivoIndeferimento}</p>
        </div>
      )}

      {isDev && candidatura.oculto && (
        <div className="flex items-center gap-2 rounded-md border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <EyeOff className="h-4 w-4 shrink-0" />
          Esta candidatura está <strong>oculta</strong> para outros usuários.
        </div>
      )}

      <StatusActions id={candidatura.id} statusAtual={candidatura.status} isDev={isDev} oculto={candidatura.oculto} />

      {org && (
        <Card>
          <CardHeader><CardTitle>Entidade Candidata</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="md:col-span-2">
              <p className="text-muted-foreground">Razão Social</p>
              <p className="font-medium">{org.razaoSocial}</p>
            </div>
            <div>
              <p className="text-muted-foreground">CNPJ</p>
              <p className="font-medium">{org.cnpj}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Segmento</p>
              <EnumBadge info={getInfo(SEGMENTO_AIUACP_INFO, org.segmento)} />
            </div>
            <div>
              <p className="text-muted-foreground">Data de Abertura</p>
              <p className="font-medium">{formatDateBR(org.dataAbertura)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Sede</p>
              <p className="font-medium">{org.sede}</p>
            </div>
            <div>
              <p className="text-muted-foreground">E-mail</p>
              <p className="font-medium">{org.emailEntidade}</p>
            </div>
            {org.telefone && (
              <div>
                <p className="text-muted-foreground">Telefone</p>
                <p className="font-medium">{org.telefone}</p>
              </div>
            )}
            <div className="md:col-span-2">
              <p className="text-muted-foreground">Representante Legal</p>
              <p className="font-medium">{org.repNome} — CPF: {org.repCpf}</p>
            </div>
            {org.repTituloEleitor && (
              <div>
                <p className="text-muted-foreground">Título de Eleitor (Rep.)</p>
                <p className="font-medium">{org.repTituloEleitor}</p>
              </div>
            )}
            {org.repDomicilio && (
              <div>
                <p className="text-muted-foreground">Domicílio Eleitoral (Rep.)</p>
                <p className="font-medium">{org.repDomicilio}</p>
              </div>
            )}
            {org.comprovacaoAtuacao && (
              <div className="md:col-span-3">
                <p className="text-muted-foreground">Comprovação de Atuação (Anexo II)</p>
                <p className="font-medium">{org.comprovacaoAtuacao.split(",").map((t) => COMPROVACAO_ATUACAO_AIUACP_LABEL[t] ?? t).join("; ")}</p>
              </div>
            )}
            {org.comprovacaoAtuacaoOutros && (
              <div className="md:col-span-3">
                <p className="text-muted-foreground">Outros documentos</p>
                <p className="font-medium">{org.comprovacaoAtuacaoOutros}</p>
              </div>
            )}
            {org.comprovacaoAtuacaoProjetos && (
              <div className="md:col-span-3">
                <p className="text-muted-foreground">Projetos no perímetro</p>
                <p className="font-medium whitespace-pre-wrap">{org.comprovacaoAtuacaoProjetos}</p>
              </div>
            )}
            {org.arquivos.length > 0 && (
              <div className="md:col-span-3">
                <p className="text-muted-foreground mb-2">Documentos da Entidade</p>
                <ul className="space-y-1.5">
                  {org.arquivos.map((arq) => (
                    <li key={arq.id} className="flex items-center gap-2 min-w-0">
                      <VisualizadorArquivo
                        id={arq.id}
                        nome={arq.nome}
                        tipo={arq.tipo}
                        label={`${categoriaLabel[arq.categoria] ?? arq.categoria} — ${arq.nome}`}
                        url={`${BASE_PATH}/api/aiuacp/arquivos/${arq.id}`}
                        className="flex-1 min-w-0"
                      />
                      <span className="text-xs text-muted-foreground shrink-0">{format(new Date(arq.atualizadoEm), "dd/MM/yyyy", { locale: ptBR })}</span>
                      {isComplementar(new Date(arq.atualizadoEm)) && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 rounded px-1.5 py-0.5 shrink-0">
                          <RefreshCw className="w-3 h-3" />
                          Período complementar
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {org?.usaProcurador && (
        <Card className="border-violet-300 dark:border-violet-700">
          <CardHeader><CardTitle className="text-violet-800 dark:text-violet-300">Procurador para a Assembleia (Art. 3º §3º)</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="md:col-span-2">
              <p className="text-muted-foreground">Nome do(a) Procurador(a)</p>
              <p className="font-medium">{org.procuradorNome}</p>
            </div>
            <div>
              <p className="text-muted-foreground">CPF</p>
              <p className="font-medium">{org.procuradorCpf}</p>
            </div>
            {org.procuradorTituloEleitor && (
              <div>
                <p className="text-muted-foreground">Título de Eleitor</p>
                <p className="font-medium">{org.procuradorTituloEleitor}</p>
              </div>
            )}
            {candidatura.arquivos.filter((a) => a.categoria === "CAND_PROCURACAO").map((arq) => (
              <div key={arq.id} className="md:col-span-3">
                <VisualizadorArquivo
                  id={arq.id}
                  nome={arq.nome}
                  tipo={arq.tipo}
                  label={`${categoriaLabel[arq.categoria] ?? arq.categoria} — ${arq.nome}`}
                  url={`${BASE_PATH}/api/aiuacp/arquivos/${arq.id}`}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {org?.fazParteChapa && (
        <Card className="border-violet-300 dark:border-violet-700">
          <CardHeader><CardTitle className="text-violet-800 dark:text-violet-300">Formação de Chapa (Anexo IV)</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Nome da Chapa</p>
              <p className="font-medium">{org.nomeChapa ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Papel desta entidade</p>
              <p className="font-medium">{org.chapaPapel === "TITULAR" ? "Titular" : "Suplente"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Entidade Parceira</p>
              <p className="font-medium">{org.chapaParceiraRazaoSocial} — CNPJ: {org.chapaParceiraCnpj}</p>
            </div>
            {org.chapaParceiraSede && (
              <div className="md:col-span-2">
                <p className="text-muted-foreground">Sede da Entidade Parceira</p>
                <p className="font-medium">{org.chapaParceiraSede}</p>
              </div>
            )}
            {org.chapaParceiraEmail && (
              <div>
                <p className="text-muted-foreground">E-mail da Entidade Parceira</p>
                <p className="font-medium">{org.chapaParceiraEmail}</p>
              </div>
            )}
            {org.chapaParceiraRepNome && (
              <div className="md:col-span-2">
                <p className="text-muted-foreground">Representante Legal da Entidade Parceira</p>
                <p className="font-medium">{org.chapaParceiraRepNome} — CPF: {org.chapaParceiraRepCpf}</p>
              </div>
            )}
            {arquivosChapa.length > 0 && (
              <div className="md:col-span-3">
                <p className="text-muted-foreground mb-2">Documentos da Chapa</p>
                <ul className="space-y-1.5">
                  {arquivosChapa.map((arq) => (
                    <li key={arq.id} className="flex items-center gap-2 min-w-0">
                      <VisualizadorArquivo
                        id={arq.id}
                        nome={arq.nome}
                        tipo={arq.tipo}
                        label={`${categoriaLabel[arq.categoria] ?? arq.categoria} — ${arq.nome}`}
                        url={`${BASE_PATH}/api/aiuacp/arquivos/${arq.id}`}
                        className="flex-1 min-w-0"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {candidatura.arquivos.filter(a => a.categoria !== "COMPLEMENTAR" && a.categoria !== "CAND_PROCURACAO" && !a.categoria.startsWith("CHAPA_")).length > 0 && (
        <Card>
          <CardHeader><CardTitle>Documentos do Representante Legal</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {candidatura.arquivos.filter(a => a.categoria !== "COMPLEMENTAR" && a.categoria !== "CAND_PROCURACAO" && !a.categoria.startsWith("CHAPA_")).map((arq) => (
                <li key={arq.id} className="flex items-center gap-2 min-w-0">
                  <VisualizadorArquivo
                    id={arq.id}
                    nome={arq.nome}
                    tipo={arq.tipo}
                    label={`${categoriaLabel[arq.categoria] ?? arq.categoria} — ${arq.nome}`}
                    url={`${BASE_PATH}/api/aiuacp/arquivos/${arq.id}`}
                    className="flex-1 min-w-0"
                  />
                  <span className="text-xs text-muted-foreground shrink-0">{format(new Date(arq.atualizadoEm), "dd/MM/yyyy", { locale: ptBR })}</span>
                  {isComplementar(new Date(arq.atualizadoEm)) && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 rounded px-1.5 py-0.5 shrink-0">
                      <RefreshCw className="w-3 h-3" />
                      Período complementar
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {candidatura.arquivos.filter(a => a.categoria === "COMPLEMENTAR").length > 0 && (
        <Card className="border-amber-300">
          <CardHeader><CardTitle className="text-amber-800">Documentação Complementar</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {candidatura.arquivos.filter(a => a.categoria === "COMPLEMENTAR").map((arq) => (
                <li key={arq.id} className="flex items-center gap-2 min-w-0">
                  <VisualizadorArquivo
                    id={arq.id}
                    nome={arq.nome}
                    tipo={arq.tipo}
                    label={arq.nome}
                    url={`${BASE_PATH}/api/aiuacp/arquivos/${arq.id}`}
                    className="flex-1 min-w-0"
                  />
                  <span className="text-xs text-muted-foreground shrink-0">{format(new Date(arq.criadoEm), "dd/MM/yyyy", { locale: ptBR })}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {candidatura.usuario.candidaturas.length > 0 && (
        <Card className="border-slate-300 dark:border-slate-600">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <History className="h-5 w-5" />
              Histórico de Inscrições Anteriores
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Inscrições anteriores desta entidade — visível apenas para a comissão.
            </p>
            {candidatura.usuario.candidaturas.map((hist) => (
              <div key={hist.id} className="flex items-center justify-between gap-4 rounded-md border px-4 py-3 text-sm">
                <div className="space-y-0.5">
                  <p className="font-medium">
                    Rodada {hist.rodada} — {hist.organizacao?.razaoSocial ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {hist.organizacao?.cnpj} · {hist.organizacao?.segmento}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Inscrito em {format(new Date(hist.criadoEm), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </p>
                  {hist.candidatos.map((c) => (
                    <p key={c.id} className="text-xs text-muted-foreground">
                      {c.tipoCandidato === "TITULAR" ? "Titular" : "Suplente"}: {c.nome} — CPF: {c.cpf}
                    </p>
                  ))}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <EnumBadge info={getInfo(STATUS_INFO, hist.status)} className="text-xs" />
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/aiuacp/candidaturas/${hist.id}`}>Ver</Link>
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {candidatura.candidatos.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Candidatos</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            {candidatura.candidatos.map((c) => (
              <div key={c.id} className="border rounded-lg p-4 space-y-3">
                <EnumBadge info={getInfo(TIPO_CANDIDATO_INFO, c.tipoCandidato)} />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Nome</p>
                    <p className="font-medium">{c.nome}{c.nomeSocial ? ` (${c.nomeSocial})` : ""}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">CPF</p>
                    <p className="font-medium">{c.cpf}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">E-mail</p>
                    <p className="font-medium">{c.email}</p>
                  </div>
                  {c.telefone && (
                    <div>
                      <p className="text-muted-foreground">Telefone</p>
                      <p className="font-medium">{c.telefone}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-muted-foreground">Nascimento</p>
                    <p className="font-medium">{formatDateBR(c.dataNascimento)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Gênero</p>
                    <p className="font-medium">{generoLabel[c.genero] ?? c.genero}</p>
                  </div>
                  {c.tituloEleitor && (
                    <div>
                      <p className="text-muted-foreground">Título de Eleitor</p>
                      <p className="font-medium">{c.tituloEleitor}</p>
                    </div>
                  )}
                  {c.domicilioEleitoral && (
                    <div>
                      <p className="text-muted-foreground">Domicílio Eleitoral</p>
                      <p className="font-medium">{c.domicilioEleitoral}</p>
                    </div>
                  )}
                </div>
                {c.arquivos.length > 0 && (
                  <div>
                    <p className="text-muted-foreground text-sm mb-2">Documentos</p>
                    <ul className="space-y-1.5">
                      {c.arquivos.map((arq) => (
                        <li key={arq.id} className="flex items-center gap-2 min-w-0">
                          <VisualizadorArquivo
                            id={arq.id}
                            nome={arq.nome}
                            tipo={arq.tipo}
                            label={`${categoriaLabel[arq.categoria] ?? arq.categoria} — ${arq.nome}`}
                            url={`${BASE_PATH}/api/aiuacp/arquivos/${arq.id}`}
                            className="flex-1 min-w-0"
                          />
                          <span className="text-xs text-muted-foreground shrink-0">{format(new Date(arq.atualizadoEm), "dd/MM/yyyy", { locale: ptBR })}</span>
                          {isComplementar(new Date(arq.atualizadoEm)) && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 rounded px-1.5 py-0.5 shrink-0">
                              <RefreshCw className="w-3 h-3" />
                              Período complementar
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Anexos Preenchidos</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-3">
            Gerados automaticamente com os dados da candidatura, a partir dos documentos acima.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <a href={`${BASE_PATH}/api/aiuacp/anexos/i?candidaturaId=${candidatura.id}`} target="_blank" rel="noopener noreferrer">
                <FileDown className="h-4 w-4 mr-1.5" />
                Anexo I
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={`${BASE_PATH}/api/aiuacp/anexos/ii?candidaturaId=${candidatura.id}`} target="_blank" rel="noopener noreferrer">
                <FileDown className="h-4 w-4 mr-1.5" />
                Anexo II
              </a>
            </Button>
            {org?.fazParteChapa && (
              <Button asChild variant="outline" size="sm">
                <a href={`${BASE_PATH}/api/aiuacp/anexos/iv?candidaturaId=${candidatura.id}`} target="_blank" rel="noopener noreferrer">
                  <FileDown className="h-4 w-4 mr-1.5" />
                  Anexo IV
                </a>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
