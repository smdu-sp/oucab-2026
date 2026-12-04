import { NextRequest, NextResponse } from "next/server";
import { dbAiuacp as db } from "@/lib/prisma-aiuacp";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { gerarSenha, hashSenha } from "@/lib/password";
import { sendEmail, emailBoasVindasEntidade, emailNotificacaoNovoCadastro, emailsDoEnv } from "@/lib/email";
import { SEGMENTO_AIUACP_INFO, getInfo } from "@/lib/labels";
import { campoDuplicadoP2002 } from "@/lib/prisma-errors";
import { gerarProtocoloAiuacp } from "@/lib/protocolo-aiuacp";
import {
  periodoInscricaoCandidatosAiuacpAberto,
  periodoInscricaoEleitoresAiuacpAberto,
} from "@/lib/config";
import type { CategoriaArquivo, Segmento, Genero } from "@/lib/generated/aiuacp";
import {
  anosCompletosDesde,
  aberturaAtendeEdital,
  ANOS_MINIMOS_ATUACAO,
  IDADE_MINIMA_CANDIDATO,
} from "@/lib/schemas/formulario-aiuacp";

function parseDateBR(dateStr: string): Date {
  const [dia, mes, ano] = dateStr.split("/").map(Number);
  return new Date(ano, mes - 1, dia);
}
/** Retorna a mensagem de erro se a data de abertura não cumpre o mínimo de atuação. */
function erroDataAbertura(d: Date | null, quem: string): string | null {
  if (!d || isNaN(d.getTime())) return `Data de abertura ${quem} inválida.`;
  if (!aberturaAtendeEdital(d)) {
    return `A entidade ${quem} deve ter data de abertura de, no mínimo, ${ANOS_MINIMOS_ATUACAO} anos antes da publicação do edital (até 27/11/2024).`;
  }
  return null;
}
/** Retorna a mensagem de erro se o candidato não tem a idade mínima. */
function erroIdade(d: Date, quem: string): string | null {
  if (isNaN(d.getTime())) return `Data de nascimento do(a) ${quem} inválida.`;
  if (anosCompletosDesde(d) < IDADE_MINIMA_CANDIDATO) {
    return `O(a) ${quem} deve ter pelo menos ${IDADE_MINIMA_CANDIDATO} anos.`;
  }
  return null;
}
function cleanCNPJ(v: string) { return v.replace(/[^\d]/g, ""); }
function cleanCPF(v: string) { return v.replace(/[^\d]/g, ""); }

async function salvarArquivo(arquivo: File, dir: string) {
  const nome = `${Date.now()}-${Math.random().toString(36).slice(2)}-${arquivo.name}`;
  const caminho = join(dir, nome);
  await writeFile(caminho, Buffer.from(await arquivo.arrayBuffer()));
  return { nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, caminho };
}

async function garantirDiretorio(dir: string) {
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });
}

async function notificarEquipe(dados: {
  tipoInscricao: "CANDIDATO" | "ELEITOR";
  protocolo: string | null;
  razaoSocial: string;
  cnpj: string;
  segmento: Segmento;
  emailEntidade: string;
  telefone: string | null;
  repNome: string;
  adminPath: string;
}) {
  const destinatarios = emailsDoEnv("MAIL_BCC_AIUACP");
  if (!destinatarios) return;
  const tipo = dados.tipoInscricao === "CANDIDATO" ? "Candidatura" : "Eleitor";
  await sendEmail({
    to: destinatarios,
    subject: `AIU-ACP 2026 — Novo cadastro de ${tipo}${dados.protocolo ? ` (${dados.protocolo})` : ""}`,
    ...emailNotificacaoNovoCadastro({
      ...dados,
      segmentoLabel: getInfo(SEGMENTO_AIUACP_INFO, dados.segmento).label,
      sistemaLabel: "AIU-ACP 2026",
      adminUrl: `${process.env.APP_URL ?? ""}${dados.adminPath}`,
    }),
  }).catch(console.error);
}

const CATEGORIA_MAP: Record<string, CategoriaArquivo> = {
  // Candidatura - entidade
  candEntRequerimento:        "CAND_ENT_REQUERIMENTO",
  candEntDeclaracaoAtuacao:   "CAND_ENT_DECLARACAO_ATUACAO",
  candEntComprovanteEndereco: "CAND_ENT_COMPROVANTE_ENDERECO",
  candEntEstatuto:            "CAND_ENT_ESTATUTO",
  candEntAtaEleicao:          "CAND_ENT_ATA_ELEICAO",
  candEntCnpj:                "CAND_ENT_CNPJ",
  // Candidatura - titular
  titularIdentidade:          "CAND_CAN_IDENTIDADE",
  titularCpfDoc:               "CAND_CAN_CPF",
  titularFoto:                 "CAND_CAN_FOTO",
  titularTituloEleitor:        "CAND_CAN_TITULO_ELEITOR",
  // Candidatura - suplente
  suplenteIdentidade:          "CAND_CAN_IDENTIDADE",
  suplenteCpfDoc:              "CAND_CAN_CPF",
  suplenteFoto:                "CAND_CAN_FOTO",
  suplenteTituloEleitor:       "CAND_CAN_TITULO_ELEITOR",
  // Eleitor - entidade
  eleitEntRequerimento:        "ELEIT_ENT_REQUERIMENTO",
  eleitEntDeclaracaoAtuacao:   "ELEIT_ENT_DECLARACAO_ATUACAO",
  eleitEntComprovanteEndereco: "ELEIT_ENT_COMPROVANTE_ENDERECO",
  eleitEntEstatuto:            "ELEIT_ENT_ESTATUTO",
  eleitEntAtaEleicao:          "ELEIT_ENT_ATA_ELEICAO",
  eleitEntCnpj:                "ELEIT_ENT_CNPJ",
  // Eleitor - rep legal
  eleitRepIdentidade:          "ELEIT_REP_IDENTIDADE",
  eleitRepCpfDoc:              "ELEIT_REP_CPF",
  eleitRepTituloEleitor:       "ELEIT_REP_TITULO_ELEITOR",
  // Chapa - entidade parceira
  chapaParceiraEstatuto:            "CHAPA_PARCEIRA_ESTATUTO",
  chapaParceiraAtaEleicao:          "CHAPA_PARCEIRA_ATA_ELEICAO",
  chapaParceiraCnpjDoc:             "CHAPA_PARCEIRA_CNPJ",
  chapaParceiraDeclaracaoAtuacao:   "CHAPA_PARCEIRA_DECLARACAO_ATUACAO",
  chapaParceiraComprovanteEndereco: "CHAPA_PARCEIRA_COMPROVANTE_ENDERECO",
  // Procurador para a Assembleia (Art. 3º §3º), já no cadastro da candidatura
  procuracaoAnexoIII:               "CAND_PROCURACAO",
};

const DOCS_CHAPA_PARCEIRA = [
  "chapaParceiraEstatuto", "chapaParceiraAtaEleicao", "chapaParceiraCnpjDoc",
  "chapaParceiraDeclaracaoAtuacao", "chapaParceiraComprovanteEndereco",
];

const DOCS_CAND_ENTIDADE = ["candEntRequerimento", "candEntDeclaracaoAtuacao", "candEntComprovanteEndereco", "candEntEstatuto", "candEntAtaEleicao", "candEntCnpj"];
const DOCS_CANDIDATO = ["Identidade", "CpfDoc", "Foto", "TituloEleitor"];
const DOCS_ELEIT_ENTIDADE = ["eleitEntRequerimento", "eleitEntDeclaracaoAtuacao", "eleitEntComprovanteEndereco", "eleitEntEstatuto", "eleitEntAtaEleicao", "eleitEntCnpj"];
const DOCS_ELEIT_REP = ["eleitRepIdentidade", "eleitRepCpfDoc", "eleitRepTituloEleitor"];

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const tipoInscricao = formData.get("tipoInscricao") as "CANDIDATO" | "ELEITOR";
    const uploadsBase = join(process.cwd(), "uploads", "aiuacp");
    await garantirDiretorio(uploadsBase);

    // -------------------------------------------------------------------------
    // CANDIDATO (01/12/2026 a 15/01/2027)
    // -------------------------------------------------------------------------
    if (tipoInscricao === "CANDIDATO") {
      if (!periodoInscricaoCandidatosAiuacpAberto()) {
        return NextResponse.json({ error: "Inscrições de candidatos fora do período permitido." }, { status: 400 });
      }

      const cnpj = cleanCNPJ(formData.get("entidadeCandidata.cnpj") as string);
      const razaoSocial = formData.get("entidadeCandidata.razaoSocial") as string;
      const segmento = formData.get("entidadeCandidata.segmento") as Segmento;
      const dataAbertura = parseDateBR(formData.get("entidadeCandidata.dataAbertura") as string);
      const sede = formData.get("entidadeCandidata.sede") as string;
      const repNome = formData.get("entidadeCandidata.repNome") as string;
      const repCpf = cleanCPF(formData.get("entidadeCandidata.repCpf") as string);
      const repTituloEleitor = (formData.get("entidadeCandidata.repTituloEleitor") as string) || null;
      const repDomicilio = (formData.get("entidadeCandidata.repDomicilio") as string) || null;
      const emailEntidade = (formData.get("entidadeCandidata.emailEntidade") as string).toLowerCase();
      const telefone = (formData.get("entidadeCandidata.telefone") as string) || null;
      const comprovacaoAtuacao = (formData.get("entidadeCandidata.comprovacaoAtuacao") as string) || null;
      const comprovacaoAtuacaoOutros = (formData.get("entidadeCandidata.comprovacaoAtuacaoOutros") as string) || null;
      const comprovacaoAtuacaoProjetos = (formData.get("entidadeCandidata.comprovacaoAtuacaoProjetos") as string) || null;

      const usaProcurador = formData.get("usaProcurador") === "true";
      const procuradorNome = usaProcurador ? ((formData.get("procuradorNome") as string) || null) : null;
      const procuradorCpf = usaProcurador ? cleanCPF((formData.get("procuradorCpf") as string) || "") : null;
      const procuradorTituloEleitor = usaProcurador ? ((formData.get("procuradorTituloEleitor") as string) || null) : null;
      const procuradorGenero = usaProcurador ? ((formData.get("procuradorGenero") as Genero | null) || null) : null;

      const fazParteChapa = formData.get("fazParteChapa") === "true";
      const nomeChapa = fazParteChapa ? ((formData.get("nomeChapa") as string) || null) : null;
      const chapaPapel = fazParteChapa ? ((formData.get("chapaPapel") as "TITULAR" | "SUPLENTE" | null) || null) : null;
      const chapaParceiraRazaoSocial = fazParteChapa ? (formData.get("entidadeParceira.razaoSocial") as string) : null;
      const chapaParceiraCnpj = fazParteChapa ? cleanCNPJ((formData.get("entidadeParceira.cnpj") as string) || "") : null;
      const chapaParceiraSede = fazParteChapa ? (formData.get("entidadeParceira.sede") as string) : null;
      const chapaParceiraDataAbertura = fazParteChapa ? parseDateBR(formData.get("entidadeParceira.dataAbertura") as string) : null;
      const chapaParceiraEmail = fazParteChapa ? ((formData.get("entidadeParceira.emailEntidade") as string)?.toLowerCase() || null) : null;
      const chapaParceiraTelefone = fazParteChapa ? ((formData.get("entidadeParceira.telefone") as string) || null) : null;
      const chapaParceiraRepNome = fazParteChapa ? (formData.get("entidadeParceira.repNome") as string) : null;
      const chapaParceiraRepCpf = fazParteChapa ? cleanCPF((formData.get("entidadeParceira.repCpf") as string) || "") : null;
      const chapaParceiraRepTituloEleitor = fazParteChapa ? ((formData.get("entidadeParceira.repTituloEleitor") as string) || null) : null;
      const chapaParceiraRepDomicilio = fazParteChapa ? ((formData.get("entidadeParceira.repDomicilio") as string) || null) : null;

      const orgExistente = await db.organizacaoCandidata.findFirst({ where: { cnpj } });
      if (orgExistente) {
        return NextResponse.json(
          { error: "CNPJ já cadastrado. Para atualizar a inscrição, acesse o portal." },
          { status: 400 },
        );
      }

      const parseCandidato = (prefix: string) => ({
        nome: formData.get(`${prefix}.nome`) as string,
        nomeSocial: (formData.get(`${prefix}.nomeSocial`) as string) || null,
        genero: formData.get(`${prefix}.genero`) as Genero,
        dataNascimento: parseDateBR(formData.get(`${prefix}.dataNascimento`) as string),
        cpf: cleanCPF(formData.get(`${prefix}.cpf`) as string),
        tituloEleitor: (formData.get(`${prefix}.tituloEleitor`) as string) || null,
        domicilioEleitoral: (formData.get(`${prefix}.domicilioEleitoral`) as string) || null,
        email: (formData.get(`${prefix}.email`) as string).toLowerCase(),
        telefone: (formData.get(`${prefix}.telefone`) as string) || null,
      });

      const titularData = parseCandidato("titular");
      const suplenteData = parseCandidato("suplente");

      const erroRegra =
        erroDataAbertura(dataAbertura, "candidata") ??
        (fazParteChapa ? erroDataAbertura(chapaParceiraDataAbertura, "parceira da chapa") : null) ??
        erroIdade(titularData.dataNascimento, "titular") ??
        erroIdade(suplenteData.dataNascimento, "suplente");
      if (erroRegra) {
        return NextResponse.json({ error: erroRegra }, { status: 400 });
      }

      const senhaPlana = gerarSenha();
      const senhaHash = await hashSenha(senhaPlana);

      const resultado = await db.$transaction(async (tx) => {
        const usuario = await tx.usuario.create({
          data: { tipo: "EXTERNO", nome: razaoSocial, email: emailEntidade, senha: senhaHash, primeiroAcesso: true },
        });

        const protocolo = await gerarProtocoloAiuacp(tx);
        const candidatura = await tx.candidatura.create({
          data: { tipoInscricao: "CANDIDATO", usuarioId: usuario.id, protocolo },
        });

        const org = await tx.organizacaoCandidata.create({
          data: {
            razaoSocial, cnpj, segmento, dataAbertura, sede,
            repNome, repCpf, repTituloEleitor, repDomicilio,
            emailEntidade, telefone, candidaturaId: candidatura.id,
            comprovacaoAtuacao, comprovacaoAtuacaoOutros, comprovacaoAtuacaoProjetos,
            usaProcurador, procuradorNome, procuradorCpf, procuradorTituloEleitor, procuradorGenero,
            fazParteChapa, nomeChapa, chapaPapel,
            chapaParceiraRazaoSocial, chapaParceiraCnpj, chapaParceiraSede,
            chapaParceiraDataAbertura, chapaParceiraEmail, chapaParceiraTelefone,
            chapaParceiraRepNome, chapaParceiraRepCpf, chapaParceiraRepTituloEleitor, chapaParceiraRepDomicilio,
          },
        });

        const dir = join(uploadsBase, `candidatura-${candidatura.id}`);
        await garantirDiretorio(dir);

        for (const campo of DOCS_CAND_ENTIDADE) {
          const arquivo = formData.get(campo) as File | null;
          if (arquivo && arquivo.size > 0) {
            const salvo = await salvarArquivo(arquivo, dir);
            await tx.arquivo.create({ data: { ...salvo, orgCandidataId: org.id, categoria: CATEGORIA_MAP[campo] } });
          }
        }

        if (usaProcurador) {
          const procuracao = formData.get("procuracaoAnexoIII") as File | null;
          if (procuracao && procuracao.size > 0) {
            const salvo = await salvarArquivo(procuracao, dir);
            await tx.arquivo.create({ data: { ...salvo, candidaturaId: candidatura.id, categoria: "CAND_PROCURACAO" } });
          }
        }

        if (fazParteChapa) {
          const anexoIV = formData.get("chapaAnexoIV") as File | null;
          if (anexoIV && anexoIV.size > 0) {
            const salvo = await salvarArquivo(anexoIV, dir);
            await tx.arquivo.create({ data: { ...salvo, candidaturaId: candidatura.id, categoria: "CHAPA_REQUERIMENTO" } });
          }
          for (const campo of DOCS_CHAPA_PARCEIRA) {
            const arquivo = formData.get(campo) as File | null;
            if (arquivo && arquivo.size > 0) {
              const salvo = await salvarArquivo(arquivo, dir);
              await tx.arquivo.create({ data: { ...salvo, orgCandidataId: org.id, categoria: CATEGORIA_MAP[campo] } });
            }
          }
        }

        const titular = await tx.candidato.create({
          data: { ...titularData, tipoCandidato: "TITULAR", candidaturaId: candidatura.id },
        });
        for (const sufixo of DOCS_CANDIDATO) {
          const campo = `titular${sufixo}`;
          const arquivo = formData.get(campo) as File | null;
          if (arquivo && arquivo.size > 0) {
            const salvo = await salvarArquivo(arquivo, dir);
            await tx.arquivo.create({ data: { ...salvo, candidatoId: titular.id, categoria: CATEGORIA_MAP[campo] } });
          }
        }

        const suplente = await tx.candidato.create({
          data: { ...suplenteData, tipoCandidato: "SUPLENTE", candidaturaId: candidatura.id },
        });
        for (const sufixo of DOCS_CANDIDATO) {
          const campo = `suplente${sufixo}`;
          const arquivo = formData.get(campo) as File | null;
          if (arquivo && arquivo.size > 0) {
            const salvo = await salvarArquivo(arquivo, dir);
            await tx.arquivo.create({ data: { ...salvo, candidatoId: suplente.id, categoria: CATEGORIA_MAP[campo] } });
          }
        }

        return { candidatura, org, usuario };
      });

      await sendEmail({
        to: emailEntidade,
        subject: "AIU-ACP 2026 — Inscrição de Candidatura recebida",
        ...emailBoasVindasEntidade({ razaoSocial, cnpj, emailEntidade, senha: senhaPlana, tipoInscricao: "CANDIDATO", sistemaLabel: "AIU-ACP 2026", protocolo: resultado.candidatura.protocolo ?? undefined }),
      }).catch(console.error);

      await notificarEquipe({
        tipoInscricao: "CANDIDATO",
        protocolo: resultado.candidatura.protocolo,
        razaoSocial, cnpj, segmento, emailEntidade, telefone, repNome,
        adminPath: `/aiuacp/candidaturas/${resultado.candidatura.id}`,
      });

      return NextResponse.json({
        success: true,
        message: "Inscrição de candidatura realizada com sucesso! Verifique o e-mail cadastrado para as credenciais de acesso ao portal.",
        candidaturaId: resultado.candidatura.id,
        protocolo: resultado.candidatura.protocolo,
      });
    }

    // -------------------------------------------------------------------------
    // ELEITOR (01/12/2026 a 16/02/2027)
    // -------------------------------------------------------------------------
    if (tipoInscricao === "ELEITOR") {
      if (!periodoInscricaoEleitoresAiuacpAberto()) {
        return NextResponse.json({ error: "Inscrições de eleitores fora do período permitido." }, { status: 400 });
      }

      const cnpj = cleanCNPJ(formData.get("entidadeEleitora.cnpj") as string);
      const razaoSocial = formData.get("entidadeEleitora.razaoSocial") as string;
      const segmento = formData.get("entidadeEleitora.segmento") as Segmento;
      const segmentoVotacao = formData.get("entidadeEleitora.segmentoVotacao") as Segmento;
      const dataAbertura = parseDateBR(formData.get("entidadeEleitora.dataAbertura") as string);
      const sede = formData.get("entidadeEleitora.sede") as string;
      const repNome = formData.get("entidadeEleitora.repNome") as string;
      const repCpf = cleanCPF(formData.get("entidadeEleitora.repCpf") as string);
      const repTituloEleitor = (formData.get("entidadeEleitora.repTituloEleitor") as string) || null;
      const repDomicilio = (formData.get("entidadeEleitora.repDomicilio") as string) || null;
      const emailEntidade = (formData.get("entidadeEleitora.emailEntidade") as string).toLowerCase();
      const telefone = (formData.get("entidadeEleitora.telefone") as string) || null;
      const comprovacaoAtuacao = (formData.get("entidadeEleitora.comprovacaoAtuacao") as string) || null;
      const comprovacaoAtuacaoOutros = (formData.get("entidadeEleitora.comprovacaoAtuacaoOutros") as string) || null;
      const comprovacaoAtuacaoProjetos = (formData.get("entidadeEleitora.comprovacaoAtuacaoProjetos") as string) || null;

      const erroAtuacao = erroDataAbertura(dataAbertura, "eleitora");
      if (erroAtuacao) {
        return NextResponse.json({ error: erroAtuacao }, { status: 400 });
      }

      const orgExistente = await db.organizacaoEleitora.findUnique({ where: { cnpj } });
      if (orgExistente) {
        return NextResponse.json(
          { error: "CNPJ já cadastrado. Para atualizar a inscrição, acesse o portal." },
          { status: 400 },
        );
      }

      const senhaPlana = gerarSenha();
      const senhaHash = await hashSenha(senhaPlana);

      const resultado = await db.$transaction(async (tx) => {
        const usuario = await tx.usuario.create({
          data: { tipo: "EXTERNO", nome: razaoSocial, email: emailEntidade, senha: senhaHash, primeiroAcesso: true },
        });

        const protocolo = await gerarProtocoloAiuacp(tx);
        const eleitor = await tx.eleitor.create({ data: { usuarioId: usuario.id, protocolo } });

        const org = await tx.organizacaoEleitora.create({
          data: {
            razaoSocial, cnpj, segmento, segmentoVotacao, dataAbertura,
            sede, repNome, repCpf, repTituloEleitor, repDomicilio,
            emailEntidade, telefone, eleitorId: eleitor.id,
            comprovacaoAtuacao, comprovacaoAtuacaoOutros, comprovacaoAtuacaoProjetos,
          },
        });

        const dir = join(uploadsBase, `eleitor-${eleitor.id}`);
        await garantirDiretorio(dir);

        for (const campo of DOCS_ELEIT_ENTIDADE) {
          const arquivo = formData.get(campo) as File | null;
          if (arquivo && arquivo.size > 0) {
            const salvo = await salvarArquivo(arquivo, dir);
            await tx.arquivo.create({ data: { ...salvo, orgEleitoraId: org.id, categoria: CATEGORIA_MAP[campo] } });
          }
        }

        for (const campo of DOCS_ELEIT_REP) {
          const arquivo = formData.get(campo) as File | null;
          if (arquivo && arquivo.size > 0) {
            const salvo = await salvarArquivo(arquivo, dir);
            await tx.arquivo.create({ data: { ...salvo, eleitorId: eleitor.id, categoria: CATEGORIA_MAP[campo] } });
          }
        }

        return { eleitor, org, usuario };
      });

      await sendEmail({
        to: emailEntidade,
        subject: "AIU-ACP 2026 — Inscrição de Eleitor recebida",
        ...emailBoasVindasEntidade({ razaoSocial, cnpj, emailEntidade, senha: senhaPlana, tipoInscricao: "ELEITOR", sistemaLabel: "AIU-ACP 2026", protocolo: resultado.eleitor.protocolo ?? undefined }),
      }).catch(console.error);

      await notificarEquipe({
        tipoInscricao: "ELEITOR",
        protocolo: resultado.eleitor.protocolo,
        razaoSocial, cnpj, segmento, emailEntidade, telefone, repNome,
        adminPath: `/aiuacp/eleitores/${resultado.eleitor.id}`,
      });

      return NextResponse.json({
        success: true,
        message: "Inscrição de eleitor realizada com sucesso! Verifique o e-mail cadastrado para as credenciais de acesso ao portal.",
        eleitorId: resultado.eleitor.id,
        protocolo: resultado.eleitor.protocolo,
      });
    }

    return NextResponse.json({ error: "Tipo de inscrição inválido." }, { status: 400 });
  } catch (error: any) {
    console.error("[AIUACP] Erro na inscrição:", error);
    if (error?.code === "P2002") {
      const labels: Record<string, string> = { cpf: "CPF", cnpj: "CNPJ", email: "e-mail", login: "login" };
      const campo = campoDuplicadoP2002(error, labels) ?? "Registro";
      return NextResponse.json({ error: `${campo} já cadastrado.` }, { status: 400 });
    }
    return NextResponse.json({ error: "Erro interno ao processar inscrição." }, { status: 500 });
  }
}
