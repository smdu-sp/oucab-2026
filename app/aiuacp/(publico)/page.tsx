export const dynamic = "force-dynamic";

import Link from "next/link";
import nextDynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Info, AlertTriangle, Search } from "lucide-react";
import {
  periodoInscricaoCandidatosAiuacpAberto,
  periodoInscricaoEleitoresAiuacpAberto,
  prazoCandidatosAiuacpEncerrado,
} from "@/lib/config";

const MapaVisualizacao = nextDynamic(() => import("./_components/mapa-visualizacao"));

export default function AiuacpHome() {
  const candidatosAberto = periodoInscricaoCandidatosAiuacpAberto();
  const eleitoresAberto = periodoInscricaoEleitoresAiuacpAberto();
  const candidatosEncerrado = prazoCandidatosAiuacpEncerrado();

  return (
    <div className="space-y-4">
      {candidatosEncerrado && !eleitoresAberto && (
        <div className="rounded-none md:rounded-md border border-amber-400 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-600 px-6 py-5 flex gap-4 items-start">
          <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <p className="text-lg font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wide">
              Inscrições para candidatos encerradas
            </p>
          </div>
        </div>
      )}

      <div className="text-center space-y-2 flex flex-col items-center gap-2 px-4 md:px-0">
        <h2 className="text-3xl font-bold">Eleição do Conselho Gestor AIU-ACP</h2>
        <p className="text-muted-foreground text-sm">
          Área de Intervenção Urbana do Arco Pinheiros — biênio 2027-2029
        </p>
        <Link href="/aiuacp/edital/001" className="text-muted-foreground underline hover:text-foreground transition-colors">
          Edital de Eleição AIU-ACP
        </Link>
      </div>

      <section className="rounded-none md:rounded-md border-2 border-primary/20 bg-primary/5 p-6 md:p-8 text-center space-y-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Pronto para participar?</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Faça sua inscrição como candidato ou eleitor.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 justify-center">
          {candidatosAberto && (
            <Button asChild size="lg" className="text-lg px-8">
              <Link href="/aiuacp/inscricao">
                Inscrição de Candidatos
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          )}

          {eleitoresAberto && (
            <Button asChild size="lg" variant="outline" className="text-lg px-8">
              <Link href="/aiuacp/inscricao?tipo=ELEITOR">
                Inscrição de Eleitores
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          )}

          <Button variant="outline" size="lg" className="text-lg px-8" asChild>
            <Link href="/aiuacp/consulta">
              Consultar Inscrição
              <Search className="ml-2 h-5 w-5" />
            </Link>
          </Button>

          <Button variant="outline" size="lg" className="text-lg px-8" asChild>
            <a
              href="https://gestaourbana.prefeitura.sp.gov.br/conselho-gestor-da-area-de-intervencao-urbana-do-arco-pinheiros/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Saiba Mais
              <Info className="ml-2 h-5 w-5" />
            </a>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Já se inscreveu? Consulte o status com o número de protocolo recebido por e-mail ou o CPF do representante legal.
        </p>
      </section>

      <Card className="rounded-none md:rounded-md">
        <CardHeader>
          <CardTitle>Área de Abrangência</CardTitle>
          <CardDescription>
            Visualize a região contemplada pelo perímetro da AIU-ACP
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <MapaVisualizacao height="400px" />
          <p className="text-xs text-muted-foreground text-center">
            Perímetro oficial da AIU-ACP, conforme a Lei Municipal nº 18.222/2024 (Mapa I).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
