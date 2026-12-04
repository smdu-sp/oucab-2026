"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** Date → AAAA-MM-DD (formato do input nativo), no fuso local. */
function paraIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** DD/MM/AAAA → AAAA-MM-DD ("" se incompleta). */
function brParaIso(v: string | undefined): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v ?? "");
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
}

/** AAAA-MM-DD → DD/MM/AAAA ("" se vazia). */
function isoParaBr(v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

type Props = {
  /** Data no formato DD/MM/AAAA (formato usado no schema e na API). */
  value: string | undefined;
  /** Recebe DD/MM/AAAA, ou "" enquanto a data estiver vazia/incompleta. */
  onChange: (valor: string) => void;
  min?: Date;
  max?: Date;
  invalido?: boolean;
  id?: string;
};

/** Campo de data nativo do navegador (com calendário), guardando o valor como DD/MM/AAAA. */
export function CampoData({ value, onChange, min, max, invalido, id }: Props) {
  return (
    <Input
      id={id}
      type="date"
      value={brParaIso(value)}
      min={min ? paraIso(min) : undefined}
      max={max ? paraIso(max) : undefined}
      onChange={(ev) => onChange(isoParaBr(ev.target.value))}
      className={cn("w-full", invalido && "border-red-500")}
    />
  );
}
