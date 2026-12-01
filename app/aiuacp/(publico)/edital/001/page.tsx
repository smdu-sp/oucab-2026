import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Download } from "lucide-react";

const ANEXOS = [
  { nome: "Anexo I — Requerimento de Inscrição", arquivo: "Anexo I - Requerimento de Inscrição.pdf" },
  { nome: "Anexo II — Comprovação de Atuação na Região", arquivo: "Anexo II - Comprovação de Atuação.pdf" },
  { nome: "Anexo III — Requerimento de Inscrição de Entidade Eleitora", arquivo: "Anexo III - Requerimento de Inscrição Entidade Eleitora.pdf" },
  { nome: "Anexo IV — Requerimento de Inscrição de Chapa", arquivo: "Anexo IV - Requerimento de Inscrição de Chapa.pdf" },
];

export default function EditalAiuacp001Page() {
  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Edital de Eleição AIU-ACP — Biênio 2027-2029</h1>
        <p className="text-muted-foreground mt-1">
          Edital nº 001/2026/SPUrbanismo/AIU-ACP — eleição dos representantes de entidades da
          sociedade civil para o Conselho Gestor da Área de Intervenção Urbana do Arco Pinheiros
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Edital
          </CardTitle>
        </CardHeader>
        <CardContent>
          <a
            href="/aiuacp/editais/Edital de Eleição AIU-ACP.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 rounded-md border hover:bg-muted transition-colors"
          >
            <FileText className="w-5 h-5 text-red-500 flex-shrink-0" />
            <span className="flex-1 font-medium">Edital nº 001/2026/SPUrbanismo/AIU-ACP — Biênio 2027-2029</span>
            <Download className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          </a>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Anexos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {ANEXOS.map(({ nome, arquivo }) => (
            <a
              key={arquivo}
              href={`/aiuacp/editais/anexos/${encodeURIComponent(arquivo)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-md border hover:bg-muted transition-colors"
            >
              <FileText className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span className="flex-1 font-medium">{nome}</span>
              <Download className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </a>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
