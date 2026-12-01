"use client";

import { useFormContext } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Vote } from "lucide-react";
import type { FormularioAiuacpData } from "@/lib/schemas/formulario-aiuacp";

function formatarCPF(v: string): string {
  const d = v.replace(/[^\d]/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export default function EtapaProcuradorAiuacp() {
  const { register, watch, setValue, formState: { errors } } = useFormContext<FormularioAiuacpData>();
  const usaProcurador = watch("usaProcurador");
  const e = errors as Record<string, { message?: string } | undefined>;

  return (
    <div className="space-y-5">
      <Alert>
        <Vote className="h-4 w-4" />
        <AlertDescription>
          Art. 3º §3º do Edital: caso a candidatura seja homologada, a entidade será automaticamente
          cadastrada como eleitora. Se o(a) representante legal não puder comparecer à Assembleia e a
          entidade desejar indicar um(a) procurador(a) desde já, informe os dados abaixo e anexe o
          Anexo III assinado com a procuração outorgada.
        </AlertDescription>
      </Alert>

      <div className="flex items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <Label htmlFor="usaProcurador">Vou indicar um(a) procurador(a) para a Assembleia</Label>
          <p className="text-sm text-muted-foreground">Deixe desligado se o(a) próprio(a) representante legal votará.</p>
        </div>
        <Switch
          id="usaProcurador"
          checked={!!usaProcurador}
          onCheckedChange={(v) => setValue("usaProcurador", v, { shouldValidate: true })}
        />
      </div>

      {usaProcurador && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-2">
              <Label>Nome do(a) Procurador(a) *</Label>
              <Input {...register("procuradorNome")} placeholder="Nome completo" maxLength={100} />
              {e.procuradorNome?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.procuradorNome.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>CPF *</Label>
              <Input
                {...register("procuradorCpf")}
                onChange={(ev) => setValue("procuradorCpf", formatarCPF(ev.target.value), { shouldValidate: true })}
                placeholder="000.000.000-00"
                maxLength={14}
              />
              {e.procuradorCpf?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.procuradorCpf.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Título de Eleitor</Label>
              <Input
                {...register("procuradorTituloEleitor")}
                onChange={(ev) => setValue("procuradorTituloEleitor", ev.target.value.replace(/\D/g, "").slice(0, 12))}
                placeholder="000000000000"
                maxLength={12}
              />
            </div>

            <div className="space-y-2">
              <Label>Gênero</Label>
              <Select value={watch("procuradorGenero") ?? ""} onValueChange={(v) => setValue("procuradorGenero", v as any)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FEMININO">Feminino ou que se autodeclare como tal</SelectItem>
                  <SelectItem value="MASCULINO">Masculino</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Na próxima etapa você anexará o Anexo III assinado com a procuração outorgada pelo representante legal.
          </p>
        </div>
      )}
    </div>
  );
}
