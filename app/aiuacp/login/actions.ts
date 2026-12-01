"use server";

import { signIn } from "@/auth/aiuacp";
import { AuthError } from "next-auth";

export async function loginAiuacp(login: string, senha: string): Promise<{ error: string } | void> {
  try {
    await signIn("credentials", {
      login,
      senha,
      redirectTo: "/aiuacp/candidaturas",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Credenciais incorretas." };
    }
    throw error;
  }
}
