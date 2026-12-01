import { dbAiuacp as db } from "@/lib/prisma-aiuacp";
import { verificaLimite, verificaPagina } from "@/lib/utils";
import { auth } from "@/auth/aiuacp";
import { sendEmail, emailAtualizacaoStatus, emailsDoEnv } from "@/lib/email";
import { APP_URL } from "@/lib/config";
import type {
  Arquivo, Candidato, Candidatura, Eleitor, OrganizacaoCandidata,
  OrganizacaoEleitora, Status, TipoInscricao, Usuario,
} from "@/lib/generated/aiuacp";

async function isDevSession(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  const usuario = await db.usuario.findUnique({ where: { id: session.user.id } });
  return usuario?.permissao === "DEV";
}

// ---------------------------------------------------------------------------
// Candidaturas (tipoInscricao = CANDIDATO)
// ---------------------------------------------------------------------------

export interface IAiuacpCandidatura extends Candidatura {
  usuario: Usuario;
  organizacao: OrganizacaoCandidata | null;
  candidatos: Candidato[];
  arquivos: { id: string }[];
  _count: { arquivos: number };
}

export interface IAiuacpCandidaturaHistorico extends Candidatura {
  organizacao: OrganizacaoCandidata | null;
  candidatos: Candidato[];
}

export interface IAiuacpCandidaturaDetalhe extends Candidatura {
  usuario: Usuario & { candidaturas: IAiuacpCandidaturaHistorico[] };
  organizacao: (OrganizacaoCandidata & { arquivos: Arquivo[] }) | null;
  candidatos: (Candidato & { arquivos: Arquivo[] })[];
  arquivos: Arquivo[];
}

export interface IAiuacpCandidaturaPaginada {
  data: IAiuacpCandidatura[];
  total: number;
  pagina: number;
  limite: number;
}

export async function buscarCandidaturasAiuacp(
  pagina: number,
  limite: number,
  busca?: string,
  status?: string,
  segmento?: string,
) {
  [pagina, limite] = verificaPagina(pagina, limite);
  const isDev = await isDevSession();

  const where = {
    tipoInscricao: "CANDIDATO" as TipoInscricao,
    ...(!isDev && { oculto: false }),
    ...(busca && {
      OR: [
        { usuario: { nome: { contains: busca } } },
        { usuario: { email: { contains: busca } } },
        { organizacao: { razaoSocial: { contains: busca } } },
        { organizacao: { cnpj: { contains: busca } } },
        { protocolo: { contains: busca } },
      ],
    }),
    ...(status && status !== "all" && { status: status as Status }),
    ...(segmento && segmento !== "all" && { organizacao: { segmento: segmento as any } }),
  };

  const total = await db.candidatura.count({ where });
  if (total === 0) return { data: [], total, pagina, limite };
  [pagina, limite] = verificaLimite(pagina, limite, total);

  const dados = await db.candidatura.findMany({
    skip: (pagina - 1) * limite,
    take: limite,
    orderBy: { criadoEm: "desc" },
    where,
    include: {
      usuario: true,
      organizacao: true,
      candidatos: true,
      arquivos: { select: { id: true } },
      _count: { select: { arquivos: { where: { categoria: "COMPLEMENTAR" } } } },
    },
  });

  return { data: dados as IAiuacpCandidatura[], total, pagina, limite };
}

export async function exportarCandidaturasAiuacp(busca?: string, status?: string, segmento?: string) {
  const where = {
    tipoInscricao: "CANDIDATO" as TipoInscricao,
    oculto: false,
    ...(busca && {
      OR: [
        { usuario: { nome: { contains: busca } } },
        { usuario: { email: { contains: busca } } },
        { organizacao: { razaoSocial: { contains: busca } } },
        { organizacao: { cnpj: { contains: busca } } },
        { protocolo: { contains: busca } },
      ],
    }),
    ...(status && status !== "all" && { status: status as Status }),
    ...(segmento && segmento !== "all" && { organizacao: { segmento: segmento as any } }),
  };

  return db.candidatura.findMany({
    orderBy: { criadoEm: "desc" },
    where,
    include: {
      usuario: true,
      organizacao: true,
      candidatos: true,
    },
  });
}

export async function buscarCandidaturaAiuacpPorId(id: string): Promise<IAiuacpCandidaturaDetalhe | null> {
  const isDev = await isDevSession();
  const candidatura = await db.candidatura.findUnique({
    where: { id },
    include: {
      usuario: {
        include: {
          // Histórico: todas as outras candidaturas do mesmo usuário (apenas admin vê)
          candidaturas: {
            where: { id: { not: id } },
            orderBy: { rodada: "asc" },
            include: {
              organizacao: true,
              candidatos: true,
            },
          },
        },
      },
      organizacao: { include: { arquivos: true } },
      candidatos: { include: { arquivos: true } },
      arquivos: true,
    },
  });
  if (!candidatura) return null;
  if (candidatura.oculto && !isDev) return null;
  return candidatura as IAiuacpCandidaturaDetalhe;
}

// Art. 3º §3º do Edital: entidades com candidaturas homologadas são automaticamente
// cadastradas como eleitoras, sem necessidade de nova inscrição.
async function cadastrarComoEleitoraAutomaticamente(candidaturaId: string) {
  const candidatura = await db.candidatura.findUnique({
    where: { id: candidaturaId },
    include: { organizacao: true, arquivos: { where: { categoria: "CAND_PROCURACAO" } } },
  });
  const org = candidatura?.organizacao;
  if (!candidatura || !org) return;

  const usuarioJaEleitor = await db.eleitor.findUnique({ where: { usuarioId: candidatura.usuarioId } });
  if (usuarioJaEleitor) return;

  const cnpjJaUsado = await db.organizacaoEleitora.findUnique({ where: { cnpj: org.cnpj } });
  if (cnpjJaUsado) return;

  const eleitor = await db.eleitor.create({
    data: {
      usuarioId: candidatura.usuarioId,
      status: "DEFERIDO",
      automatico: true,
      organizacao: {
        create: {
          razaoSocial: org.razaoSocial,
          cnpj: org.cnpj,
          segmento: org.segmento,
          segmentoVotacao: org.segmento,
          dataAbertura: org.dataAbertura,
          sede: org.sede,
          repNome: org.repNome,
          repCpf: org.repCpf,
          repTituloEleitor: org.repTituloEleitor,
          repDomicilio: org.repDomicilio,
          emailEntidade: org.emailEntidade,
          telefone: org.telefone,
          comprovacaoAtuacao: org.comprovacaoAtuacao,
          comprovacaoAtuacaoOutros: org.comprovacaoAtuacaoOutros,
          comprovacaoAtuacaoProjetos: org.comprovacaoAtuacaoProjetos,
          // Procurador já declarado no cadastro da candidatura (Art. 3º §3º do Edital)
          usaProcurador: org.usaProcurador,
          procuradorNome: org.procuradorNome,
          procuradorCpf: org.procuradorCpf,
          procuradorTituloEleitor: org.procuradorTituloEleitor,
          procuradorGenero: org.procuradorGenero,
        },
      },
    },
    include: { organizacao: true },
  });

  const [procuracao] = candidatura.arquivos;
  if (org.usaProcurador && procuracao && eleitor.organizacao) {
    await db.arquivo.create({
      data: {
        nome: procuracao.nome, tipo: procuracao.tipo, tamanho: procuracao.tamanho, caminho: procuracao.caminho,
        orgEleitoraId: eleitor.organizacao.id, categoria: "ELEIT_PROCURACAO",
      },
    });
  }
}

export async function atualizarStatusCandidaturaAiuacp(id: string, novoStatus: Status, motivo?: string) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const usuario = await db.usuario.findUnique({ where: { id: session.user.id } });
  if (!usuario?.permissao || !["DEV", "ADM"].includes(usuario.permissao)) return null;
  const existe = await db.candidatura.findUnique({ where: { id }, include: { usuario: true } });
  if (!existe) return null;
  const resultado = await db.candidatura.update({
    where: { id },
    data: {
      status: novoStatus,
      motivoIndeferimento: novoStatus === "INDEFERIDO" ? (motivo ?? null) : null,
    },
  });

  if (novoStatus === "DEFERIDO") {
    await cadastrarComoEleitoraAutomaticamente(id).catch(console.error);
  }

  if (["DEFERIDO", "INDEFERIDO"].includes(novoStatus)) {
    const portalUrl = `${APP_URL}/aiuacp/portal/minha-inscricao`;
    const { html, text } = emailAtualizacaoStatus({
      nome: existe.usuario.nome,
      novoStatus: novoStatus as "DEFERIDO" | "INDEFERIDO",
      motivo,
      portalUrl,
      sistemaLabel: "AIU-ACP 2026",
    });
    sendEmail({ to: existe.usuario.email, bcc: emailsDoEnv("MAIL_BCC_AIUACP"), subject: `AIU-ACP 2026 — Atualização da sua inscrição`, html, text }).catch(console.error);
  }

  return resultado;
}

export async function toggleOcultarCandidaturaAiuacp(id: string) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const usuario = await db.usuario.findUnique({ where: { id: session.user.id } });
  if (!usuario?.permissao || usuario.permissao !== "DEV") return null;
  const existe = await db.candidatura.findUnique({ where: { id } });
  if (!existe) return null;
  return db.candidatura.update({ where: { id }, data: { oculto: !existe.oculto } });
}

// ---------------------------------------------------------------------------
// Eleitores (tipoInscricao = ELEITOR)
// ---------------------------------------------------------------------------

export interface IAiuacpEleitor extends Eleitor {
  usuario: Usuario | null;
  organizacao: OrganizacaoEleitora | null;
  arquivos: { id: string }[];
  _count: { arquivos: number };
}

export interface IAiuacpEleitorDetalhe extends Eleitor {
  usuario: Usuario | null;
  organizacao: (OrganizacaoEleitora & { arquivos: Arquivo[] }) | null;
  arquivos: Arquivo[];
}

export interface IAiuacpEleitorPaginado {
  data: IAiuacpEleitor[];
  total: number;
  pagina: number;
  limite: number;
}

export async function buscarEleitoresAiuacp(
  pagina: number,
  limite: number,
  busca?: string,
  status?: string,
) {
  [pagina, limite] = verificaPagina(pagina, limite);
  const isDev = await isDevSession();

  const where = {
    ...(!isDev && { oculto: false }),
    ...(busca && {
      OR: [
        { usuario: { nome: { contains: busca } } },
        { usuario: { email: { contains: busca } } },
        { organizacao: { razaoSocial: { contains: busca } } },
        { organizacao: { cnpj: { contains: busca } } },
        { protocolo: { contains: busca } },
      ],
    }),
    ...(status && status !== "all" && { status: status as Status }),
  };

  const total = await db.eleitor.count({ where });
  if (total === 0) return { data: [], total, pagina, limite };
  [pagina, limite] = verificaLimite(pagina, limite, total);

  const dados = await db.eleitor.findMany({
    skip: (pagina - 1) * limite,
    take: limite,
    orderBy: { criadoEm: "desc" },
    where,
    include: {
      usuario: true,
      organizacao: true,
      arquivos: { select: { id: true } },
      _count: { select: { arquivos: { where: { categoria: "COMPLEMENTAR" } } } },
    },
  });

  return { data: dados as IAiuacpEleitor[], total, pagina, limite };
}

export async function buscarEleitorAiuacpPorId(id: string): Promise<IAiuacpEleitorDetalhe | null> {
  const isDev = await isDevSession();
  const eleitor = await db.eleitor.findUnique({
    where: { id },
    include: {
      usuario: true,
      organizacao: { include: { arquivos: true } },
      arquivos: true,
    },
  });
  if (!eleitor) return null;
  if (eleitor.oculto && !isDev) return null;
  return eleitor as IAiuacpEleitorDetalhe;
}

export async function atualizarStatusEleitorAiuacp(id: string, novoStatus: Status, motivo?: string) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const usuario = await db.usuario.findUnique({ where: { id: session.user.id } });
  if (!usuario?.permissao || !["DEV", "ADM"].includes(usuario.permissao)) return null;
  const existe = await db.eleitor.findUnique({ where: { id }, include: { usuario: true } });
  if (!existe) return null;
  const resultado = await db.eleitor.update({
    where: { id },
    data: {
      status: novoStatus,
      motivoIndeferimento: novoStatus === "INDEFERIDO" ? (motivo ?? null) : null,
    },
  });

  if (existe.usuario && ["DEFERIDO", "INDEFERIDO"].includes(novoStatus)) {
    const portalUrl = `${APP_URL}/aiuacp/portal/minha-inscricao`;
    const { html, text } = emailAtualizacaoStatus({
      nome: existe.usuario.nome,
      novoStatus: novoStatus as "DEFERIDO" | "INDEFERIDO",
      motivo,
      portalUrl,
      sistemaLabel: "AIU-ACP 2026",
    });
    sendEmail({ to: existe.usuario.email, bcc: emailsDoEnv("MAIL_BCC_AIUACP"), subject: `AIU-ACP 2026 — Atualização da sua inscrição de eleitor`, html, text }).catch(console.error);
  }

  return resultado;
}

export async function toggleOcultarEleitorAiuacp(id: string) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const usuario = await db.usuario.findUnique({ where: { id: session.user.id } });
  if (!usuario?.permissao || usuario.permissao !== "DEV") return null;
  const existe = await db.eleitor.findUnique({ where: { id } });
  if (!existe) return null;
  return db.eleitor.update({ where: { id }, data: { oculto: !existe.oculto } });
}
