"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Home, Clock } from "lucide-react";
import Link from "next/link";

function AgradecimentoConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const protocolo = searchParams.get("protocolo");

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push("/aiuacp");
    }, 30000);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="max-w-2xl w-full space-y-6 mx-auto">
      <Card className="text-center shadow-lg border-green-200">
        <CardHeader className="pb-4">
          <div className="flex justify-center mb-4">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <CardTitle className="text-2xl md:text-3xl text-green-700 mb-2">
            Inscrição Realizada com Sucesso!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-3">
            <p className="text-lg text-gray-700">
              Sua inscrição para a <strong>AIU-ACP — Área de Intervenção Urbana Arco Pinheiros</strong> foi enviada com sucesso.
            </p>
            <p className="text-muted-foreground">
              Seus dados foram salvos e estão aguardando análise e aprovação pela Comissão Eleitoral.
            </p>
            <p className="text-muted-foreground text-sm">
              Verifique o e-mail cadastrado para receber as credenciais de acesso ao portal.
            </p>
          </div>

          {protocolo && (
            <div className="bg-violet-50 border border-violet-200 rounded-lg p-4 space-y-1">
              <p className="text-xs font-semibold text-violet-700 uppercase tracking-wide">Protocolo de consulta</p>
              <p className="text-xl font-mono font-bold text-violet-900">{protocolo}</p>
              <p className="text-sm text-violet-700">Guarde esse número: ele também foi enviado para o seu e-mail e pode ser usado para consultar o status da inscrição.</p>
            </div>
          )}

          <div className="bg-blue-50 rounded-lg p-4 space-y-3">
            <h4 className="font-semibold text-blue-800 flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Próximos Passos
            </h4>
            <ul className="text-sm text-blue-700 space-y-2">
              <li className="flex items-start gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                <span>Você receberá um e-mail com suas credenciais de acesso ao portal</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                <span>Sua inscrição será analisada pela Comissão Eleitoral</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                <span>Acompanhe o status pelo portal após efetuar login</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button asChild className="flex-1">
              <Link href="/aiuacp" className="flex items-center gap-2">
                <Home className="w-4 h-4" />
                Voltar ao Início
              </Link>
            </Button>
            <Button asChild variant="outline" className="flex-1">
              <Link href="/aiuacp/login">
                Acessar o Portal
              </Link>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground mt-4">
            Esta página será redirecionada automaticamente para o início em 30 segundos.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AgradecimentoAiuacp() {
  return (
    <Suspense fallback={null}>
      <AgradecimentoConteudo />
    </Suspense>
  );
}
