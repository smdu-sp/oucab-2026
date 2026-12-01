import { dbCore } from "@/lib/prisma-core";
import Credentials from "next-auth/providers/credentials";

export const authCoreConfig = {
  providers: [
    Credentials({
      id: "credentials",
      name: "credentials",
      credentials: {
        login: {},
        senha: {},
      },
      authorize: async (credentials) => {
        const { login, senha } = credentials ?? {};
        if (!login || !senha) return null;

        const admin = await dbCore.adminGeral.findFirst({
          where: { OR: [{ login: login as string }, { email: login as string }] },
        });
        if (!admin) return null;

        // Mesma lógica de login interno (LDAP/AD da prefeitura) usada pelos usuários
        // tipo INTERNO nas demais entidades; admin geral não tem senha local.
        if (process.env.ENVIRONMENT !== "local") {
          const response = await fetch(`${process.env.AUTH_SERVER}ldap/autenticar`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ login: admin.login, senha: senha as string }),
          });
          if (response.status !== 200) {
            const responseJson = await response.json();
            throw new Error(responseJson.message || "Erro ao autenticar usuário");
          }
        }

        return {
          id: admin.id,
          email: admin.email,
          nome: admin.nome,
          login: admin.login,
          // Campo exigido pela tipagem global de NextAuth (next-auth.d.ts), compartilhada
          // entre todas as entidades; o admin geral não tem papel equivalente a "externo".
          tipo: "admin" as const,
        };
      },
    }),
  ],

  callbacks: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.nome = user.nome;
        token.login = user.login;
      }
      return token;
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async session({ session, token }: any) {
      session.user.id = token.id;
      session.user.email = token.email;
      session.user.nome = token.nome;
      session.user.login = token.login;
      return session;
    },
  },

  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },
  trustHost: true,
};
