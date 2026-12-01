"use server";

import { signOut } from "@/auth/aiuacp";

export async function signOutAiuacp() {
  await signOut({ redirectTo: "/aiuacp/login" });
}
