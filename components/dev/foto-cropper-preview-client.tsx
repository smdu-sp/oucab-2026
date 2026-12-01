"use client";

import { useState } from "react";
import { FotoCropperInput } from "@/components/foto-cropper-input";

export default function FotoCropperPreviewClient() {
  const [foto, setFoto] = useState<File | null>(null);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <h1 className="text-xl font-bold">Canvas de Foto 3×4</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Reproduz o componente usado na etapa de foto do candidato — envie uma imagem e recorte na proporção 3×4.
          </p>
        </div>

        <FotoCropperInput value={foto} onChange={setFoto} />

        {foto && (
          <div className="rounded-lg border p-4 text-sm space-y-1">
            <p className="font-medium">Arquivo gerado</p>
            <p className="text-muted-foreground">Nome: {foto.name}</p>
            <p className="text-muted-foreground">Tipo: {foto.type}</p>
            <p className="text-muted-foreground">Tamanho: {(foto.size / 1024).toFixed(1)} KB</p>
          </div>
        )}
      </div>
    </div>
  );
}
