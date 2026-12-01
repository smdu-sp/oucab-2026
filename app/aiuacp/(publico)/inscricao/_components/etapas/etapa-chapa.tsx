"use client";

import { useFormContext } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Info } from "lucide-react";
import type { FormularioAiuacpData } from "@/lib/schemas/formulario-aiuacp";

export default function EtapaChapaAiuacp() {
  const { register, watch, setValue, formState: { errors } } = useFormContext<FormularioAiuacpData>();
  const fazParteChapa = watch("fazParteChapa");
  const e = errors as Record<string, { message?: string } | undefined>;

  return (
    <div className="space-y-5">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Art. 3º do Edital: é possível concorrer em chapa única, com titular de uma entidade e
          suplente de outra, do mesmo segmento. Nesse caso, a inscrição é uma só — você informará
          os dados das duas entidades e dos dois candidatos aqui mesmo.
        </AlertDescription>
      </Alert>

      <div className="flex items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <Label htmlFor="fazParteChapa">Esta candidatura é uma chapa com outra entidade?</Label>
          <p className="text-sm text-muted-foreground">Deixe desligado se esta entidade concorre sozinha, com seu próprio titular e suplente.</p>
        </div>
        <Switch
          id="fazParteChapa"
          checked={!!fazParteChapa}
          onCheckedChange={(v) => setValue("fazParteChapa", v, { shouldValidate: true })}
        />
      </div>

      {fazParteChapa && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="space-y-2">
            <Label>Nome da Chapa *</Label>
            <Input {...register("nomeChapa")} maxLength={100} />
            {e.nomeChapa?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.nomeChapa.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Esta entidade (a que está preenchendo a inscrição) indica qual candidato(a)? *</Label>
            <Select value={watch("chapaPapel") ?? ""} onValueChange={(v) => setValue("chapaPapel", v as any, { shouldValidate: true })}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TITULAR">O(a) titular da chapa</SelectItem>
                <SelectItem value="SUPLENTE">O(a) suplente da chapa</SelectItem>
              </SelectContent>
            </Select>
            {e.chapaPapel?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.chapaPapel.message}</p>}
            <p className="text-xs text-muted-foreground">
              Nas próximas etapas você informará seu próprio candidato(a) e, mais à frente, os dados
              da entidade parceira e do(a) candidato(a) complementar (quem a parceira indica).
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
