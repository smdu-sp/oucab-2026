import HeaderAiuacp from "./_components/header";
import FooterAiuacp from "./_components/footer";

export default function AiuacpPublicoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <HeaderAiuacp />
      <main className="container mx-auto py-4 flex-1">
        {children}
      </main>
      <FooterAiuacp />
    </div>
  );
}
