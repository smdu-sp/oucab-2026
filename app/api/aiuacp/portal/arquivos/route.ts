import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth/aiuacp";
import { dbAiuacp as db } from "@/lib/prisma-aiuacp";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import type { CategoriaArquivo } from "@/lib/generated/aiuacp";
import { prazoCandidatosAiuacpEncerrado, prazoEleitoresAiuacpEncerrado, periodoDocComplementarAbertoAiuacp } from "@/lib/config";

// campo → categoria (full map for PUT uploads)
const CATEGORIA_MAP: Record<string, CategoriaArquivo> = {
  candEntRequerimento:        "CAND_ENT_REQUERIMENTO",
  candEntDeclaracaoAtuacao:   "CAND_ENT_DECLARACAO_ATUACAO",
  candEntComprovanteEndereco: "CAND_ENT_COMPROVANTE_ENDERECO",
  candEntEstatuto:            "CAND_ENT_ESTATUTO",
  candEntAtaEleicao:          "CAND_ENT_ATA_ELEICAO",
  candEntCnpj:                "CAND_ENT_CNPJ",
  titularIdentidade:          "CAND_CAN_IDENTIDADE",
  titularCpfDoc:               "CAND_CAN_CPF",
  titularFoto:                 "CAND_CAN_FOTO",
  titularTituloEleitor:        "CAND_CAN_TITULO_ELEITOR",
  suplenteIdentidade:          "CAND_CAN_IDENTIDADE",
  suplenteCpfDoc:              "CAND_CAN_CPF",
  suplenteFoto:                "CAND_CAN_FOTO",
  suplenteTituloEleitor:       "CAND_CAN_TITULO_ELEITOR",
  eleitEntRequerimento:        "ELEIT_ENT_REQUERIMENTO",
  eleitEntDeclaracaoAtuacao:   "ELEIT_ENT_DECLARACAO_ATUACAO",
  eleitEntComprovanteEndereco: "ELEIT_ENT_COMPROVANTE_ENDERECO",
  eleitEntEstatuto:            "ELEIT_ENT_ESTATUTO",
  eleitEntAtaEleicao:          "ELEIT_ENT_ATA_ELEICAO",
  eleitEntCnpj:                "ELEIT_ENT_CNPJ",
  eleitRepIdentidade:          "ELEIT_REP_IDENTIDADE",
  eleitRepCpfDoc:              "ELEIT_REP_CPF",
  eleitRepTituloEleitor:       "ELEIT_REP_TITULO_ELEITOR",
};

// Inverse maps per storage context (for GET reconstruction)
const ORG_CAND_TO_CAMPO: Partial<Record<CategoriaArquivo, string>> = {
  CAND_ENT_REQUERIMENTO:        "candEntRequerimento",
  CAND_ENT_DECLARACAO_ATUACAO:  "candEntDeclaracaoAtuacao",
  CAND_ENT_COMPROVANTE_ENDERECO:"candEntComprovanteEndereco",
  CAND_ENT_ESTATUTO:            "candEntEstatuto",
  CAND_ENT_ATA_ELEICAO:         "candEntAtaEleicao",
  CAND_ENT_CNPJ:                "candEntCnpj",
};
const TITULAR_TO_CAMPO: Partial<Record<CategoriaArquivo, string>> = {
  CAND_CAN_IDENTIDADE:     "titularIdentidade",
  CAND_CAN_CPF:            "titularCpfDoc",
  CAND_CAN_FOTO:           "titularFoto",
  CAND_CAN_TITULO_ELEITOR: "titularTituloEleitor",
};
const SUPLENTE_TO_CAMPO: Partial<Record<CategoriaArquivo, string>> = {
  CAND_CAN_IDENTIDADE:     "suplenteIdentidade",
  CAND_CAN_CPF:            "suplenteCpfDoc",
  CAND_CAN_FOTO:           "suplenteFoto",
  CAND_CAN_TITULO_ELEITOR: "suplenteTituloEleitor",
};
const ORG_ELEIT_TO_CAMPO: Partial<Record<CategoriaArquivo, string>> = {
  ELEIT_ENT_REQUERIMENTO:        "eleitEntRequerimento",
  ELEIT_ENT_DECLARACAO_ATUACAO:  "eleitEntDeclaracaoAtuacao",
  ELEIT_ENT_COMPROVANTE_ENDERECO:"eleitEntComprovanteEndereco",
  ELEIT_ENT_ESTATUTO:            "eleitEntEstatuto",
  ELEIT_ENT_ATA_ELEICAO:         "eleitEntAtaEleicao",
  ELEIT_ENT_CNPJ:                "eleitEntCnpj",
};
const ELEIT_REP_TO_CAMPO: Partial<Record<CategoriaArquivo, string>> = {
  ELEIT_REP_IDENTIDADE:    "eleitRepIdentidade",
  ELEIT_REP_CPF:           "eleitRepCpfDoc",
  ELEIT_REP_TITULO_ELEITOR:"eleitRepTituloEleitor",
};

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const usuario = await db.usuario.findUnique({
    where: { id: session.user.id as string },
    include: {
      candidaturas: {
        orderBy: { rodada: "desc" },
        take: 1,
        include: {
          organizacao: { include: { arquivos: { select: { id: true, nome: true, tamanho: true, categoria: true } } } },
          candidatos: { include: { arquivos: { select: { id: true, nome: true, tamanho: true, categoria: true } } } },
          arquivos: { select: { id: true, nome: true, tamanho: true, categoria: true } },
        },
      },
      eleitor: {
        include: {
          organizacao: { include: { arquivos: { select: { id: true, nome: true, tamanho: true, categoria: true } } } },
          arquivos: { select: { id: true, nome: true, tamanho: true, categoria: true } },
        },
      },
    },
  });

  if (!usuario) return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });

  const candidatura = usuario.candidaturas[0] ?? null;

  const arquivosAtuais: Record<string, { id: string; nome: string; tamanho: number }> = {};

  const reg = (
    inversMap: Partial<Record<CategoriaArquivo, string>>,
    arquivos: { id: string; nome: string; tamanho: number; categoria: CategoriaArquivo }[],
  ) => {
    for (const arq of arquivos) {
      const campo = inversMap[arq.categoria];
      if (campo && !arquivosAtuais[campo]) {
        arquivosAtuais[campo] = { id: arq.id, nome: arq.nome, tamanho: arq.tamanho };
      }
    }
  };

  if (candidatura) {
    const cand = candidatura;
    reg(ORG_CAND_TO_CAMPO, cand.organizacao?.arquivos ?? []);
    const titular = cand.candidatos.find((c) => c.tipoCandidato === "TITULAR");
    const suplente = cand.candidatos.find((c) => c.tipoCandidato === "SUPLENTE");
    if (titular) reg(TITULAR_TO_CAMPO, titular.arquivos);
    if (suplente) reg(SUPLENTE_TO_CAMPO, suplente.arquivos);
  }
  if (usuario.eleitor) {
    reg(ELEIT_REP_TO_CAMPO, usuario.eleitor.arquivos);
    reg(ORG_ELEIT_TO_CAMPO, usuario.eleitor.organizacao?.arquivos ?? []);
  }

  return NextResponse.json({
    tipoInscricao: candidatura ? "CANDIDATO" : "ELEITOR",
    status: candidatura?.status ?? usuario.eleitor?.status,
    arquivosAtuais,
  });
}

export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const usuario = await db.usuario.findUnique({
    where: { id: session.user.id as string },
    include: {
      candidaturas: {
        orderBy: { rodada: "desc" },
        take: 1,
        include: { organizacao: true, candidatos: true },
      },
      eleitor: {
        include: { organizacao: true },
      },
    },
  });

  if (!usuario) return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });

  const candidatura = usuario.candidaturas[0] ?? null;
  const eleitor = usuario.eleitor;

  const isCandidato = !!candidatura;
  const statusAtual = candidatura?.status ?? eleitor?.status;

  if (statusAtual === "DEFERIDO") {
    return NextResponse.json({ error: "Inscrição deferida. Não é possível alterar documentos." }, { status: 400 });
  }

  const prazoEncerrado = isCandidato ? prazoCandidatosAiuacpEncerrado() : prazoEleitoresAiuacpEncerrado();
  if (prazoEncerrado) {
    if (!periodoDocComplementarAbertoAiuacp() || statusAtual !== "INDEFERIDO") {
      return NextResponse.json({ error: "Prazo de envio de documentos encerrado." }, { status: 400 });
    }
  }

  const formData = await request.formData();
  const uploadDir = join(
    process.cwd(), "uploads", "aiuacp",
    candidatura ? `candidatura-${candidatura.id}` : `eleitor-${eleitor?.id}`,
  );
  if (!existsSync(uploadDir)) await mkdir(uploadDir, { recursive: true });

  const atualizados: Record<string, { id: string; nome: string; tamanho: number }> = {};

  for (const [campo, value] of formData.entries()) {
    if (!(value instanceof File) || value.size === 0) continue;
    const categoria = CATEGORIA_MAP[campo];
    if (!categoria) continue;

    const nomeArquivo = `${Date.now()}-${Math.random().toString(36).slice(2)}-${value.name}`;
    const caminho = join(uploadDir, nomeArquivo);
    await writeFile(caminho, Buffer.from(await value.arrayBuffer()));

    if (candidatura) {
      const isCandEnt = categoria.startsWith("CAND_ENT_");
      const isTitular = campo.startsWith("titular");
      const isSuplente = campo.startsWith("suplente");

      if (isCandEnt && candidatura.organizacao) {
        await db.$transaction(async (tx) => {
          await tx.arquivo.deleteMany({ where: { orgCandidataId: candidatura.organizacao!.id, categoria } });
          const criado = await tx.arquivo.create({
            data: { nome: value.name, tipo: value.type, tamanho: value.size, caminho, orgCandidataId: candidatura.organizacao!.id, categoria },
          });
          atualizados[campo] = { id: criado.id, nome: criado.nome, tamanho: criado.tamanho };
        });
      } else if (isTitular || isSuplente) {
        const tipo = isTitular ? "TITULAR" : "SUPLENTE";
        const candidato = candidatura.candidatos.find((c) => c.tipoCandidato === tipo);
        if (candidato) {
          await db.$transaction(async (tx) => {
            await tx.arquivo.deleteMany({ where: { candidatoId: candidato.id, categoria } });
            const criado = await tx.arquivo.create({
              data: { nome: value.name, tipo: value.type, tamanho: value.size, caminho, candidatoId: candidato.id, categoria },
            });
            atualizados[campo] = { id: criado.id, nome: criado.nome, tamanho: criado.tamanho };
          });
        }
      }
    } else if (eleitor) {
      const isEntDoc = categoria.startsWith("ELEIT_ENT_");
      if (isEntDoc && eleitor.organizacao) {
        await db.$transaction(async (tx) => {
          await tx.arquivo.deleteMany({ where: { orgEleitoraId: eleitor.organizacao!.id, categoria } });
          const criado = await tx.arquivo.create({
            data: { nome: value.name, tipo: value.type, tamanho: value.size, caminho, orgEleitoraId: eleitor.organizacao!.id, categoria },
          });
          atualizados[campo] = { id: criado.id, nome: criado.nome, tamanho: criado.tamanho };
        });
      } else {
        await db.$transaction(async (tx) => {
          await tx.arquivo.deleteMany({ where: { eleitorId: eleitor.id, categoria } });
          const criado = await tx.arquivo.create({
            data: { nome: value.name, tipo: value.type, tamanho: value.size, caminho, eleitorId: eleitor.id, categoria },
          });
          atualizados[campo] = { id: criado.id, nome: criado.nome, tamanho: criado.tamanho };
        });
      }
    }
  }

  return NextResponse.json({ atualizados });
}
