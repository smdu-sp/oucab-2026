"use server";

import { signIn, signOut } from "@/auth/core";
import { AuthError } from "next-auth";

export async function loginAdmin(login: string, senha: string): Promise<{ error: string } | void> {
  try {
    await signIn("credentials", {
      login,
      senha,
      redirectTo: "/admin/entidades",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Credenciais incorretas." };
    }
    throw error;
  }
}

export async function signOutAdmin() {
  await signOut({ redirectTo: "/admin/login" });
}
