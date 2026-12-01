/**
 * Data limite para inscrições. Definida via variável de ambiente PRAZO_INSCRICAO.
 * Formato esperado: ISO 8601 (ex: "2026-11-30T23:59:59.999Z")
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const APP_URL = process.env.APP_URL ?? "";

export const PRAZO_INSCRICAO = new Date(
  process.env.PRAZO_INSCRICAO ?? "2026-11-30T23:59:59.999Z"
);

export function prazoEncerrado(): boolean {
  return new Date() > PRAZO_INSCRICAO;
}

export const PRAZO_INSCRICAO_REP_MORADIA = new Date(
  process.env.PRAZO_INSCRICAO_REP_MORADIA ?? "2026-06-16T23:59:59.000Z"
);

export function prazoRepMoradiaEncerrado(): boolean {
  return new Date() > PRAZO_INSCRICAO_REP_MORADIA;
}

export const INICIO_INSCRICAO_ELEITORES = new Date(
  process.env.INICIO_INSCRICAO_ELEITORES ?? "2026-06-02T00:00:00.000Z"
);
export const PRAZO_INSCRICAO_ELEITORES = new Date(
  process.env.PRAZO_INSCRICAO_ELEITORES ?? "2026-06-07T23:59:59.000Z"
);

export function periodoInscricaoEleitoresAberto(): boolean {
  const agora = new Date();
  return agora >= INICIO_INSCRICAO_ELEITORES && agora <= PRAZO_INSCRICAO_ELEITORES;
}

export const PRAZO_INSCRICAO_AIUSCE = new Date(
  process.env.PRAZO_INSCRICAO_AIUSCE ?? "2026-05-08T23:59:59.999Z"
);

export function prazoAiusceEncerrado(): boolean {
  return new Date() > PRAZO_INSCRICAO_AIUSCE;
}

export const DOC_COMPLEMENTAR_INICIO = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_INICIO ?? "2026-06-01T00:00:00.000Z"
);
export const DOC_COMPLEMENTAR_FIM = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_FIM ?? "2026-06-15T23:59:59.999Z"
);

export function periodoDocComplementarAberto(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_INICIO && agora <= DOC_COMPLEMENTAR_FIM;
}

export const DOC_COMPLEMENTAR_ELEITOR_INICIO = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_ELEITOR_INICIO ?? "2026-06-20T03:00:00.000Z"
);
export const DOC_COMPLEMENTAR_ELEITOR_FIM = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_ELEITOR_FIM ?? "2026-06-25T02:59:59.999Z"
);

export function periodoDocComplementarEleitorAberto(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_ELEITOR_INICIO && agora <= DOC_COMPLEMENTAR_ELEITOR_FIM;
}

export const DOC_COMPLEMENTAR_INICIO_AIUSCE = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_INICIO_AIUSCE ?? "2026-06-01T00:00:00.000Z"
);
export const DOC_COMPLEMENTAR_FIM_AIUSCE = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_FIM_AIUSCE ?? "2026-06-15T23:59:59.999Z"
);

export function periodoDocComplementarAbertoAiusce(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_INICIO_AIUSCE && agora <= DOC_COMPLEMENTAR_FIM_AIUSCE;
}

// --- AIUVL ---
export const INICIO_INSCRICAO_AIUVL_CANDIDATOS = new Date(
  process.env.INICIO_INSCRICAO_AIUVL_CANDIDATOS ?? "2026-05-07T00:00:00.000Z"
);
export const PRAZO_INSCRICAO_AIUVL_CANDIDATOS = new Date(
  process.env.PRAZO_INSCRICAO_AIUVL_CANDIDATOS ?? "2026-05-21T23:59:59.999Z"
);

export const INICIO_INSCRICAO_AIUVL_ELEITORES = new Date(
  process.env.INICIO_INSCRICAO_AIUVL_ELEITORES ?? "2026-06-15T03:00:00.000Z"
);
export const PRAZO_INSCRICAO_AIUVL_ELEITORES = new Date(
  process.env.PRAZO_INSCRICAO_AIUVL_ELEITORES ?? "2026-06-25T02:59:59.999Z"
);

export function prazoCandidatosAiuvlEncerrado(): boolean {
  return new Date() > PRAZO_INSCRICAO_AIUVL_CANDIDATOS;
}

export function prazoEleitoresAiuvlEncerrado(): boolean {
  return new Date() > PRAZO_INSCRICAO_AIUVL_ELEITORES;
}

export function periodoInscricaoCandidatosAiuvlAberto(): boolean {
  const agora = new Date();
  return agora >= INICIO_INSCRICAO_AIUVL_CANDIDATOS && agora <= PRAZO_INSCRICAO_AIUVL_CANDIDATOS;
}

export function periodoInscricaoEleitoresAiuvlAberto(): boolean {
  const agora = new Date();
  return agora >= INICIO_INSCRICAO_AIUVL_ELEITORES && agora <= PRAZO_INSCRICAO_AIUVL_ELEITORES;
}

export const DOC_COMPLEMENTAR_INICIO_AIUVL = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_INICIO_AIUVL ?? "2026-06-01T00:00:00.000Z"
);
export const DOC_COMPLEMENTAR_FIM_AIUVL = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_FIM_AIUVL ?? "2026-06-15T23:59:59.999Z"
);

export function periodoDocComplementarAbertoAiuvl(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_INICIO_AIUVL && agora <= DOC_COMPLEMENTAR_FIM_AIUVL;
}

export const DOC_COMPLEMENTAR_ELEITOR_INICIO_AIUVL = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_ELEITOR_INICIO_AIUVL ?? "2026-07-01T00:00:00.000Z"
);
export const DOC_COMPLEMENTAR_ELEITOR_FIM_AIUVL = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_ELEITOR_FIM_AIUVL ?? "2026-07-15T23:59:59.999Z"
);

export function periodoDocComplementarEleitorAbertoAiuvl(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_ELEITOR_INICIO_AIUVL && agora <= DOC_COMPLEMENTAR_ELEITOR_FIM_AIUVL;
}

// --- AIUVL Reabertura de Documentação Complementar (Rodada 2) ---
// Restrita a candidaturas com rodada === 2 e status INDEFERIDO.
export const DOC_COMPLEMENTAR_RODADA2_INICIO_AIUVL = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_RODADA2_INICIO_AIUVL ?? "2026-07-03T03:00:00.000Z"
);
export const DOC_COMPLEMENTAR_RODADA2_FIM_AIUVL = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_RODADA2_FIM_AIUVL ?? "2026-07-08T02:59:59.999Z"
);

export function periodoDocComplementarRodada2AbertoAiuvl(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_RODADA2_INICIO_AIUVL && agora <= DOC_COMPLEMENTAR_RODADA2_FIM_AIUVL;
}

// --- AIUVL Reabertura de Inscrições de Candidatos ---
// Chave mestra: AIUVL_REABERTURA_CANDIDATOS_ABERTA=true
// Rodada atual: AIUVL_RODADA_CANDIDATOS=2
// Segmentos habilitados: AIUVL_REABERTURA_SEGMENTOS=ASSOCIACAO_BAIRRO,ENTIDADE_ACADEMICA,REP_EMPRESARIAL
// Datas: INICIO_REABERTURA_AIUVL_CANDIDATOS e PRAZO_REABERTURA_AIUVL_CANDIDATOS (ISO 8601 UTC)

export const AIUVL_REABERTURA_CANDIDATOS_ABERTA =
  process.env.AIUVL_REABERTURA_CANDIDATOS_ABERTA === "true";

export const AIUVL_RODADA_CANDIDATOS = parseInt(
  process.env.AIUVL_RODADA_CANDIDATOS ?? "1",
  10,
);

export const AIUVL_REABERTURA_SEGMENTOS: string[] = (
  process.env.AIUVL_REABERTURA_SEGMENTOS ?? ""
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const INICIO_REABERTURA_AIUVL_CANDIDATOS = new Date(
  process.env.INICIO_REABERTURA_AIUVL_CANDIDATOS ?? "2026-06-15T03:00:00.000Z",
);
export const PRAZO_REABERTURA_AIUVL_CANDIDATOS = new Date(
  process.env.PRAZO_REABERTURA_AIUVL_CANDIDATOS ?? "2026-06-30T02:59:59.999Z",
);

export function periodoReinscricaoCandidatosAiuvlAberto(): boolean {
  if (!AIUVL_REABERTURA_CANDIDATOS_ABERTA) return false;
  const agora = new Date();
  return (
    agora >= INICIO_REABERTURA_AIUVL_CANDIDATOS &&
    agora <= PRAZO_REABERTURA_AIUVL_CANDIDATOS
  );
}

export function segmentoHabilitadoReinscricaoAiuvl(segmento: string): boolean {
  if (AIUVL_REABERTURA_SEGMENTOS.length === 0) return false;
  return AIUVL_REABERTURA_SEGMENTOS.includes(segmento);
}

// --- AIUACP ---
// Datas do Edital nº 001/2026/SPUrbanismo/AIU-ACP:
// candidatos 01/12/2026 a 15/01/2027; eleitores 01/12/2026 a 16/02/2027.
export const INICIO_INSCRICAO_AIUACP_CANDIDATOS = new Date(
  process.env.INICIO_INSCRICAO_AIUACP_CANDIDATOS ?? "2026-12-01T03:00:00.000Z"
);
export const PRAZO_INSCRICAO_AIUACP_CANDIDATOS = new Date(
  process.env.PRAZO_INSCRICAO_AIUACP_CANDIDATOS ?? "2027-01-16T02:59:59.999Z"
);

export const INICIO_INSCRICAO_AIUACP_ELEITORES = new Date(
  process.env.INICIO_INSCRICAO_AIUACP_ELEITORES ?? "2026-12-01T03:00:00.000Z"
);
export const PRAZO_INSCRICAO_AIUACP_ELEITORES = new Date(
  process.env.PRAZO_INSCRICAO_AIUACP_ELEITORES ?? "2027-02-17T02:59:59.999Z"
);

export function prazoCandidatosAiuacpEncerrado(): boolean {
  return new Date() > PRAZO_INSCRICAO_AIUACP_CANDIDATOS;
}

export function prazoEleitoresAiuacpEncerrado(): boolean {
  return new Date() > PRAZO_INSCRICAO_AIUACP_ELEITORES;
}

export function periodoInscricaoCandidatosAiuacpAberto(): boolean {
  const agora = new Date();
  return agora >= INICIO_INSCRICAO_AIUACP_CANDIDATOS && agora <= PRAZO_INSCRICAO_AIUACP_CANDIDATOS;
}

export function periodoInscricaoEleitoresAiuacpAberto(): boolean {
  const agora = new Date();
  return agora >= INICIO_INSCRICAO_AIUACP_ELEITORES && agora <= PRAZO_INSCRICAO_AIUACP_ELEITORES;
}

// Janela para envio de documentação complementar a pedido da Comissão Eleitoral (Art. 9º, §2º do Edital).
// Sem data fixa no edital — ajustável via env quando a Comissão abrir o prazo.
export const DOC_COMPLEMENTAR_INICIO_AIUACP = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_INICIO_AIUACP ?? "2027-01-16T00:00:00.000Z"
);
export const DOC_COMPLEMENTAR_FIM_AIUACP = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_FIM_AIUACP ?? "2027-01-30T23:59:59.999Z"
);

export function periodoDocComplementarAbertoAiuacp(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_INICIO_AIUACP && agora <= DOC_COMPLEMENTAR_FIM_AIUACP;
}

export const DOC_COMPLEMENTAR_ELEITOR_INICIO_AIUACP = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_ELEITOR_INICIO_AIUACP ?? "2027-02-17T00:00:00.000Z"
);
export const DOC_COMPLEMENTAR_ELEITOR_FIM_AIUACP = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_ELEITOR_FIM_AIUACP ?? "2027-03-03T23:59:59.999Z"
);

export function periodoDocComplementarEleitorAbertoAiuacp(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_ELEITOR_INICIO_AIUACP && agora <= DOC_COMPLEMENTAR_ELEITOR_FIM_AIUACP;
}

// Reservado para uma eventual reabertura de inscrições (rodada 2); sem uso até lá.
export const DOC_COMPLEMENTAR_RODADA2_INICIO_AIUACP = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_RODADA2_INICIO_AIUACP ?? "2027-01-16T00:00:00.000Z"
);
export const DOC_COMPLEMENTAR_RODADA2_FIM_AIUACP = new Date(
  process.env.PRAZO_DOC_COMPLEMENTAR_RODADA2_FIM_AIUACP ?? "2027-01-30T23:59:59.999Z"
);

export function periodoDocComplementarRodada2AbertoAiuacp(): boolean {
  const agora = new Date();
  return agora >= DOC_COMPLEMENTAR_RODADA2_INICIO_AIUACP && agora <= DOC_COMPLEMENTAR_RODADA2_FIM_AIUACP;
}

