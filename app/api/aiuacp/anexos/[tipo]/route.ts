import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth/aiuacp";
import { dbAiuacp as db } from "@/lib/prisma-aiuacp";
import {
  preencherAnexoI, preencherAnexoII, preencherAnexoIII, preencherAnexoIV,
  type DadosEntidadeAnexo, type DadosPessoaAnexo, type TipoComprovacaoAtuacao,
} from "@/lib/pdf/anexos-aiuacp";
import type { Candidato, OrganizacaoCandidata } from "@/lib/generated/aiuacp";

function parseComprovacaoAtuacao(v: string | null): TipoComprovacaoAtuacao[] {
  if (!v) return [];
  return v.split(",").filter(Boolean) as TipoComprovacaoAtuacao[];
}

const NOMES_ARQUIVO = {
  i: "Anexo I - Requerimento de Inscricao",
  ii: "Anexo II - Comprovacao de Atuacao",
  iii: "Anexo III - Requerimento Entidade Eleitora",
  iv: "Anexo IV - Requerimento de Inscricao de Chapa",
} as const;

function pessoaDe(c: Candidato): DadosPessoaAnexo {
  return {
    nome: c.nome,
    nomeSocial: c.nomeSocial,
    genero: c.genero,
    email: c.email,
    telefone: c.telefone,
    cpf: c.cpf,
    tituloEleitor: c.tituloEleitor,
  };
}

function entidadeDe(o: OrganizacaoCandidata): DadosEntidadeAnexo {
  return {
    razaoSocial: o.razaoSocial,
    cnpj: o.cnpj,
    segmento: o.segmento,
    sede: o.sede,
    emailEntidade: o.emailEntidade,
    telefone: o.telefone,
  };
}

function entidadeParceiraDe(o: OrganizacaoCandidata): DadosEntidadeAnexo {
  return {
    razaoSocial: o.chapaParceiraRazaoSocial ?? "",
    cnpj: o.chapaParceiraCnpj ?? "",
    segmento: o.segmento,
    sede: o.chapaParceiraSede ?? "",
    emailEntidade: o.chapaParceiraEmail ?? "",
    telefone: o.chapaParceiraTelefone,
  };
}

async function buscarCandidatura(db_: typeof db, sessaoUsuarioId: string, candidaturaIdParam: string | null) {
  return candidaturaIdParam
    ? db_.candidatura.findUnique({ where: { id: candidaturaIdParam }, include: { organizacao: true, candidatos: true } })
    : db_.candidatura.findFirst({
        where: { usuarioId: sessaoUsuarioId, tipoInscricao: "CANDIDATO" },
        orderBy: { rodada: "desc" },
        include: { organizacao: true, candidatos: true },
      });
}

async function buscarEleitor(db_: typeof db, sessaoUsuarioId: string, eleitorIdParam: string | null) {
  return eleitorIdParam
    ? db_.eleitor.findUnique({ where: { id: eleitorIdParam }, include: { organizacao: true } })
    : db_.eleitor.findUnique({ where: { usuarioId: sessaoUsuarioId }, include: { organizacao: true } });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tipo: string }> },
) {
  const { tipo } = await params;
  const anexo = tipo.toLowerCase();
  if (!["i", "ii", "iii", "iv"].includes(anexo)) {
    return NextResponse.json({ error: "Anexo inválido" }, { status: 400 });
  }

  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const url = new URL(request.url);
  const candidaturaIdParam = url.searchParams.get("candidaturaId");
  const eleitorIdParam = url.searchParams.get("eleitorId");

  const usuarioSessao = await db.usuario.findUnique({ where: { id: session.user.id } });
  const ehAdmin = !!usuarioSessao?.permissao && ["DEV", "ADM"].includes(usuarioSessao.permissao);

  if ((candidaturaIdParam || eleitorIdParam) && !ehAdmin) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  try {
    let buffer: Buffer;
    const sessaoUsuarioId = session.user.id as string;

    if (anexo === "iii") {
      const eleitor = await buscarEleitor(db, sessaoUsuarioId, eleitorIdParam);
      if (!eleitor?.organizacao) return NextResponse.json({ error: "Inscrição de eleitor não encontrada" }, { status: 404 });

      const orgEleitora = eleitor.organizacao;
      buffer = await preencherAnexoIII({
        entidade: {
          razaoSocial: orgEleitora.razaoSocial,
          cnpj: orgEleitora.cnpj,
          segmento: orgEleitora.segmento,
          sede: orgEleitora.sede,
          emailEntidade: orgEleitora.emailEntidade,
          telefone: orgEleitora.telefone,
        },
        repNome: orgEleitora.repNome,
        repCpf: orgEleitora.repCpf,
        repTituloEleitor: orgEleitora.repTituloEleitor,
        procurador: orgEleitora.usaProcurador && orgEleitora.procuradorNome && orgEleitora.procuradorCpf ? {
          nome: orgEleitora.procuradorNome,
          cpf: orgEleitora.procuradorCpf,
          tituloEleitor: orgEleitora.procuradorTituloEleitor,
          genero: orgEleitora.procuradorGenero,
        } : null,
      });
    } else if (anexo === "i" || anexo === "iv") {
      const candidatura = await buscarCandidatura(db, sessaoUsuarioId, candidaturaIdParam);
      if (!candidatura?.organizacao) return NextResponse.json({ error: "Candidatura não encontrada" }, { status: 404 });

      const titular = candidatura.candidatos.find((c) => c.tipoCandidato === "TITULAR");
      const suplente = candidatura.candidatos.find((c) => c.tipoCandidato === "SUPLENTE");
      if (!titular || !suplente) return NextResponse.json({ error: "Candidatos não encontrados" }, { status: 404 });

      if (anexo === "i") {
        buffer = await preencherAnexoI({
          entidade: entidadeDe(candidatura.organizacao),
          titular: pessoaDe(titular),
          suplente: pessoaDe(suplente),
        });
      } else {
        if (!candidatura.organizacao.fazParteChapa) {
          return NextResponse.json({ error: "Esta candidatura não faz parte de uma chapa" }, { status: 400 });
        }
        const org = candidatura.organizacao;
        const entidadeTitular = org.chapaPapel === "TITULAR" ? entidadeDe(org) : entidadeParceiraDe(org);
        const entidadeSuplente = org.chapaPapel === "SUPLENTE" ? entidadeDe(org) : entidadeParceiraDe(org);
        buffer = await preencherAnexoIV({
          nomeChapa: org.nomeChapa ?? "",
          segmento: org.segmento,
          entidadeTitular,
          entidadeSuplente,
          titular: pessoaDe(titular),
          suplente: pessoaDe(suplente),
        });
      }
    } else {
      // Anexo II: comprovação de atuação, pedida tanto a candidatos quanto a eleitores (Art. 2º).
      // candidaturaId/eleitorId (admin) escolhem a fonte explicitamente; na própria sessão, tenta
      // a candidatura antes de cair para a inscrição de eleitor.
      const candidatura = !eleitorIdParam ? await buscarCandidatura(db, sessaoUsuarioId, candidaturaIdParam) : null;

      if (candidatura?.organizacao) {
        buffer = await preencherAnexoII({
          entidade: entidadeDe(candidatura.organizacao),
          comprovacaoAtuacao: parseComprovacaoAtuacao(candidatura.organizacao.comprovacaoAtuacao),
          comprovacaoAtuacaoOutros: candidatura.organizacao.comprovacaoAtuacaoOutros,
          comprovacaoAtuacaoProjetos: candidatura.organizacao.comprovacaoAtuacaoProjetos,
        });
      } else {
        const eleitor = await buscarEleitor(db, sessaoUsuarioId, eleitorIdParam);
        if (!eleitor?.organizacao) return NextResponse.json({ error: "Inscrição não encontrada" }, { status: 404 });

        const orgEleitora = eleitor.organizacao;
        buffer = await preencherAnexoII({
          entidade: {
            razaoSocial: orgEleitora.razaoSocial,
            cnpj: orgEleitora.cnpj,
            segmento: orgEleitora.segmento,
            sede: orgEleitora.sede,
            emailEntidade: orgEleitora.emailEntidade,
            telefone: orgEleitora.telefone,
          },
          comprovacaoAtuacao: parseComprovacaoAtuacao(orgEleitora.comprovacaoAtuacao),
          comprovacaoAtuacaoOutros: orgEleitora.comprovacaoAtuacaoOutros,
          comprovacaoAtuacaoProjetos: orgEleitora.comprovacaoAtuacaoProjetos,
        });
      }
    }

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(NOMES_ARQUIVO[anexo as keyof typeof NOMES_ARQUIVO])}.pdf"`,
      },
    });
  } catch (erro) {
    console.error("Erro ao preencher anexo:", erro);
    return NextResponse.json({ error: "Erro ao gerar o anexo preenchido" }, { status: 500 });
  }
}
