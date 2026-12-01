"use client";

import { useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BASE_PATH } from "@/lib/config";

interface Props {
  slug: string;
  nome: string;
  ativaInicial: boolean;
}

export default function ToggleEntidade({ slug, nome, ativaInicial }: Props) {
  const [ativa, setAtiva] = useState(ativaInicial);
  const [isPending, startTransition] = useTransition();

  const alternar = (novoValor: boolean) => {
    const anterior = ativa;
    setAtiva(novoValor);
    startTransition(async () => {
      try {
        const res = await fetch(`${BASE_PATH}/api/admin/entidades/${slug}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ativa: novoValor }),
        });
        if (!res.ok) throw new Error((await res.json()).error ?? "Erro ao atualizar");
        toast.success(`${slug.toUpperCase()} ${novoValor ? "ativada" : "desativada"}.`);
      } catch (err) {
        setAtiva(anterior);
        toast.error(err instanceof Error ? err.message : "Erro ao atualizar.");
      }
    });
  };

  return (
    <div className="flex items-center justify-between py-3 border-b last:border-b-0">
      <div className="space-y-0.5">
        <Label className="font-medium">{slug.toUpperCase()}</Label>
        <p className="text-sm text-muted-foreground">{nome}</p>
      </div>
      <div className="flex items-center gap-2">
        {isPending && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        <Switch checked={ativa} onCheckedChange={alternar} disabled={isPending} />
      </div>
    </div>
  );
}
