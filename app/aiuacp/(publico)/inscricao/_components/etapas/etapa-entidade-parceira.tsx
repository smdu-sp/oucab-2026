"use client";

import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { CampoDataSelect } from "@/components/campo-data-select";
import type { FormularioAiuacpData } from "@/lib/schemas/formulario-aiuacp";
import { ANO_MIN_ABERTURA, ANO_MAX_ABERTURA } from "@/lib/schemas/formulario-aiuacp";

function formatarCNPJ(v: string): string {
  const d = v.replace(/[^\d]/g, "").slice(0, 14);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length <= 12) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

function formatarTelefone(v: string): string {
  const d = v.replace(/[^\d]/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}


export default function EtapaEntidadeParceira() {
  const { register, setValue, watch, formState: { errors } } = useFormContext<FormularioAiuacpData>();
  const e = (errors.entidadeParceira ?? {}) as Record<string, { message?: string }>;
  const papel = watch("chapaPapel");
  const papelParceira = papel === "TITULAR" ? "suplente" : "titular";

  return (
    <div className="space-y-5">
      <Alert>
        <Building2 className="h-4 w-4" />
        <AlertDescription>
          Dados da entidade parceira na chapa — ela indicará o(a) candidato(a) {papelParceira}.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2 space-y-2">
          <Label>Razão Social *</Label>
          <Input {...register("entidadeParceira.razaoSocial")} className={cn(e.razaoSocial && "border-red-500")} />
          {e.razaoSocial?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.razaoSocial.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>CNPJ *</Label>
          <Input
            value={watch("entidadeParceira.cnpj") ?? ""}
            onChange={(ev) => setValue("entidadeParceira.cnpj", formatarCNPJ(ev.target.value), { shouldValidate: true })}
            placeholder="00.000.000/0000-00"
            className={cn(e.cnpj && "border-red-500")}
          />
          {e.cnpj?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.cnpj.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>Data de Abertura *</Label>
          <CampoDataSelect
            idPrefixo="parceira-abertura"
            value={watch("entidadeParceira.dataAbertura")}
            onChange={(v, completo) => setValue("entidadeParceira.dataAbertura", v, { shouldValidate: completo })}
            anoMin={ANO_MIN_ABERTURA}
            anoMax={ANO_MAX_ABERTURA}
            invalido={!!e.dataAbertura}
          />
          <p className="text-xs text-muted-foreground">Edital: abertura até 27/11/2024 (mínimo de 2 anos antes da publicação).</p>
          {e.dataAbertura?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.dataAbertura.message}</p>}
        </div>

        <div className="md:col-span-2 space-y-2">
          <Label>Endereço da Sede *</Label>
          <Textarea {...register("entidadeParceira.sede")} rows={2} className={cn(e.sede && "border-red-500")} />
          {e.sede?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.sede.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>E-mail *</Label>
          <Input type="email" {...register("entidadeParceira.emailEntidade")} className={cn(e.emailEntidade && "border-red-500")} />
          {e.emailEntidade?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.emailEntidade.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>Telefone</Label>
          <Input
            value={watch("entidadeParceira.telefone") ?? ""}
            onChange={(ev) => setValue("entidadeParceira.telefone", formatarTelefone(ev.target.value))}
            placeholder="(00) 00000-0000"
          />
        </div>

        <div className="md:col-span-2 space-y-2">
          <Label>Nome do Representante Legal da Entidade Parceira *</Label>
          <Input {...register("entidadeParceira.repNome")} className={cn(e.repNome && "border-red-500")} />
          {e.repNome?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.repNome.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>CPF do Representante Legal *</Label>
          <Input
            value={watch("entidadeParceira.repCpf") ?? ""}
            onChange={(ev) => setValue("entidadeParceira.repCpf", ev.target.value.replace(/\D/g, "").slice(0, 11), { shouldValidate: true })}
            placeholder="000.000.000-00"
            className={cn(e.repCpf && "border-red-500")}
          />
          {e.repCpf?.message && <p className="text-sm text-red-500 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{e.repCpf.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>Título de Eleitor do Representante</Label>
          <Input
            value={watch("entidadeParceira.repTituloEleitor") ?? ""}
            onChange={(ev) => setValue("entidadeParceira.repTituloEleitor", ev.target.value.replace(/\D/g, "").slice(0, 12))}
            placeholder="000000000000"
          />
        </div>

        <div className="space-y-2">
          <Label>Domicílio Eleitoral do Representante</Label>
          <Input {...register("entidadeParceira.repDomicilio")} placeholder="Município/UF" />
        </div>
      </div>
    </div>
  );
}
