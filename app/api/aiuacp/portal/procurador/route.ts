import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth/aiuacp";
import { dbAiuacp as db } from "@/lib/prisma-aiuacp";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import type { Genero } from "@/lib/generated/aiuacp";

async function buscarEleitorAutomatico(usuarioId: string) {
  const eleitor = await db.eleitor.findUnique({
    where: { usuarioId },
    include: { organizacao: { include: { arquivos: { where: { categoria: "ELEIT_PROCURACAO" } } } } },
  });
  if (!eleitor?.automatico || !eleitor.organizacao) return null;
  return eleitor;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const eleitor = await buscarEleitorAutomatico(session.user.id as string);
  if (!eleitor) return NextResponse.json({ exists: false });

  const org = eleitor.organizacao!;
  const arquivo = org.arquivos[0] ?? null;

  return NextResponse.json({
    exists: true,
    usaProcurador: org.usaProcurador,
    procuradorNome: org.procuradorNome,
    procuradorCpf: org.procuradorCpf,
    procuradorTituloEleitor: org.procuradorTituloEleitor,
    procuradorGenero: org.procuradorGenero,
    arquivo: arquivo ? { id: arquivo.id, nome: arquivo.nome, tamanho: arquivo.tamanho } : null,
  });
}

export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const eleitor = await buscarEleitorAutomatico(session.user.id as string);
  if (!eleitor) return NextResponse.json({ error: "Cadastro automático de eleitor não encontrado" }, { status: 404 });

  const formData = await request.formData();
  const usaProcurador = formData.get("usaProcurador") === "true";
  const procuradorNome = (formData.get("procuradorNome") as string) || null;
  const procuradorCpf = (formData.get("procuradorCpf") as string)?.replace(/\D/g, "") || null;
  const procuradorTituloEleitor = (formData.get("procuradorTituloEleitor") as string) || null;
  const procuradorGenero = (formData.get("procuradorGenero") as Genero) || null;
  const arquivo = formData.get("arquivo") as File | null;

  if (usaProcurador && (!procuradorNome || !procuradorCpf)) {
    return NextResponse.json({ error: "Informe ao menos nome e CPF do(a) procurador(a)." }, { status: 400 });
  }

  const org = eleitor.organizacao!;

  await db.organizacaoEleitora.update({
    where: { id: org.id },
    data: {
      usaProcurador,
      procuradorNome: usaProcurador ? procuradorNome : null,
      procuradorCpf: usaProcurador ? procuradorCpf : null,
      procuradorTituloEleitor: usaProcurador ? procuradorTituloEleitor : null,
      procuradorGenero: usaProcurador ? procuradorGenero : null,
    },
  });

  let arquivoCriado = null;
  if (usaProcurador && arquivo && arquivo.size > 0) {
    const uploadDir = join(process.cwd(), "uploads", "aiuacp", `eleitor-${eleitor.id}`);
    if (!existsSync(uploadDir)) await mkdir(uploadDir, { recursive: true });
    const nomeArquivo = `${Date.now()}-${Math.random().toString(36).slice(2)}-${arquivo.name}`;
    const caminho = join(uploadDir, nomeArquivo);
    await writeFile(caminho, Buffer.from(await arquivo.arrayBuffer()));

    await db.arquivo.deleteMany({ where: { orgEleitoraId: org.id, categoria: "ELEIT_PROCURACAO" } });
    arquivoCriado = await db.arquivo.create({
      data: {
        nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, caminho,
        orgEleitoraId: org.id, categoria: "ELEIT_PROCURACAO",
      },
    });
  } else if (!usaProcurador) {
    await db.arquivo.deleteMany({ where: { orgEleitoraId: org.id, categoria: "ELEIT_PROCURACAO" } });
  }

  return NextResponse.json({
    success: true,
    arquivo: arquivoCriado ? { id: arquivoCriado.id, nome: arquivoCriado.nome, tamanho: arquivoCriado.tamanho } : null,
  });
}
