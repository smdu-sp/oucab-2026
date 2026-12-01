import { NextRequest, NextResponse } from "next/server";
import { dbAiuacp } from "@/lib/prisma-aiuacp";
import { gerarSenha, hashSenha } from "@/lib/password";
import { sendEmail, emailRecuperacaoSenha, emailsDoEnv } from "@/lib/email";

const RESPOSTA_PADRAO = {
  message: "Caso esse e-mail esteja cadastrado, você receberá uma mensagem com a nova senha.",
};

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(RESPOSTA_PADRAO);
    }

    const usuario = await dbAiuacp.usuario.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { id: true, nome: true, email: true, tipo: true, senha: true },
    });

    if (!usuario || usuario.tipo !== "EXTERNO" || !usuario.senha) {
      return NextResponse.json(RESPOSTA_PADRAO);
    }

    const novaSenha = gerarSenha();
    const hash = await hashSenha(novaSenha);

    await dbAiuacp.usuario.update({
      where: { id: usuario.id },
      data: { senha: hash, primeiroAcesso: true },
    });

    const portalUrl = `${process.env.APP_URL ?? ""}/aiuacp/login`;
    const { html, text } = emailRecuperacaoSenha({
      nome: usuario.nome,
      senha: novaSenha,
      portalUrl,
      sistemaLabel: "AIU-ACP 2026",
    });

    await sendEmail({
      to: usuario.email,
      bcc: emailsDoEnv("MAIL_BCC_AIUACP"),
      subject: "Recuperação de senha — AIU-ACP 2026",
      html,
      text,
    });

    return NextResponse.json(RESPOSTA_PADRAO);
  } catch (error) {
    console.error("[aiuacp/recuperar-senha]", error);
    return NextResponse.json(RESPOSTA_PADRAO);
  }
}
