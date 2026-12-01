import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function EntidadeIndisponivel() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6 bg-muted dark:bg-background">
      <Card className="max-w-md w-full">
        <CardHeader className="items-center text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-muted-foreground" />
          <CardTitle className="text-xl">Processo indisponível</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-muted-foreground text-sm">
            Este processo eleitoral não está disponível no momento. Tente novamente mais tarde.
          </p>
          <Link href="/" className="text-sm text-primary underline underline-offset-2">
            Voltar para a página inicial
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
