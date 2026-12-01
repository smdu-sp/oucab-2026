"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BASE_PATH } from "@/lib/config";
import { EnumBadge } from "@/components/enum-badge";
import { STATUS_INFO, getInfo } from "@/lib/labels";
import { pareceProtocoloAiuacp } from "@/lib/protocolo-aiuacp-format";

type ConsultaResposta = {
  found: boolean;
  tipo?: "candidato" | "eleitor";
  cpf?: string;
  nome?: string | null;
  status?: "EM_ANALISE" | "DEFERIDO" | "INDEFERIDO" | null;
  criadoEm?: string;
  atualizadoEm?: string;
};

function limparCPF(valor: string) {
  return valor.replace(/\D/g, "");
}

function formatarCPF(valor: string) {
  const v = limparCPF(valor).slice(0, 11);
  const partes = [v.slice(0, 3), v.slice(3, 6), v.slice(6, 9), v.slice(9, 11)].filter(Boolean);
  if (partes.length === 4) return `${partes[0]}.${partes[1]}.${partes[2]}-${partes[3]}`;
  if (partes.length === 3) return `${partes[0]}.${partes[1]}.${partes[2]}`;
  if (partes.length === 2) return `${partes[0]}.${partes[1]}`;
  return partes[0] || "";
}

function validarCPF(valor: string) {
  const cpf = limparCPF(valor);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += parseInt(cpf[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== parseInt(cpf[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += parseInt(cpf[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === parseInt(cpf[10]);
}

// Detecta se o texto já parece um protocolo (tem letras) pra não formatar como CPF.
function pareceEmDigitacaoDeProtocolo(valor: string) {
  return /[A-Za-z]/.test(valor);
}

export default function ConsultaCadastroAiuacpPage() {
  const [entrada, setEntrada] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [resultado, setResultado] = useState<ConsultaResposta | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const comoProtocolo = pareceEmDigitacaoDeProtocolo(entrada);

  async function consultar() {
    setErro(null);
    setResultado(null);

    let busca = entrada.trim();
    if (!comoProtocolo) {
      busca = limparCPF(entrada);
      if (!validarCPF(busca)) {
        setErro("CPF inválido. Verifique e tente novamente, ou informe o número de protocolo (AIUACP-2027-XXXXXXXXX).");
        return;
      }
    } else if (!pareceProtocoloAiuacp(busca)) {
      setErro("Protocolo inválido. Verifique o número (formato AIUACP-2027-XXXXXXXXX).");
      return;
    }

    setCarregando(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/aiuacp/consulta-cadastro/${encodeURIComponent(busca)}`);
      const json: ConsultaResposta = await res.json();
      setResultado(json);
      if (!res.ok && !json.found) {
        setErro(comoProtocolo ? "Protocolo não encontrado." : "CPF não encontrado.");
      }
    } catch {
      setErro("Erro ao consultar. Tente novamente em instantes.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="space-y-6">
        <div className="text-center space-y-2 px-4">
          <h2 className="text-3xl font-bold">Consultar status da inscrição</h2>
          <p className="text-muted-foreground">Informe o número de protocolo recebido por e-mail ou o CPF do representante legal para verificar o status da inscrição.</p>
        </div>

        <Card className="max-w-2xl mx-auto max-sm:rounded-none">
          <CardContent className="space-y-4 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-end">
              <div className="space-y-2">
                <Label htmlFor="busca">Protocolo ou CPF do Representante Legal</Label>
                <Input
                  id="busca"
                  placeholder="AIUACP-2027-000000001 ou 000.000.000-00"
                  value={comoProtocolo ? entrada : formatarCPF(entrada)}
                  onChange={(e) => setEntrada(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") consultar(); }}
                />
              </div>
              <Button onClick={consultar} disabled={carregando} className="md:self-end">
                {carregando ? "Consultando..." : "Consultar"}
              </Button>
            </div>

            {erro && <div className="text-sm text-red-600">{erro}</div>}

            {resultado && (
              <div className="space-y-2">
                {resultado.nome && (
                  <div className="text-sm text-muted-foreground">{resultado.nome}</div>
                )}
                {resultado.tipo && (
                  <div className="text-sm text-muted-foreground capitalize">
                    Tipo: {resultado.tipo}
                  </div>
                )}
                {resultado.status
                  ? <EnumBadge info={getInfo(STATUS_INFO, resultado.status)} />
                  : <EnumBadge info={{ label: "Não encontrado", className: "bg-gray-100 text-gray-700 border-gray-300" }} />
                }
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
