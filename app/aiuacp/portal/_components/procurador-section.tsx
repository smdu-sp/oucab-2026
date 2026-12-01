"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Vote, FileIcon } from "lucide-react";
import { toast } from "sonner";
import { BASE_PATH } from "@/lib/config";
import DragDropInput from "@/components/drag-drop-input";

interface Dados {
  exists: boolean;
  usaProcurador?: boolean;
  procuradorNome?: string | null;
  procuradorCpf?: string | null;
  procuradorTituloEleitor?: string | null;
  procuradorGenero?: string | null;
  arquivo?: { id: string; nome: string; tamanho: number } | null;
}

function formatarCPF(v: string): string {
  const d = v.replace(/[^\d]/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function ProcuradorSectionAiuacp() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [usaProcurador, setUsaProcurador] = useState(false);
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [tituloEleitor, setTituloEleitor] = useState("");
  const [genero, setGenero] = useState<string>("");
  const [arquivo, setArquivo] = useState<File[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${BASE_PATH}/api/aiuacp/portal/procurador`);
        const data: Dados = await res.json();
        setDados(data);
        if (data.exists) {
          setUsaProcurador(!!data.usaProcurador);
          setNome(data.procuradorNome ?? "");
          setCpf(data.procuradorCpf ? formatarCPF(data.procuradorCpf) : "");
          setTituloEleitor(data.procuradorTituloEleitor ?? "");
          setGenero(data.procuradorGenero ?? "");
        }
      } catch {
        toast.error("Erro ao carregar dados do procurador.");
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!dados?.exists) return null;

  async function salvar() {
    if (usaProcurador && (!nome.trim() || cpf.replace(/\D/g, "").length !== 11)) {
      toast.error("Informe o nome e um CPF válido do(a) procurador(a).");
      return;
    }
    if (usaProcurador && !dados?.arquivo && arquivo.length === 0) {
      toast.error("Anexe o Anexo III assinado com a procuração outorgada.");
      return;
    }

    setIsSaving(true);
    try {
      const fd = new FormData();
      fd.append("usaProcurador", usaProcurador ? "true" : "false");
      fd.append("procuradorNome", nome);
      fd.append("procuradorCpf", cpf);
      fd.append("procuradorTituloEleitor", tituloEleitor);
      fd.append("procuradorGenero", genero);
      if (arquivo[0]) fd.append("arquivo", arquivo[0]);

      const res = await fetch(`${BASE_PATH}/api/aiuacp/portal/procurador`, { method: "PUT", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao salvar");

      setDados((prev) => prev ? { ...prev, usaProcurador, procuradorNome: nome, procuradorCpf: cpf, procuradorTituloEleitor: tituloEleitor, procuradorGenero: genero, arquivo: data.arquivo ?? prev.arquivo } : prev);
      setArquivo([]);
      toast.success("Informações do(a) procurador(a) salvas com sucesso!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Vote className="w-4 h-4" />
          Procurador(a) para a Assembleia (Art. 3º §3º)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertDescription className="text-sm">
            Sua entidade foi automaticamente cadastrada como eleitora, já que a candidatura foi homologada.
            Caso o representante legal não possa comparecer à Assembleia e deseje indicar um(a) procurador(a),
            informe os dados abaixo e anexe o Anexo III assinado com a procuração outorgada.
          </AlertDescription>
        </Alert>

        <div className="flex items-center gap-3">
          <Switch id="usaProcurador" checked={usaProcurador} onCheckedChange={setUsaProcurador} />
          <Label htmlFor="usaProcurador" className="cursor-pointer font-medium">
            Vou indicar um(a) procurador(a)
          </Label>
        </div>

        {usaProcurador && (
          <div className="space-y-4 ml-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-2">
                <Label>Nome do(a) Procurador(a) *</Label>
                <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome completo" />
              </div>
              <div className="space-y-2">
                <Label>CPF *</Label>
                <Input value={cpf} onChange={(e) => setCpf(formatarCPF(e.target.value))} placeholder="000.000.000-00" maxLength={14} />
              </div>
              <div className="space-y-2">
                <Label>Título de Eleitor</Label>
                <Input value={tituloEleitor} onChange={(e) => setTituloEleitor(e.target.value.replace(/\D/g, "").slice(0, 12))} placeholder="000000000000" maxLength={12} />
              </div>
              <div className="space-y-2">
                <Label>Gênero</Label>
                <Select value={genero} onValueChange={setGenero}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FEMININO">Feminino ou que se autodeclare como tal</SelectItem>
                    <SelectItem value="MASCULINO">Masculino</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Anexo III assinado com a procuração *</Label>
              {dados?.arquivo && arquivo.length === 0 && (
                <div className="flex items-center gap-2 bg-muted/40 border rounded p-2 text-sm">
                  <FileIcon className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">{dados.arquivo.nome}</span>
                  <span className="flex-shrink-0 text-muted-foreground">{formatBytes(dados.arquivo.tamanho)}</span>
                </div>
              )}
              <DragDropInput
                multiple={false}
                maxFiles={1}
                accept="application/pdf,image/*"
                buttonText={dados?.arquivo ? "Substituir arquivo" : "Selecionar arquivo"}
                dropzoneText="Arraste e solte o arquivo aqui"
                helperText="PDF ou imagem · máx. 50 MB"
                maxSize={50 * 1024 * 1024}
                onChange={setArquivo}
                value={arquivo}
              />
            </div>
          </div>
        )}

        <Button onClick={salvar} disabled={isSaving}>
          {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</> : "Salvar"}
        </Button>
      </CardContent>
    </Card>
  );
}
