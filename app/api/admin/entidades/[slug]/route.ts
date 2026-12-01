import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth/core";
import { dbCore } from "@/lib/prisma-core";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { slug } = await params;
  const { ativa } = await request.json();
  if (typeof ativa !== "boolean") {
    return NextResponse.json({ error: "Campo 'ativa' deve ser booleano" }, { status: 400 });
  }

  try {
    const entidade = await dbCore.entidadeEleitoral.update({ where: { slug }, data: { ativa } });
    return NextResponse.json({ success: true, entidade });
  } catch {
    return NextResponse.json({ error: "Entidade não encontrada" }, { status: 404 });
  }
}
