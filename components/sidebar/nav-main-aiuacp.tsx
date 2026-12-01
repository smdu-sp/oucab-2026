import { FileCheck, UserCheck, Users, Mail } from "lucide-react";
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "../link";
import { validaUsuarioAiuacp } from "@/services/usuario-aiuacp";

export async function NavMainAiuacp() {
  const usuario = await validaUsuarioAiuacp();
  if (!usuario) return null;

  const isAdmin = usuario.permissao && ["DEV", "ADM"].includes(usuario.permissao.toString());
  const isDev = usuario.permissao?.toString() === "DEV";

  return (
    <SidebarContent>
      <SidebarGroup className="space-y-2">
        {isAdmin && (
          <>
            <SidebarGroupLabel>AIU-ACP</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem className="z-50">
                <Link href="/aiuacp/candidaturas">
                  <FileCheck />
                  <span>Candidaturas</span>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem className="z-50">
                <Link href="/aiuacp/eleitores">
                  <UserCheck />
                  <span>Eleitores</span>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem className="z-50">
                <Link href="/aiuacp/usuarios">
                  <Users />
                  <span>Usuários</span>
                </Link>
              </SidebarMenuItem>
              {isDev && (
                <SidebarMenuItem className="z-50">
                  <Link href="/aiuacp/dev/emails">
                    <Mail />
                    <span>Modelos de E-mail</span>
                  </Link>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </>
        )}
      </SidebarGroup>
    </SidebarContent>
  );
}
