import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth/aiuacp";
import { dbAiuacp as db } from "@/lib/prisma-aiuacp";
import { unlink } from "fs/promises";
import { existsSync } from "fs";
import {
  periodoDocComplementarAbertoAiuacp,
  periodoDocComplementarEleitorAbertoAiuacp,
  periodoDocComplementarRodada2AbertoAiuacp,
} from "@/lib/config";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ arquivoId: string }> },
) {
  const session = await auth();
  if (!session || session.user?.tipo !== "externo") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { arquivoId } = await params;
  const usuarioId = session.user.id as string;

  const candidatura = await db.candidatura.findFirst({
    where: { usuarioId },
    orderBy: { rodada: "desc" },
    select: { id: true, rodada: true },
  });
  const eleitor = candidatura
    ? null
    : await db.eleitor.findUnique({ where: { usuarioId }, select: { id: true } });

  if (!candidatura && !eleitor) {
    return NextResponse.json({ error: "Inscrição não encontrada" }, { status: 404 });
  }

  const periodoAberto = candidatura
    ? (candidatura.rodada === 2 ? periodoDocComplementarRodada2AbertoAiuacp() : periodoDocComplementarAbertoAiuacp())
    : periodoDocComplementarEleitorAbertoAiuacp();

  if (!periodoAberto) {
    return NextResponse.json({ error: "Fora do período de envio. Não é possível excluir arquivos." }, { status: 400 });
  }

  const arquivo = await db.arquivo.findUnique({ where: { id: arquivoId } });
  const pertence = candidatura
    ? arquivo?.candidaturaId === candidatura.id
    : arquivo?.eleitorId === eleitor!.id;

  if (!arquivo || !pertence || arquivo.categoria !== "COMPLEMENTAR") {
    return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });
  }

  await db.arquivo.delete({ where: { id: arquivoId } });
  if (existsSync(arquivo.caminho)) {
    await unlink(arquivo.caminho).catch(console.error);
  }

  return NextResponse.json({ ok: true });
}
