"use client";

import { useEffect, useMemo, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const pad = (n: number) => String(n).padStart(2, "0");

function separar(valor: string | undefined) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor ?? "");
  return m ? { dia: m[1], mes: m[2], ano: m[3] } : { dia: "", mes: "", ano: "" };
}

function diasNoMes(mes: string, ano: string): number {
  if (!mes) return 31;
  // Sem ano escolhido, assume bissexto para permitir 29/02.
  return new Date(ano ? Number(ano) : 2000, Number(mes), 0).getDate();
}

type Props = {
  /** Data no formato DD/MM/AAAA, ou "" enquanto incompleta. */
  value: string | undefined;
  /** Recebe DD/MM/AAAA quando dia, mês e ano estão escolhidos; "" enquanto incompleta. */
  onChange: (valor: string, completo: boolean) => void;
  anoMin: number;
  anoMax: number;
  invalido?: boolean;
  idPrefixo?: string;
};

/** Campo de data em três selects (dia / mês / ano). */
export function CampoDataSelect({ value, onChange, anoMin, anoMax, invalido, idPrefixo }: Props) {
  const [partes, setPartes] = useState(() => separar(value));

  // Sincroniza quando o valor muda de fora (ex.: preenchimento automático ou rascunho).
  useEffect(() => {
    const externo = separar(value);
    if (externo.ano && `${externo.dia}/${externo.mes}/${externo.ano}` !== `${partes.dia}/${partes.mes}/${partes.ano}`) {
      setPartes(externo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const anos = useMemo(() => {
    const lista: string[] = [];
    for (let a = anoMax; a >= anoMin; a--) lista.push(String(a));
    return lista;
  }, [anoMin, anoMax]);

  const totalDias = diasNoMes(partes.mes, partes.ano);

  const atualizar = (campo: "dia" | "mes" | "ano", v: string) => {
    const novo = { ...partes, [campo]: v };
    if (novo.dia && Number(novo.dia) > diasNoMes(novo.mes, novo.ano)) novo.dia = "";
    setPartes(novo);
    const completo = !!(novo.dia && novo.mes && novo.ano);
    onChange(completo ? `${novo.dia}/${novo.mes}/${novo.ano}` : "", completo);
  };

  const trigger = cn(invalido && "border-red-500");

  return (
    <div className="grid grid-cols-[1fr_2fr_1.4fr] gap-2">
      <Select value={partes.dia} onValueChange={(v) => atualizar("dia", v)}>
        <SelectTrigger id={idPrefixo && `${idPrefixo}-dia`} aria-label="Dia" className={trigger}>
          <SelectValue placeholder="Dia" />
        </SelectTrigger>
        <SelectContent className="max-h-64">
          {Array.from({ length: totalDias }, (_, i) => pad(i + 1)).map((d) => (
            <SelectItem key={d} value={d}>{d}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={partes.mes} onValueChange={(v) => atualizar("mes", v)}>
        <SelectTrigger id={idPrefixo && `${idPrefixo}-mes`} aria-label="Mês" className={trigger}>
          <SelectValue placeholder="Mês" />
        </SelectTrigger>
        <SelectContent className="max-h-64">
          {MESES.map((nome, i) => (
            <SelectItem key={nome} value={pad(i + 1)}>{nome}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={partes.ano} onValueChange={(v) => atualizar("ano", v)}>
        <SelectTrigger id={idPrefixo && `${idPrefixo}-ano`} aria-label="Ano" className={trigger}>
          <SelectValue placeholder="Ano" />
        </SelectTrigger>
        <SelectContent className="max-h-64">
          {anos.map((a) => (
            <SelectItem key={a} value={a}>{a}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
