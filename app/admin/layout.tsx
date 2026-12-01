import { auth } from "@/auth/core";
import BtnSignOutAdmin from "./_components/btn-signout-admin";

// A proteção de acesso (redirecionar para /admin/login sem sessão) é feita no
// middleware; aqui só decidimos a apresentação (mostrar ou não o cabeçalho).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) return <>{children}</>;

  return (
    <div className="min-h-svh flex flex-col">
      <header className="border-b px-6 py-3 flex items-center justify-between">
        <h1 className="font-semibold">Admin Geral — Entidades Eleitorais</h1>
        <BtnSignOutAdmin />
      </header>
      <main className="flex-1 container mx-auto py-8 px-4">{children}</main>
    </div>
  );
}
