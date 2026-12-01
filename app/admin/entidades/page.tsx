import { dbCore } from "@/lib/prisma-core";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ToggleEntidade from "./_components/toggle-entidade";

export default async function AdminEntidadesPage() {
  const entidades = await dbCore.entidadeEleitoral.findMany({ orderBy: { nome: "asc" } });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold">Entidades Eleitorais</h2>
        <p className="text-muted-foreground text-sm">
          Ative ou desative o acesso público (site, login, portal e área administrativa) de cada
          processo eleitoral. A mudança é imediata, sem precisar reimplantar o sistema.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Status</CardTitle></CardHeader>
        <CardContent className="space-y-1">
          {entidades.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhuma entidade cadastrada ainda. Rode <code className="font-mono">npm run core:seed</code>.
            </p>
          )}
          {entidades.map((e) => (
            <ToggleEntidade key={e.id} slug={e.slug} nome={e.nome} ativaInicial={e.ativa} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
