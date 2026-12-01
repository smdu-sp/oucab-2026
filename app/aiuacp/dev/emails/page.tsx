import { notFound, redirect } from "next/navigation";
import { validaUsuarioAiuacp } from "@/services/usuario-aiuacp";
import {
  emailBoasVindasEntidade,
  emailRecuperacaoSenha,
  emailAtualizacaoStatus,
} from "@/lib/email";
import { APP_URL } from "@/lib/config";
import EmailPreviewClient, { type EmailTemplate } from "@/components/dev/email-preview-client";

const NOME = "Maria Silva Santos";
const SENHA = "Abc@2026#!";
const RAZAO = "Associação Comunitária Exemplo";
const CNPJ = "12.345.678/0001-90";
const EMAIL_ENT = "contato@exemplo.org.br";
const MOTIVO =
  "A documentação apresentada está incompleta. O estatuto social não comprova a atuação da entidade na área de abrangência do projeto.";

export default async function AiuacpDevEmailsPage() {
  const usuario = await validaUsuarioAiuacp();
  if (!usuario?.permissao || usuario.permissao !== "DEV") redirect("/aiuacp/login");

  const base = APP_URL || "http://localhost:3000";

  const templates: EmailTemplate[] = [
    {
      id: "aiuacp-inscricao-candidatura",
      grupo: "AIU-ACP",
      label: "Inscrição — Candidatura",
      subject: "AIU-ACP 2026 — Inscrição de Candidatura recebida",
      ...emailBoasVindasEntidade({
        razaoSocial: RAZAO, cnpj: CNPJ, emailEntidade: EMAIL_ENT,
        senha: SENHA, tipoInscricao: "CANDIDATO", sistemaLabel: "AIU-ACP 2026",
      }),
    },
    {
      id: "aiuacp-inscricao-eleitor",
      grupo: "AIU-ACP",
      label: "Inscrição — Eleitor",
      subject: "AIU-ACP 2026 — Inscrição de Eleitor recebida",
      ...emailBoasVindasEntidade({
        razaoSocial: RAZAO, cnpj: CNPJ, emailEntidade: EMAIL_ENT,
        senha: SENHA, tipoInscricao: "ELEITOR", sistemaLabel: "AIU-ACP 2026",
      }),
    },
    {
      id: "aiuacp-rec-senha",
      grupo: "AIU-ACP",
      label: "Recuperação de Senha",
      subject: "Recuperação de senha — AIU-ACP 2026",
      ...emailRecuperacaoSenha({
        nome: NOME, senha: SENHA,
        portalUrl: `${base}/aiuacp/login`, sistemaLabel: "AIU-ACP 2026",
      }),
    },
    {
      id: "aiuacp-status-deferido",
      grupo: "AIU-ACP",
      label: "Status — Deferido",
      subject: "AIU-ACP 2026 — Atualização da sua inscrição",
      ...emailAtualizacaoStatus({
        nome: NOME, novoStatus: "DEFERIDO",
        portalUrl: `${base}/aiuacp/portal/minha-inscricao`, sistemaLabel: "AIU-ACP 2026",
      }),
    },
    {
      id: "aiuacp-status-indeferido",
      grupo: "AIU-ACP",
      label: "Status — Indeferido",
      subject: "AIU-ACP 2026 — Atualização da sua inscrição",
      ...emailAtualizacaoStatus({
        nome: NOME, novoStatus: "INDEFERIDO", motivo: MOTIVO,
        portalUrl: `${base}/aiuacp/portal/minha-inscricao`, sistemaLabel: "AIU-ACP 2026",
      }),
    },
  ];

  return (
    <div className="h-screen overflow-hidden">
      <EmailPreviewClient templates={templates} />
    </div>
  );
}
