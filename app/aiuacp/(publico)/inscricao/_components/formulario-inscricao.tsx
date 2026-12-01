"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight, Check, SkipForward, RotateCcw, Trash2, HardDrive, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

import {
  formularioAiuacpSchema,
  type FormularioAiuacpData,
  type EntidadeCandidataAiuacpData,
  type EntidadeEleitoraAiuacpData,
  type EntidadeParceiraChapaAiuacpData,
  type CandidatoAiuacpData,
} from "@/lib/schemas/formulario-aiuacp";

import EtapaTipoInscricaoAiuacp, { criarEtapaTipoInscricao } from "./etapas/etapa-tipo-inscricao";
import EtapaSegmentoAiuacp, { criarEtapaSegmento } from "./etapas/etapa-segmento";
import { EtapaDadosEntidadeCandidata, EtapaDadosEntidadeEleitora } from "./etapas/etapa-dados-entidade";
import { EtapaEnderecoCandidata, EtapaEnderecoEleitora } from "./etapas/etapa-endereco-entidade";
import { EtapaDadosTitular, EtapaDadosSuplente, EtapaDadosCandidatoParceiro } from "./etapas/etapa-dados-candidato";
import EtapaArquivoUnico, { criarEtapaDocumento, criarEtapaFoto } from "./etapas/etapa-arquivo-unico";
import EtapaChapaAiuacp from "./etapas/etapa-chapa";
import EtapaProcuradorAiuacp from "./etapas/etapa-procurador";
import EtapaEntidadeParceira from "./etapas/etapa-entidade-parceira";
import EtapaRevisaoDadosAiuacp from "./etapas/etapa-revisao-dados";

// ---------------------------------------------------------------------------
// Tamanho total dos arquivos
// ---------------------------------------------------------------------------

const ALL_DOC_FIELDS: (keyof FormularioAiuacpData)[] = [
  "candEntRequerimento", "candEntDeclaracaoAtuacao", "candEntComprovanteEndereco", "candEntEstatuto",
  "candEntAtaEleicao", "candEntCnpj",
  "titularIdentidade", "titularCpfDoc", "titularFoto", "titularTituloEleitor",
  "suplenteIdentidade", "suplenteCpfDoc", "suplenteFoto", "suplenteTituloEleitor",
  "eleitEntRequerimento", "eleitEntDeclaracaoAtuacao", "eleitEntComprovanteEndereco", "eleitEntEstatuto",
  "eleitEntAtaEleicao", "eleitEntCnpj",
  "eleitRepIdentidade", "eleitRepCpfDoc", "eleitRepTituloEleitor",
  "chapaAnexoIV", "chapaParceiraEstatuto", "chapaParceiraAtaEleicao", "chapaParceiraCnpjDoc",
  "chapaParceiraDeclaracaoAtuacao", "chapaParceiraComprovanteEndereco",
  "parceiraCandIdentidade", "parceiraCandCpfDoc", "parceiraCandFoto", "parceiraCandTituloEleitor",
  "procuracaoAnexoIII",
];

const SEGMENTOS_COM_ENDERECO = ["MOVIMENTO_MORADIA", "ASSOCIACAO_BAIRRO"];

// ---------------------------------------------------------------------------
// Links para os anexos do edital (public/aiuacp/editais/anexos)
// ---------------------------------------------------------------------------

const ANEXO_URL = {
  I: `/aiuacp/editais/anexos/${encodeURIComponent("Anexo I - Requerimento de Inscrição.pdf")}`,
  II: `/aiuacp/editais/anexos/${encodeURIComponent("Anexo II - Comprovação de Atuação.pdf")}`,
  III: `/aiuacp/editais/anexos/${encodeURIComponent("Anexo III - Requerimento de Inscrição Entidade Eleitora.pdf")}`,
  IV: `/aiuacp/editais/anexos/${encodeURIComponent("Anexo IV - Requerimento de Inscrição de Chapa.pdf")}`,
};

function linkAnexo(numero: keyof typeof ANEXO_URL, texto: string) {
  return `<a href="${ANEXO_URL[numero]}" target="_blank" rel="noopener noreferrer" class="text-primary underline">${texto}</a>`;
}

const LIMITE_UPLOAD_BYTES = 250 * 1024 * 1024;

function formatarTamanhoArquivo(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ---------------------------------------------------------------------------
// Preenchimento de dados de teste (apenas fora de produção)
// ---------------------------------------------------------------------------

const PNG_1X1_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

function gerarArquivoFake(nome: string): File {
  const binario = atob(PNG_1X1_BASE64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return new File([bytes], nome, { type: "image/png" });
}

function calcDigitoSequencial(nums: number[]): number {
  let soma = 0;
  for (let i = 0; i < nums.length; i++) soma += nums[i] * (nums.length + 1 - i);
  const r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

function gerarCPFTeste(): string {
  const base = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const d1 = calcDigitoSequencial(base);
  const d2 = calcDigitoSequencial([...base, d1]);
  const d = [...base, d1, d2].join("");
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function pesoCiclicoCnpj(tamanho: number): number[] {
  const pesos: number[] = [];
  let pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    pesos.push(pos--);
    if (pos < 2) pos = 9;
  }
  return pesos;
}

function calcDigitoCnpj(nums: number[]): number {
  const pesos = pesoCiclicoCnpj(nums.length);
  const soma = nums.reduce((acc, n, i) => acc + n * pesos[i], 0);
  const r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

function gerarCNPJTeste(): string {
  const base = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10));
  const d1 = calcDigitoCnpj(base);
  const d2 = calcDigitoCnpj([...base, d1]);
  const d = [...base, d1, d2].join("");
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

function gerarCandidatoTeste(papel: "Titular" | "Suplente", genero: "FEMININO" | "MASCULINO", tag: number): CandidatoAiuacpData {
  return {
    nome: `${papel === "Titular" ? "Maria" : "João"} Teste ${papel} ${tag}`,
    nomeSocial: "",
    genero,
    dataNascimento: papel === "Titular" ? "15/05/1985" : "20/08/1980",
    cpf: gerarCPFTeste(),
    tituloEleitor: "123456789012",
    domicilioEleitoral: "São Paulo/SP",
    email: `${papel.toLowerCase()}.${tag}@example.com`,
    telefone: "(11) 98888-7777",
  };
}

// ---------------------------------------------------------------------------
// Rascunho local (localStorage)
// ---------------------------------------------------------------------------

const CACHE_KEY = "aiuacp:inscricao:rascunho";
type Rascunho = { step: number; valores: Partial<FormularioAiuacpData> };

function salvarRascunho(step: number, valores: FormularioAiuacpData) {
  try {
    const serializavel = JSON.parse(JSON.stringify(valores, (_k, v) => v instanceof File ? undefined : v)) as Partial<FormularioAiuacpData>;
    localStorage.setItem(CACHE_KEY, JSON.stringify({ step, valores: serializavel }));
  } catch { /* silencioso */ }
}

function carregarRascunho(): Rascunho | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Rascunho;
  } catch { return null; }
}

function limparRascunho() {
  try { localStorage.removeItem(CACHE_KEY); } catch { /* silencioso */ }
}

// ---------------------------------------------------------------------------
// Tipos de step
// ---------------------------------------------------------------------------

type StepType = "tipoInscricao" | "segmento" | "entidadeCandidata" | "enderecoCandidata" | "entidadeEleitora" | "enderecoEleitora" | "titular" | "suplente" | "chapa" | "entidadeParceira" | "candidatoParceiro" | "procurador" | "doc" | "revisao";

type StepDef = {
  titulo: string;
  descricao: string;
  component: React.ComponentType;
  type: StepType;
  docField?: keyof FormularioAiuacpData;
  obrigatorio?: boolean;
  soParaCandidata?: boolean;
  soParaEleitora?: boolean;
  somenteSegmentos?: string[];
  somenteSeChapa?: boolean;
  somenteSeNaoChapa?: boolean;
  somenteSeProcurador?: boolean;
  // Para os steps "titular"/"suplente": só exibe esse papel quando a entidade o fornece
  // (sempre, se não é chapa; só o papel escolhido, se é chapa).
  papelProprio?: "TITULAR" | "SUPLENTE";
};

// ---------------------------------------------------------------------------
// Documentos — Candidata
// ---------------------------------------------------------------------------

const DOCS_CAND_ENTIDADE: StepDef[] = [
  {
    titulo: "Documentos da Entidade",
    descricao: "Requerimento de Inscrição",
    component: criarEtapaDocumento(
      "candEntRequerimento",
      "Requerimento de Inscrição Candidatos (Anexo I)",
      `Requerimento com todos os campos preenchidos, assinado pelo representante legal da entidade e pelos candidatos titular e suplente, conforme modelo do ${linkAnexo("I", "Anexo I deste Edital")}.`
    ),
    type: "doc",
    docField: "candEntRequerimento",
    soParaCandidata: true
  },
  {
    titulo: "Documentos da Entidade",
    descricao: "Comprovação de Atuação na Região",
    component: criarEtapaDocumento(
      "candEntDeclaracaoAtuacao",
      "Comprovação de Atuação na Região (Anexo II)",
      `Documentação comprobatória da efetiva realização de projetos no perímetro da AIU-ACP nos últimos 2 (dois) anos, contados retroativamente à publicação deste edital (atas de reuniões, relatórios de atividades, registros fotográficos e/ou outros documentos), conforme modelo do ${linkAnexo("II", "Anexo II deste Edital")}.`
    ),
    type: "doc",
    docField: "candEntDeclaracaoAtuacao",
    soParaCandidata: true
  },
  {
    titulo: "Documentos da Entidade",
    descricao: "Comprovante de Endereço da Sede",
    component: criarEtapaDocumento(
      "candEntComprovanteEndereco",
      "Comprovante de Endereço da Sede",
      "Comprovante do endereço da sede da entidade, exigido para os segmentos Movimento de Moradia e Associação de Bairro (a atuação, nesses casos, é comprovada pela sede dentro do perímetro da AIU-ACP)."
    ),
    type: "doc",
    docField: "candEntComprovanteEndereco",
    soParaCandidata: true,
    somenteSegmentos: SEGMENTOS_COM_ENDERECO,
  },
  {
    titulo: "Documentos da Entidade",
    descricao: "Estatuto Social",
    component: criarEtapaDocumento(
      "candEntEstatuto",
      "Estatuto Social da Entidade",
      "Estatuto Social, devidamente registrado em cartório, comprovando ao menos 02 (dois) anos de existência, contados retroativamente à publicação deste edital;"
    ),
    type: "doc",
    docField: "candEntEstatuto",
    soParaCandidata: true
  },
  {
    titulo: "Documentos da Entidade",
    descricao: "Ata de Eleição da Diretoria",
    component: criarEtapaDocumento(
      "candEntAtaEleicao",
      "Ata de Eleição da Diretoria Atual",
      "Ata da última eleição dos(as) representantes legais com mandato em vigor, devidamente registrada em cartório;"
    ),
    type: "doc",
    docField: "candEntAtaEleicao",
    soParaCandidata: true
  },
  {
    titulo: "Documentos da Entidade",
    descricao: "Comprovante de CNPJ",
    component: criarEtapaDocumento(
      "candEntCnpj",
      "Comprovante de Inscrição e de Situação Cadastral do CNPJ",
      "Comprovante emitido nos 30 (trinta) dias anteriores à data de inscrição, que comprove objeto social compatível com o Estatuto/Ata apresentados, sede no Município de São Paulo, abertura há no mínimo 2 anos e situação cadastral ativa. Pode ser obtido em: <a href='https://www.gov.br/receitafederal' class='text-primary underline' target='_blank'>gov.br/receitafederal</a>"
    ),
    type: "doc",
    docField: "candEntCnpj",
    soParaCandidata: true
  },
];

const DOCS_TITULAR: StepDef[] = [
  { 
    titulo: "Documentos do Titular", 
    descricao: "Documento de Identidade", 
    component: criarEtapaDocumento(
      "titularIdentidade", 
      "Documento de Identificação do Titular", 
      "Cópia simples de documento de identificação oficial com foto, expedido por autoridade nacional ou estrangeira;"
    ), 
    type: "doc",
    docField: "titularIdentidade",
    soParaCandidata: true,
    papelProprio: "TITULAR",
  },
  {
    titulo: "Documentos do Titular",
    descricao: "Título de Eleitor",
    component: criarEtapaDocumento(
      "titularTituloEleitor",
      "Título de Eleitor do Titular",
      "Cópia simples do título de eleitor em situação regular e com domicílio na cidade de São Paulo/SP."
    ),
    type: "doc",
    docField: "titularTituloEleitor",
    soParaCandidata: true,
    papelProprio: "TITULAR",
  },
  {
    titulo: "Documentos do Titular",
    descricao: "CPF",
    component: criarEtapaDocumento(
      "titularCpfDoc",
      "Certidão Atualizada do CPF do Titular",
      "Certidão atualizada do CPF, que pode ser obtida através do link: <a href='https://servicos.receita.fazenda.gov.br/Servicos/CPF/ConsultaSituacao/ConsultaPublica.asp' class='text-primary underline' target='_blank'>servicos.receita.fazenda.gov.br</a>"
    ),
    type: "doc",
    docField: "titularCpfDoc",
    soParaCandidata: true,
    papelProprio: "TITULAR",
  },
  {
    titulo: "Documentos do Titular",
    descricao: "Foto 3×4",
    component: criarEtapaFoto(
      "titularFoto",
      "Foto do Titular",
      "01 (uma) fotografia individual recente, tamanho 3x4, com fundo branco;"
    ),
    type: "doc",
    docField: "titularFoto",
    soParaCandidata: true,
    papelProprio: "TITULAR",
  },
];

const DOCS_SUPLENTE: StepDef[] = [
  { 
    titulo: "Documentos do Suplente", 
    descricao: "Documento de Identidade", 
    component: criarEtapaDocumento(
      "suplenteIdentidade", 
      "Documento de Identificação do Suplente", 
      "Cópia simples de documento de identificação oficial com foto, expedido por autoridade nacional ou estrangeira;"
    ), 
    type: "doc",
    docField: "suplenteIdentidade",
    soParaCandidata: true,
    papelProprio: "SUPLENTE",
  },
  {
    titulo: "Documentos do Suplente",
    descricao: "Título de Eleitor",
    component: criarEtapaDocumento(
      "suplenteTituloEleitor",
      "Título de Eleitor do Suplente",
      "Cópia simples do título de eleitor em situação regular e com domicílio na cidade de São Paulo/SP."
    ),
    type: "doc",
    docField: "suplenteTituloEleitor",
    soParaCandidata: true,
    papelProprio: "SUPLENTE",
  },
  {
    titulo: "Documentos do Suplente",
    descricao: "CPF",
    component: criarEtapaDocumento(
      "suplenteCpfDoc",
      "Certidão Atualizada do CPF do Suplente",
      "Certidão atualizada do CPF, que pode ser obtida através do link: <a href='https://servicos.receita.fazenda.gov.br/Servicos/CPF/ConsultaSituacao/ConsultaPublica.asp' class='text-primary underline' target='_blank'>servicos.receita.fazenda.gov.br</a>"
    ),
    type: "doc",
    docField: "suplenteCpfDoc",
    soParaCandidata: true,
    papelProprio: "SUPLENTE",
  },
  {
    titulo: "Documentos do Suplente",
    descricao: "Foto 3×4",
    component: criarEtapaFoto(
      "suplenteFoto",
      "Foto do Suplente",
      "01 (uma) fotografia individual recente, tamanho 3x4, com fundo branco;"
    ),
    type: "doc",
    docField: "suplenteFoto",
    soParaCandidata: true,
    papelProprio: "SUPLENTE",
  },
];

// ---------------------------------------------------------------------------
// Procurador para a Assembleia (Art. 3º §3º)
// ---------------------------------------------------------------------------

const DOCS_PROCURADOR: StepDef[] = [
  {
    titulo: "Procuração para a Assembleia",
    descricao: "Anexo III + Procuração",
    component: criarEtapaDocumento(
      "procuracaoAnexoIII",
      "Anexo III + Procuração para a Assembleia",
      `Anexo assinado com a procuração outorgada pelo representante legal ao(à) procurador(a) indicado(a), conforme modelo do ${linkAnexo("III", "Anexo III deste Edital")}.`
    ),
    type: "doc", docField: "procuracaoAnexoIII", soParaCandidata: true, somenteSeProcurador: true,
  },
];

// ---------------------------------------------------------------------------
// Chapa — Entidade e Candidato(a) Parceiros
// ---------------------------------------------------------------------------

const DOCS_CHAPA: StepDef[] = [
  {
    titulo: "Anexo IV",
    descricao: "Requerimento de Inscrição de Chapa",
    component: criarEtapaDocumento(
      "chapaAnexoIV",
      "Anexo IV — Requerimento de Inscrição de Chapa",
      `Requerimento único assinado pelos representantes legais das duas entidades e pelos candidatos titular e suplente, conforme modelo do ${linkAnexo("IV", "Anexo IV deste Edital")}.`
    ),
    type: "doc", docField: "chapaAnexoIV", somenteSeChapa: true,
  },
  {
    titulo: "Documentos da Entidade Parceira",
    descricao: "Estatuto Social",
    component: criarEtapaDocumento("chapaParceiraEstatuto", "Estatuto Social da Entidade Parceira", "Estatuto Social, devidamente registrado em cartório, comprovando ao menos 02 (dois) anos de existência."),
    type: "doc", docField: "chapaParceiraEstatuto", somenteSeChapa: true,
  },
  {
    titulo: "Documentos da Entidade Parceira",
    descricao: "Ata de Eleição da Diretoria",
    component: criarEtapaDocumento("chapaParceiraAtaEleicao", "Ata de Eleição da Diretoria Atual da Entidade Parceira", "Ata da última eleição dos(as) representantes legais com mandato em vigor, devidamente registrada em cartório."),
    type: "doc", docField: "chapaParceiraAtaEleicao", somenteSeChapa: true,
  },
  {
    titulo: "Documentos da Entidade Parceira",
    descricao: "Comprovante de CNPJ",
    component: criarEtapaDocumento("chapaParceiraCnpjDoc", "Comprovante de Inscrição e de Situação Cadastral do CNPJ da Entidade Parceira", "Comprovante emitido nos 30 (trinta) dias anteriores à data de inscrição."),
    type: "doc", docField: "chapaParceiraCnpjDoc", somenteSeChapa: true,
  },
  {
    titulo: "Documentos da Entidade Parceira",
    descricao: "Comprovação de Atuação na Região",
    component: criarEtapaDocumento("chapaParceiraDeclaracaoAtuacao", "Comprovação de Atuação na Região — Entidade Parceira (Anexo II)", `Documentação comprobatória da efetiva realização de projetos da entidade parceira no perímetro da AIU-ACP nos últimos 2 (dois) anos, conforme modelo do ${linkAnexo("II", "Anexo II deste Edital")}.`),
    type: "doc", docField: "chapaParceiraDeclaracaoAtuacao", somenteSeChapa: true,
  },
  {
    titulo: "Documentos da Entidade Parceira",
    descricao: "Comprovante de Endereço da Sede",
    component: criarEtapaDocumento("chapaParceiraComprovanteEndereco", "Comprovante de Endereço da Sede da Entidade Parceira", "Exigido quando o segmento da chapa é Movimento de Moradia ou Associação de Bairro."),
    type: "doc", docField: "chapaParceiraComprovanteEndereco", somenteSeChapa: true, somenteSegmentos: SEGMENTOS_COM_ENDERECO,
  },
];

const DOCS_CANDIDATO_PARCEIRO: StepDef[] = [
  {
    titulo: "Documentos do(a) Candidato(a) Parceiro(a)",
    descricao: "Documento de Identidade",
    component: criarEtapaDocumento("parceiraCandIdentidade", "Documento de Identificação", "Cópia simples de documento de identificação oficial com foto, expedido por autoridade nacional ou estrangeira."),
    type: "doc", docField: "parceiraCandIdentidade", somenteSeChapa: true,
  },
  {
    titulo: "Documentos do(a) Candidato(a) Parceiro(a)",
    descricao: "CPF",
    component: criarEtapaDocumento("parceiraCandCpfDoc", "Certidão Atualizada do CPF", "Certidão atualizada do CPF, que pode ser obtida através do link: <a href='https://servicos.receita.fazenda.gov.br/Servicos/CPF/ConsultaSituacao/ConsultaPublica.asp' class='text-primary underline' target='_blank'>servicos.receita.fazenda.gov.br</a>"),
    type: "doc", docField: "parceiraCandCpfDoc", somenteSeChapa: true,
  },
  {
    titulo: "Documentos do(a) Candidato(a) Parceiro(a)",
    descricao: "Foto 3×4",
    component: criarEtapaFoto("parceiraCandFoto", "Foto do(a) Candidato(a) Parceiro(a)", "01 (uma) fotografia individual recente, tamanho 3x4, com fundo branco."),
    type: "doc", docField: "parceiraCandFoto", somenteSeChapa: true,
  },
  {
    titulo: "Documentos do(a) Candidato(a) Parceiro(a)",
    descricao: "Título de Eleitor",
    component: criarEtapaDocumento("parceiraCandTituloEleitor", "Título de Eleitor do(a) Candidato(a) Parceiro(a)", "Cópia simples do título de eleitor em situação regular e com domicílio eleitoral na cidade de São Paulo/SP."),
    type: "doc", docField: "parceiraCandTituloEleitor", somenteSeChapa: true,
  },
];

// ---------------------------------------------------------------------------
// Documentos — Eleitora
// ---------------------------------------------------------------------------

const DOCS_ELEIT_ENTIDADE: StepDef[] = [
  { titulo: "Documentos da Entidade", descricao: "Requerimento de Inscrição como Eleitor", component: criarEtapaDocumento("eleitEntRequerimento", "Requerimento de Inscrição para Eleitores (Anexo III)", `Requerimento de inscrição para eleitores, conforme modelo do ${linkAnexo("III", "Anexo III deste Edital")}.`), type: "doc", docField: "eleitEntRequerimento", soParaEleitora: true },
  { titulo: "Documentos da Entidade", descricao: "Comprovação de Atuação na Região", component: criarEtapaDocumento("eleitEntDeclaracaoAtuacao", "Comprovação de Atuação na Região (Anexo II)", `Documentação comprobatória da efetiva realização de projetos no perímetro da AIU-ACP nos últimos 2 (dois) anos, contados retroativamente à publicação deste edital (atas de reuniões, relatórios de atividades, registros fotográficos e/ou outros documentos), conforme modelo do ${linkAnexo("II", "Anexo II deste Edital")}.`), type: "doc", docField: "eleitEntDeclaracaoAtuacao", soParaEleitora: true },
  { titulo: "Documentos da Entidade", descricao: "Comprovante de Endereço da Sede", component: criarEtapaDocumento("eleitEntComprovanteEndereco", "Comprovante de Endereço da Sede", "Comprovante do endereço da sede da entidade, exigido para os segmentos Movimento de Moradia e Associação de Bairro."), type: "doc", docField: "eleitEntComprovanteEndereco", soParaEleitora: true, somenteSegmentos: SEGMENTOS_COM_ENDERECO },
  { titulo: "Documentos da Entidade", descricao: "Estatuto Social", component: criarEtapaDocumento("eleitEntEstatuto", "Estatuto Social da Entidade", "Estatuto Social, devidamente registrado em cartório, comprovando ao menos 02 (dois) anos de existência, contados retroativamente à publicação deste edital."), type: "doc", docField: "eleitEntEstatuto", soParaEleitora: true },
  { titulo: "Documentos da Entidade", descricao: "Ata de Eleição da Diretoria", component: criarEtapaDocumento("eleitEntAtaEleicao", "Ata de Eleição da Diretoria Atual", "Ata da última eleição dos(as) representantes legais com mandato em vigor, devidamente registrada em cartório."), type: "doc", docField: "eleitEntAtaEleicao", soParaEleitora: true },
  { titulo: "Documentos da Entidade", descricao: "Comprovante de CNPJ", component: criarEtapaDocumento("eleitEntCnpj", "Comprovante de Inscrição e de Situação Cadastral do CNPJ", "Comprovante emitido nos 30 (trinta) dias anteriores à data de inscrição, comprovando sede no Município de São Paulo, abertura há no mínimo 2 anos e situação cadastral ativa.", ["Pode ser obtido em gov.br/receitafederal"]), type: "doc", docField: "eleitEntCnpj", soParaEleitora: true },
];

const DOCS_ELEIT_REP: StepDef[] = [
  { titulo: "Documentos do Representante Legal", descricao: "Documento de Identidade", component: criarEtapaDocumento("eleitRepIdentidade", "Documento de Identificação do Representante Legal", "Cópia simples de documento de identificação oficial com foto do representante legal da entidade eleitora."), type: "doc", docField: "eleitRepIdentidade", soParaEleitora: true },
  { titulo: "Documentos do Representante Legal", descricao: "CPF", component: criarEtapaDocumento("eleitRepCpfDoc", "Certidão Atualizada do CPF do Representante Legal", "Certidão atualizada do CPF, que pode ser obtida através do link: <a href='https://servicos.receita.fazenda.gov.br/Servicos/CPF/ConsultaSituacao/ConsultaPublica.asp' class='text-primary underline' target='_blank'>servicos.receita.fazenda.gov.br</a>"), type: "doc", docField: "eleitRepCpfDoc", soParaEleitora: true },
  { titulo: "Documentos do Representante Legal", descricao: "Título de Eleitor", component: criarEtapaDocumento("eleitRepTituloEleitor", "Título de Eleitor do Representante Legal", "Cópia simples do título de eleitor em situação regular e com domicílio eleitoral na cidade de São Paulo/SP."), type: "doc", docField: "eleitRepTituloEleitor", soParaEleitora: true },
];

// ---------------------------------------------------------------------------
// Todos os steps
// ---------------------------------------------------------------------------

const ALL_STEPS: StepDef[] = [
  { titulo: "Tipo de Inscrição", descricao: "Selecione se a entidade se inscreverá como candidata ou apenas como eleitora", component: EtapaTipoInscricaoAiuacp, type: "tipoInscricao" },
  { titulo: "Segmento da Entidade", descricao: "Selecione o segmento ao qual a entidade pertence", component: EtapaSegmentoAiuacp, type: "segmento" },
  // CANDIDATA
  { titulo: "Formação de Chapa (Art. 3º)", descricao: "Informe se esta candidatura é uma chapa em conjunto com outra entidade", component: EtapaChapaAiuacp, type: "chapa", soParaCandidata: true },
  { titulo: "Dados da Entidade Candidata", descricao: "Preencha as informações da entidade que se candidata", component: EtapaDadosEntidadeCandidata, type: "entidadeCandidata", soParaCandidata: true },
  { titulo: "Endereço da Sede", descricao: "Informe o endereço completo da sede da entidade candidata", component: EtapaEnderecoCandidata, type: "enderecoCandidata", soParaCandidata: true },
  { titulo: "Dados do Candidato Titular", descricao: "Informe os dados do representante titular da entidade", component: EtapaDadosTitular, type: "titular", soParaCandidata: true, papelProprio: "TITULAR" },
  { titulo: "Dados do Candidato Suplente", descricao: "Informe os dados do representante suplente da entidade", component: EtapaDadosSuplente, type: "suplente", soParaCandidata: true, papelProprio: "SUPLENTE" },
  { titulo: "Dados da Entidade Parceira", descricao: "Informe os dados da entidade que compõe a chapa com a sua", component: EtapaEntidadeParceira, type: "entidadeParceira", soParaCandidata: true, somenteSeChapa: true },
  { titulo: "Dados do(a) Candidato(a) Parceiro(a)", descricao: "Informe os dados do(a) candidato(a) indicado(a) pela entidade parceira", component: EtapaDadosCandidatoParceiro, type: "candidatoParceiro", soParaCandidata: true, somenteSeChapa: true },
  { titulo: "Procurador para a Assembleia (Art. 3º §3º)", descricao: "Informe se deseja indicar procurador(a), caso a candidatura seja homologada", component: EtapaProcuradorAiuacp, type: "procurador", soParaCandidata: true },
  ...DOCS_CAND_ENTIDADE,
  ...DOCS_TITULAR,
  ...DOCS_SUPLENTE,
  ...DOCS_CHAPA,
  ...DOCS_CANDIDATO_PARCEIRO,
  ...DOCS_PROCURADOR,
  // ELEITORA
  { titulo: "Dados da Entidade Eleitora", descricao: "Preencha as informações da entidade eleitora", component: EtapaDadosEntidadeEleitora, type: "entidadeEleitora", soParaEleitora: true },
  { titulo: "Endereço da Sede", descricao: "Informe o endereço completo da sede da entidade eleitora", component: EtapaEnderecoEleitora, type: "enderecoEleitora", soParaEleitora: true },
  ...DOCS_ELEIT_ENTIDADE,
  ...DOCS_ELEIT_REP,
  // Revisão (sempre último)
  { titulo: "Revisão e Envio", descricao: "Revise todos os dados antes de enviar a inscrição", component: EtapaRevisaoDadosAiuacp, type: "revisao" },
];

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

interface FormularioInscricaoAiuacpProps {
  tipoInicial?: "CANDIDATO" | "ELEITOR";
  tipoForcado?: boolean;
  candidatosVisivel?: boolean;
  eleitoresVisivel?: boolean;
  segmentosHabilitados?: string[];
}

export default function FormularioInscricaoAiuacp({
  tipoInicial, tipoForcado, candidatosVisivel = true, eleitoresVisivel = true, segmentosHabilitados,
}: FormularioInscricaoAiuacpProps) {
  const router = useRouter();

  const methods = useForm<FormularioAiuacpData>({
    resolver: zodResolver(formularioAiuacpSchema),
    mode: "onChange",
    defaultValues: {
      tipoInscricao: tipoInicial,
      entidadeCandidata: {},
      titular: {},
      suplente: {},
      entidadeEleitora: {},
    },
  });

  const { watch, handleSubmit, trigger, formState: { isSubmitting } } = methods;
  const tipoInscricao = watch("tipoInscricao");

  const todosValores = watch();
  const totalBytesArquivos = ALL_DOC_FIELDS.reduce((sum, field) => {
    const file = todosValores[field];
    return file instanceof File ? sum + file.size : sum;
  }, 0);
  const percentualUpload = Math.min((totalBytesArquivos / LIMITE_UPLOAD_BYTES) * 100, 100);
  const statusUpload = totalBytesArquivos > 240 * 1024 * 1024 ? "critico"
    : totalBytesArquivos > 200 * 1024 * 1024 ? "alerta" : "ok";

  const [step, setStep] = useState(0);
  const [mostrarBannerRascunho, setMostrarBannerRascunho] = useState(false);
  const salvarTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const rascunho = carregarRascunho();
    if (!rascunho?.valores?.tipoInscricao) return;
    if (!tipoInicial || rascunho.valores.tipoInscricao === tipoInicial) {
      setMostrarBannerRascunho(true);
    }
  }, [tipoInicial]);

  useEffect(() => {
    const subscription = watch((valores) => {
      if (salvarTimer.current) clearTimeout(salvarTimer.current);
      salvarTimer.current = setTimeout(() => {
        salvarRascunho(step, valores as FormularioAiuacpData);
      }, 800);
    });
    return () => {
      subscription.unsubscribe();
      if (salvarTimer.current) clearTimeout(salvarTimer.current);
    };
  }, [watch, step]);

  const restaurarRascunho = () => {
    const rascunho = carregarRascunho();
    if (!rascunho) return;
    methods.reset(rascunho.valores as FormularioAiuacpData);
    setStep(rascunho.step);
    setMostrarBannerRascunho(false);
    toast.success("Rascunho restaurado. Continue de onde parou.");
  };

  const descartarRascunho = () => {
    limparRascunho();
    setMostrarBannerRascunho(false);
  };

  const preencherTesteCandidata = () => {
    const tag = Math.floor(Math.random() * 9000 + 1000);
    const entidadeCandidata: EntidadeCandidataAiuacpData = {
      razaoSocial: `Associação Teste Arco Pinheiros ${tag}`,
      cnpj: gerarCNPJTeste(),
      segmento: "ASSOCIACAO_BAIRRO",
      dataAbertura: "10/03/2015",
      cep: "05426-100",
      logradouro: "Avenida Pedroso de Moraes",
      numero: "1000",
      complemento: "",
      bairro: "Pinheiros",
      cidade: "São Paulo",
      uf: "SP",
      repNome: `Representante Teste ${tag}`,
      repCpf: gerarCPFTeste(),
      repTituloEleitor: "123456789012",
      repDomicilio: "São Paulo/SP",
      emailEntidade: `entidade.${tag}@example.com`,
      confirmEmailEntidade: `entidade.${tag}@example.com`,
      telefone: "(11) 91234-5678",
      comprovacaoAtuacao: ["ATAS_REUNIOES", "RELATORIOS_EXECUCAO"],
      comprovacaoAtuacaoOutros: "",
      comprovacaoAtuacaoProjetos: `Mutirão de limpeza do Rio Pinheiros realizado em 10/03/2024 e reuniões mensais com moradores da região (teste ${tag}).`,
    };
    methods.reset({
      ...methods.getValues(),
      tipoInscricao: "CANDIDATO",
      entidadeCandidata,
      titular: gerarCandidatoTeste("Titular", "FEMININO", tag),
      suplente: gerarCandidatoTeste("Suplente", "MASCULINO", tag),
      fazParteChapa: false,
      usaProcurador: false,
      candEntRequerimento: gerarArquivoFake("requerimento-teste.png"),
      candEntDeclaracaoAtuacao: gerarArquivoFake("comprovacao-atuacao-teste.png"),
      candEntComprovanteEndereco: gerarArquivoFake("comprovante-endereco-teste.png"),
      candEntEstatuto: gerarArquivoFake("estatuto-teste.png"),
      candEntAtaEleicao: gerarArquivoFake("ata-eleicao-teste.png"),
      candEntCnpj: gerarArquivoFake("cnpj-teste.png"),
      titularIdentidade: gerarArquivoFake("titular-identidade-teste.png"),
      titularCpfDoc: gerarArquivoFake("titular-cpf-teste.png"),
      titularFoto: gerarArquivoFake("titular-foto-teste.png"),
      titularTituloEleitor: gerarArquivoFake("titular-titulo-teste.png"),
      suplenteIdentidade: gerarArquivoFake("suplente-identidade-teste.png"),
      suplenteCpfDoc: gerarArquivoFake("suplente-cpf-teste.png"),
      suplenteFoto: gerarArquivoFake("suplente-foto-teste.png"),
      suplenteTituloEleitor: gerarArquivoFake("suplente-titulo-teste.png"),
    } as FormularioAiuacpData);
    toast.success("Dados de teste preenchidos (candidata). Use \"Próximo\" para avançar pelas etapas.");
  };

  const preencherTesteEleitora = () => {
    const tag = Math.floor(Math.random() * 9000 + 1000);
    const entidadeEleitora: EntidadeEleitoraAiuacpData = {
      razaoSocial: `Entidade Eleitora Teste ${tag}`,
      cnpj: gerarCNPJTeste(),
      segmento: "MOVIMENTO_MORADIA",
      dataAbertura: "05/02/2010",
      cep: "05422-030",
      logradouro: "Rua Teodoro Sampaio",
      numero: "500",
      complemento: "",
      bairro: "Pinheiros",
      cidade: "São Paulo",
      uf: "SP",
      repNome: `Representante Eleitora Teste ${tag}`,
      repCpf: gerarCPFTeste(),
      repTituloEleitor: "987654321098",
      repDomicilio: "São Paulo/SP",
      emailEntidade: `eleitora.${tag}@example.com`,
      confirmEmailEntidade: `eleitora.${tag}@example.com`,
      telefone: "(11) 93456-7890",
      comprovacaoAtuacao: ["COMPROVANTE_ENDERECO", "REGISTROS_FOTOGRAFICOS"],
      comprovacaoAtuacaoOutros: "",
      comprovacaoAtuacaoProjetos: `Assembleias comunitárias e mutirões no bairro desde 2022 (teste ${tag}).`,
    };
    methods.reset({
      ...methods.getValues(),
      tipoInscricao: "ELEITOR",
      entidadeEleitora,
      eleitEntRequerimento: gerarArquivoFake("eleit-requerimento-teste.png"),
      eleitEntDeclaracaoAtuacao: gerarArquivoFake("eleit-comprovacao-atuacao-teste.png"),
      eleitEntComprovanteEndereco: gerarArquivoFake("eleit-comprovante-endereco-teste.png"),
      eleitEntEstatuto: gerarArquivoFake("eleit-estatuto-teste.png"),
      eleitEntAtaEleicao: gerarArquivoFake("eleit-ata-eleicao-teste.png"),
      eleitEntCnpj: gerarArquivoFake("eleit-cnpj-teste.png"),
      eleitRepIdentidade: gerarArquivoFake("eleit-rep-identidade-teste.png"),
      eleitRepCpfDoc: gerarArquivoFake("eleit-rep-cpf-teste.png"),
      eleitRepTituloEleitor: gerarArquivoFake("eleit-rep-titulo-teste.png"),
    } as FormularioAiuacpData);
    toast.success("Dados de teste preenchidos (eleitora). Use \"Próximo\" para avançar pelas etapas.");
  };

  const stepsBase = useMemo(() => {
    const TipoInscricaoFiltrado = criarEtapaTipoInscricao(candidatosVisivel, eleitoresVisivel);
    const SegmentoFiltrado = segmentosHabilitados?.length ? criarEtapaSegmento(segmentosHabilitados) : null;
    return ALL_STEPS.map((s) => {
      if (s.type === "tipoInscricao") return { ...s, component: TipoInscricaoFiltrado };
      if (SegmentoFiltrado && s.type === "segmento") return { ...s, component: SegmentoFiltrado };
      return s;
    });
  }, [candidatosVisivel, eleitoresVisivel, segmentosHabilitados]);

  const segmentoAtual = tipoInscricao === "CANDIDATO"
    ? todosValores.entidadeCandidata?.segmento
    : todosValores.entidadeEleitora?.segmento;

  const fazParteChapa = !!todosValores.fazParteChapa;
  const chapaPapel = todosValores.chapaPapel;
  const usaProcurador = !!todosValores.usaProcurador;

  const activeSteps = useMemo(() => {
    return stepsBase.filter((s) => {
      if (tipoForcado && s.type === "tipoInscricao") return false;
      if (s.soParaCandidata && tipoInscricao !== "CANDIDATO") return false;
      if (s.soParaEleitora && tipoInscricao !== "ELEITOR") return false;
      if (s.somenteSegmentos && !s.somenteSegmentos.includes(segmentoAtual ?? "")) return false;
      if (s.somenteSeChapa && !fazParteChapa) return false;
      if (s.somenteSeNaoChapa && fazParteChapa) return false;
      if (s.somenteSeProcurador && !usaProcurador) return false;
      // Titular/suplente: se é chapa, só mostra o papel que esta entidade está provendo.
      if (s.papelProprio && fazParteChapa && chapaPapel && s.papelProprio !== chapaPapel) return false;
      return true;
    });
  }, [stepsBase, tipoInscricao, tipoForcado, segmentoAtual, fazParteChapa, chapaPapel, usaProcurador]);

  const stepAtual = activeSteps[step] ?? activeSteps[0];
  const progresso = ((step + 1) / activeSteps.length) * 100;
  const isUltimo = step === activeSteps.length - 1;
  const isPrimeiro = step === 0;
  const Componente = stepAtual?.component;

  const getFieldsToValidate = (s: StepDef): string[] => {
    switch (s.type) {
      case "tipoInscricao": return ["tipoInscricao"];
      case "segmento": return tipoInscricao === "CANDIDATO"
        ? ["entidadeCandidata.segmento"]
        : ["entidadeEleitora.segmento"];
      case "entidadeCandidata": return [
        "entidadeCandidata.razaoSocial", "entidadeCandidata.cnpj", "entidadeCandidata.dataAbertura",
        "entidadeCandidata.emailEntidade", "entidadeCandidata.confirmEmailEntidade",
        "entidadeCandidata.repNome", "entidadeCandidata.repCpf",
        "entidadeCandidata.comprovacaoAtuacao", "entidadeCandidata.comprovacaoAtuacaoOutros", "entidadeCandidata.comprovacaoAtuacaoProjetos",
      ];
      case "enderecoCandidata": return [
        "entidadeCandidata.cep", "entidadeCandidata.logradouro", "entidadeCandidata.numero",
        "entidadeCandidata.bairro", "entidadeCandidata.cidade", "entidadeCandidata.uf",
      ];
      case "entidadeEleitora": return [
        "entidadeEleitora.razaoSocial", "entidadeEleitora.cnpj", "entidadeEleitora.dataAbertura",
        "entidadeEleitora.emailEntidade", "entidadeEleitora.confirmEmailEntidade",
        "entidadeEleitora.repNome", "entidadeEleitora.repCpf",
        "entidadeEleitora.comprovacaoAtuacao", "entidadeEleitora.comprovacaoAtuacaoOutros", "entidadeEleitora.comprovacaoAtuacaoProjetos",
      ];
      case "enderecoEleitora": return [
        "entidadeEleitora.cep", "entidadeEleitora.logradouro", "entidadeEleitora.numero",
        "entidadeEleitora.bairro", "entidadeEleitora.cidade", "entidadeEleitora.uf",
      ];
      case "titular": return ["titular"];
      case "suplente": return ["suplente"];
      case "chapa": return ["fazParteChapa", "nomeChapa", "chapaPapel"];
      case "procurador": return ["usaProcurador", "procuradorNome", "procuradorCpf"];
      case "entidadeParceira": return ["entidadeParceira"];
      case "candidatoParceiro": return ["parceiraCandidato"];
      case "doc": return s.docField && s.obrigatorio !== false ? [s.docField] : [];
      default: return [];
    }
  };

  const avancar = async () => {
    const fields = getFieldsToValidate(stepAtual);
    if (fields.length > 0) {
      const ok = await trigger(fields as any);
      if (!ok) return;
    }
    if (!isUltimo) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const voltar = () => {
    if (!isPrimeiro) { setStep(step - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }
  };

  const pular = () => {
    if (!isUltimo) { setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }
  };

  const onSubmit = async (data: FormularioAiuacpData) => {
    const formData = new FormData();
    formData.append("tipoInscricao", data.tipoInscricao);

    if (data.tipoInscricao === "CANDIDATO" && data.entidadeCandidata) {
      const ec = data.entidadeCandidata as EntidadeCandidataAiuacpData;
      const sede = [ec.logradouro, ec.numero, ec.complemento || null, ec.bairro, `${ec.cidade}/${ec.uf}`, `CEP ${ec.cep}`].filter(Boolean).join(", ");
      formData.append("entidadeCandidata.razaoSocial", ec.razaoSocial);
      formData.append("entidadeCandidata.cnpj", ec.cnpj);
      formData.append("entidadeCandidata.segmento", ec.segmento);
      formData.append("entidadeCandidata.dataAbertura", ec.dataAbertura);
      formData.append("entidadeCandidata.sede", sede);
      formData.append("entidadeCandidata.repNome", ec.repNome);
      formData.append("entidadeCandidata.repCpf", ec.repCpf);
      formData.append("entidadeCandidata.repTituloEleitor", ec.repTituloEleitor ?? "");
      formData.append("entidadeCandidata.repDomicilio", ec.repDomicilio ?? "");
      formData.append("entidadeCandidata.emailEntidade", ec.emailEntidade);
      formData.append("entidadeCandidata.telefone", ec.telefone ?? "");
      formData.append("entidadeCandidata.comprovacaoAtuacao", (ec.comprovacaoAtuacao ?? []).join(","));
      formData.append("entidadeCandidata.comprovacaoAtuacaoOutros", ec.comprovacaoAtuacaoOutros ?? "");
      formData.append("entidadeCandidata.comprovacaoAtuacaoProjetos", ec.comprovacaoAtuacaoProjetos ?? "");
      // confirmEmailEntidade is UI-only, not sent

      const appendCandidato = (prefix: string, c: CandidatoAiuacpData | undefined) => {
        if (!c) return;
        formData.append(`${prefix}.nome`, c.nome);
        formData.append(`${prefix}.nomeSocial`, c.nomeSocial ?? "");
        formData.append(`${prefix}.genero`, c.genero);
        formData.append(`${prefix}.dataNascimento`, c.dataNascimento);
        formData.append(`${prefix}.cpf`, c.cpf);
        formData.append(`${prefix}.tituloEleitor`, c.tituloEleitor ?? "");
        formData.append(`${prefix}.domicilioEleitoral`, c.domicilioEleitoral ?? "");
        formData.append(`${prefix}.email`, c.email);
        formData.append(`${prefix}.telefone`, c.telefone ?? "");
      };

      const souTitular = !data.fazParteChapa || data.chapaPapel === "TITULAR";
      const souSuplente = !data.fazParteChapa || data.chapaPapel === "SUPLENTE";

      if (souTitular) appendCandidato("titular", data.titular as CandidatoAiuacpData);
      if (souSuplente) appendCandidato("suplente", data.suplente as CandidatoAiuacpData);

      formData.append("usaProcurador", data.usaProcurador ? "true" : "false");
      if (data.usaProcurador) {
        formData.append("procuradorNome", data.procuradorNome ?? "");
        formData.append("procuradorCpf", data.procuradorCpf ?? "");
        formData.append("procuradorTituloEleitor", data.procuradorTituloEleitor ?? "");
        formData.append("procuradorGenero", data.procuradorGenero ?? "");
        if (data.procuracaoAnexoIII) formData.append("procuracaoAnexoIII", data.procuracaoAnexoIII);
      }

      formData.append("fazParteChapa", data.fazParteChapa ? "true" : "false");
      if (data.fazParteChapa) {
        formData.append("nomeChapa", data.nomeChapa ?? "");
        formData.append("chapaPapel", data.chapaPapel ?? "");

        const ep = data.entidadeParceira as EntidadeParceiraChapaAiuacpData;
        formData.append("entidadeParceira.razaoSocial", ep.razaoSocial);
        formData.append("entidadeParceira.cnpj", ep.cnpj);
        formData.append("entidadeParceira.sede", ep.sede);
        formData.append("entidadeParceira.dataAbertura", ep.dataAbertura);
        formData.append("entidadeParceira.emailEntidade", ep.emailEntidade);
        formData.append("entidadeParceira.telefone", ep.telefone ?? "");
        formData.append("entidadeParceira.repNome", ep.repNome);
        formData.append("entidadeParceira.repCpf", ep.repCpf);
        formData.append("entidadeParceira.repTituloEleitor", ep.repTituloEleitor ?? "");
        formData.append("entidadeParceira.repDomicilio", ep.repDomicilio ?? "");

        // O(a) candidato(a) parceiro(a) ocupa o papel complementar ao desta entidade.
        appendCandidato(data.chapaPapel === "SUPLENTE" ? "titular" : "suplente", data.parceiraCandidato as CandidatoAiuacpData);

        const docsChapa: (keyof FormularioAiuacpData)[] = [
          "chapaAnexoIV", "chapaParceiraEstatuto", "chapaParceiraAtaEleicao",
          "chapaParceiraCnpjDoc", "chapaParceiraDeclaracaoAtuacao", "chapaParceiraComprovanteEndereco",
        ];
        for (const k of docsChapa) {
          const f = data[k] as File | null | undefined;
          if (f) formData.append(k, f);
        }

        const docsCandParceiro: [keyof FormularioAiuacpData, string][] = [
          ["parceiraCandIdentidade", "Identidade"],
          ["parceiraCandCpfDoc", "CpfDoc"],
          ["parceiraCandFoto", "Foto"],
          ["parceiraCandTituloEleitor", "TituloEleitor"],
        ];
        const prefixoParceiro = data.chapaPapel === "SUPLENTE" ? "titular" : "suplente";
        for (const [schemaKey, sufixo] of docsCandParceiro) {
          const f = data[schemaKey] as File | null | undefined;
          if (f) formData.append(`${prefixoParceiro}${sufixo}`, f);
        }
      }

      const docsCandEnt: (keyof FormularioAiuacpData)[] = [
        "candEntRequerimento", "candEntDeclaracaoAtuacao", "candEntComprovanteEndereco",
        "candEntEstatuto", "candEntAtaEleicao", "candEntCnpj",
      ];
      for (const k of docsCandEnt) {
        const f = data[k] as File | null | undefined;
        if (f) formData.append(k, f);
      }

      if (souTitular) {
        const docsTitular: (keyof FormularioAiuacpData)[] = ["titularIdentidade", "titularCpfDoc", "titularFoto", "titularTituloEleitor"];
        for (const k of docsTitular) {
          const f = data[k] as File | null | undefined;
          if (f) formData.append(k, f);
        }
      }

      if (souSuplente) {
        const docsSuplente: (keyof FormularioAiuacpData)[] = ["suplenteIdentidade", "suplenteCpfDoc", "suplenteFoto", "suplenteTituloEleitor"];
        for (const k of docsSuplente) {
          const f = data[k] as File | null | undefined;
          if (f) formData.append(k, f);
        }
      }
    }

    if (data.tipoInscricao === "ELEITOR" && data.entidadeEleitora) {
      const ee = data.entidadeEleitora as EntidadeEleitoraAiuacpData;
      const sede = [ee.logradouro, ee.numero, ee.complemento || null, ee.bairro, `${ee.cidade}/${ee.uf}`, `CEP ${ee.cep}`].filter(Boolean).join(", ");
      formData.append("entidadeEleitora.razaoSocial", ee.razaoSocial);
      formData.append("entidadeEleitora.cnpj", ee.cnpj);
      formData.append("entidadeEleitora.segmento", ee.segmento);
      // Segmento de votação é sempre o mesmo da entidade (Art. 15 §3º do Edital).
      formData.append("entidadeEleitora.segmentoVotacao", ee.segmento);
      formData.append("entidadeEleitora.dataAbertura", ee.dataAbertura);
      formData.append("entidadeEleitora.sede", sede);
      formData.append("entidadeEleitora.repNome", ee.repNome);
      formData.append("entidadeEleitora.repCpf", ee.repCpf);
      formData.append("entidadeEleitora.repTituloEleitor", ee.repTituloEleitor ?? "");
      formData.append("entidadeEleitora.repDomicilio", ee.repDomicilio ?? "");
      formData.append("entidadeEleitora.emailEntidade", ee.emailEntidade);
      formData.append("entidadeEleitora.telefone", ee.telefone ?? "");
      formData.append("entidadeEleitora.comprovacaoAtuacao", (ee.comprovacaoAtuacao ?? []).join(","));
      formData.append("entidadeEleitora.comprovacaoAtuacaoOutros", ee.comprovacaoAtuacaoOutros ?? "");
      formData.append("entidadeEleitora.comprovacaoAtuacaoProjetos", ee.comprovacaoAtuacaoProjetos ?? "");

      const docsEleit: (keyof FormularioAiuacpData)[] = [
        "eleitEntRequerimento", "eleitEntDeclaracaoAtuacao", "eleitEntComprovanteEndereco",
        "eleitEntEstatuto", "eleitEntAtaEleicao", "eleitEntCnpj",
        "eleitRepIdentidade", "eleitRepCpfDoc", "eleitRepTituloEleitor",
      ];
      for (const k of docsEleit) {
        const f = data[k] as File | null | undefined;
        if (f) formData.append(k, f);
      }
    }

    try {
      const res = await fetch("/api/aiuacp/inscricao", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Erro ao enviar inscrição");
        return;
      }
      limparRascunho();
      const protocolo = json.protocolo as string | undefined;
      router.push(protocolo ? `/aiuacp/agradecimento?protocolo=${encodeURIComponent(protocolo)}` : "/aiuacp/agradecimento");
    } catch {
      toast.error("Erro ao enviar inscrição. Tente novamente.");
    }
  };

  if (!stepAtual) return null;

  return (
    <FormProvider {...methods}>
      <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
        {process.env.NODE_ENV !== "production" && (
          <Alert className="border-dashed border-violet-300 bg-violet-50 dark:bg-violet-950/30 max-sm:mx-4">
            <FlaskConical className="h-4 w-4 text-violet-600" />
            <AlertDescription className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-violet-800 dark:text-violet-200 text-sm">
                Modo de testes: preenche o formulário com dados válidos fictícios.
              </span>
              <div className="flex gap-2 sm:ml-auto shrink-0">
                {(!tipoForcado || tipoInicial === "CANDIDATO") && candidatosVisivel && (
                  <Button type="button" size="sm" variant="outline" onClick={preencherTesteCandidata} className="border-violet-400 text-violet-700 hover:bg-violet-100">
                    Preencher: Candidata
                  </Button>
                )}
                {(!tipoForcado || tipoInicial === "ELEITOR") && eleitoresVisivel && (
                  <Button type="button" size="sm" variant="outline" onClick={preencherTesteEleitora} className="border-violet-400 text-violet-700 hover:bg-violet-100">
                    Preencher: Eleitora
                  </Button>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {mostrarBannerRascunho && (
          <Alert className="border-amber-300 bg-amber-50 dark:bg-amber-950/30 max-sm:mx-4">
            <RotateCcw className="h-4 w-4 text-amber-600" />
            <AlertDescription className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-amber-800 dark:text-amber-200 text-sm">
                Encontramos um rascunho salvo da sua inscrição. Deseja continuar de onde parou?
              </span>
              <div className="flex gap-2 sm:ml-auto shrink-0">
                <Button type="button" size="sm" onClick={restaurarRascunho} className="bg-amber-600 hover:bg-amber-700 text-white">
                  Continuar rascunho
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={descartarRascunho} className="text-amber-700">
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Descartar
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-1.5 max-sm:px-8">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Etapa {step + 1} de {activeSteps.length}</span>
            <span>{Math.round(progresso)}%</span>
          </div>
          <Progress value={progresso} className="h-2" />
        </div>

        <Card className="max-sm:rounded-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg">{stepAtual.titulo}</CardTitle>
            <CardDescription className="text-xs sm:text-sm">{stepAtual.descricao}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Componente />
            {(stepAtual.type === "doc" || stepAtual.type === "revisao") && (
              <div className="border rounded-lg px-4 py-3 bg-muted/20 space-y-2 mt-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <HardDrive className="h-3.5 w-3.5" />
                    <span>Total de arquivos anexados</span>
                  </div>
                  <span className={
                    statusUpload === "critico" ? "font-semibold text-destructive" :
                    statusUpload === "alerta" ? "font-semibold text-amber-600 dark:text-amber-400" :
                    "font-medium text-muted-foreground"
                  }>
                    {formatarTamanhoArquivo(totalBytesArquivos)} / 250 MB
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      statusUpload === "critico" ? "bg-destructive" :
                      statusUpload === "alerta" ? "bg-amber-500" :
                      "bg-emerald-500"
                    }`}
                    style={{ width: `${percentualUpload}%` }}
                  />
                </div>
                {statusUpload === "critico" && (
                  <p className="text-xs text-destructive">Atenção: o limite de 250 MB está quase sendo atingido. Reduza o tamanho dos arquivos antes de enviar.</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row items-center gap-2 max-sm:px-4">
          <Button type="button" variant="outline" onClick={voltar} disabled={isPrimeiro} className="w-full sm:w-auto">
            <ChevronLeft className="h-4 w-4 shrink-0" />
            Voltar
          </Button>

          <div className="flex w-full sm:w-auto gap-2 sm:ml-auto">
            {stepAtual.type === "doc" && stepAtual.obrigatorio === false && (
              <Button type="button" variant="ghost" onClick={pular} className="flex-1 sm:flex-none">
                <SkipForward className="h-4 w-4 shrink-0" />
                Pular
              </Button>
            )}

            {isUltimo ? (
              <Button type="button" onClick={() => handleSubmit(onSubmit)()} disabled={isSubmitting} className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700">
                <Check className="h-4 w-4 shrink-0" />
                {isSubmitting ? "Enviando..." : "Enviar Inscrição"}
              </Button>
            ) : (
              <Button type="button" onClick={avancar} className="flex-1 sm:flex-none">
                Próximo
                <ChevronRight className="h-4 w-4 shrink-0" />
              </Button>
            )}
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
