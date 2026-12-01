'use client';

import { SessionProvider } from "next-auth/react";
import { ReactNode } from "react";

export function AuthProviderAiuacp({ children }: { children: ReactNode }) {
  return (
    <SessionProvider basePath="/api/auth-aiuacp">
      {children}
    </SessionProvider>
  );
}
