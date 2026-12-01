"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, Minus, ChevronUp } from "lucide-react";

interface Props {
  serverTimeISO: string;
  serverTzOffsetMinutes: number;
  prazoISO: string;
  prazoAiusceISO: string;
  inicioAiuvlCandidatosISO?: string;
  prazoAiuvlCandidatosISO?: string;
  inicioAiuvlEleitoresISO?: string;
  prazoAiuvlEleitoresISO?: string;
  inicioAiuacpCandidatosISO?: string;
  prazoAiuacpCandidatosISO?: string;
  inicioAiuacpEleitoresISO?: string;
  prazoAiuacpEleitoresISO?: string;
}

function formatComOffset(date: Date, offsetMinutes: number): string {
  const local = new Date(date.getTime() + offsetMinutes * 60_000);
  const dd = local.getUTCDate().toString().padStart(2, "0");
  const mm = (local.getUTCMonth() + 1).toString().padStart(2, "0");
  const yyyy = local.getUTCFullYear();
  const hh = local.getUTCHours().toString().padStart(2, "0");
  const min = local.getUTCMinutes().toString().padStart(2, "0");
  const ss = local.getUTCSeconds().toString().padStart(2, "0");
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absMin = Math.abs(offsetMinutes);
  const oh = Math.floor(absMin / 60).toString().padStart(2, "0");
  const om = (absMin % 60).toString().padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss} (UTC${sign}${oh}:${om})`;
}

export default function RelogioServidor({
  serverTimeISO,
  serverTzOffsetMinutes,
  prazoISO,
  prazoAiusceISO,
  inicioAiuvlCandidatosISO,
  prazoAiuvlCandidatosISO,
  inicioAiuvlEleitoresISO,
  prazoAiuvlEleitoresISO,
  inicioAiuacpCandidatosISO,
  prazoAiuacpCandidatosISO,
  inicioAiuacpEleitoresISO,
  prazoAiuacpEleitoresISO,
}: Props) {
  const [delta] = useState(() => new Date(serverTimeISO).getTime() - Date.now());
  const [agora, setAgora] = useState(() => new Date(Date.now() + delta));
  const [minimizado, setMinimizado] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => setAgora(new Date(Date.now() + delta)), 1000);
    return () => clearInterval(id);
  }, [delta]);

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      if (!dragging.current) return;
      setPos({ x: e.clientX - offset.current.x, y: e.clientY - offset.current.y });
    }
    function onMouseUp() { dragging.current = false; }
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  function onDragStart(e: React.MouseEvent) {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    offset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    // Ao iniciar o drag, converte posição bottom/right para top/left
    if (!pos) setPos({ x: rect.left, y: rect.top });
    dragging.current = true;
    e.preventDefault();
  }

  const prazo = new Date(prazoISO);
  const prazoAiusce = new Date(prazoAiusceISO);
  const inicioAiuvlCand = inicioAiuvlCandidatosISO ? new Date(inicioAiuvlCandidatosISO) : null;
  const prazoAiuvlCand = prazoAiuvlCandidatosISO ? new Date(prazoAiuvlCandidatosISO) : null;
  const inicioAiuvlEleit = inicioAiuvlEleitoresISO ? new Date(inicioAiuvlEleitoresISO) : null;
  const prazoAiuvlEleit = prazoAiuvlEleitoresISO ? new Date(prazoAiuvlEleitoresISO) : null;
  const inscricoesAbertas = agora < prazo;
  const aiusceAberta = agora < prazoAiusce;
  const aiuvlCandAberta = inicioAiuvlCand && prazoAiuvlCand ? agora >= inicioAiuvlCand && agora <= prazoAiuvlCand : false;
  const aiuvlEleitAberta = inicioAiuvlEleit && prazoAiuvlEleit ? agora >= inicioAiuvlEleit && agora <= prazoAiuvlEleit : false;
  const inicioAiuacpCand = inicioAiuacpCandidatosISO ? new Date(inicioAiuacpCandidatosISO) : null;
  const prazoAiuacpCand = prazoAiuacpCandidatosISO ? new Date(prazoAiuacpCandidatosISO) : null;
  const inicioAiuacpEleit = inicioAiuacpEleitoresISO ? new Date(inicioAiuacpEleitoresISO) : null;
  const prazoAiuacpEleit = prazoAiuacpEleitoresISO ? new Date(prazoAiuacpEleitoresISO) : null;
  const aiuacpCandAberta = inicioAiuacpCand && prazoAiuacpCand ? agora >= inicioAiuacpCand && agora <= prazoAiuacpCand : false;
  const aiuacpEleitAberta = inicioAiuacpEleit && prazoAiuacpEleit ? agora >= inicioAiuacpEleit && agora <= prazoAiuacpEleit : false;

  const posStyle = pos
    ? { top: pos.y, left: pos.x, bottom: "auto", right: "auto" }
    : { bottom: "1rem", right: "1rem" };

  return (
    <div
      ref={cardRef}
      style={posStyle}
      className="fixed z-50 bg-background border rounded-lg shadow-lg text-xs min-w-[240px] opacity-90 hover:opacity-100 transition-opacity select-none"
    >
      {/* Cabeçalho — área de drag */}
      <div
        onMouseDown={onDragStart}
        className="flex items-center justify-between gap-1.5 px-3 py-2 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5 font-semibold text-sm text-foreground">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          Horário do Servidor
        </div>
        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setMinimizado((v) => !v)}
          className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded"
          title={minimizado ? "Expandir" : "Minimizar"}
        >
          {minimizado ? <ChevronUp className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Conteúdo recolhível */}
      {!minimizado && (
        <div className="px-3 pb-3 space-y-1">
          <div className="font-mono text-sm font-bold tabular-nums">
            {formatComOffset(agora, serverTzOffsetMinutes)}
          </div>
          <div className="border-t pt-1 space-y-0.5 text-muted-foreground">
            <div className="flex justify-between gap-3">
              <span>Prazo OUCAB:</span>
              <span className={inscricoesAbertas ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
                {inscricoesAbertas ? "aberto" : "encerrado"}
              </span>
            </div>
            <div className="font-mono text-[10px]">
              {formatComOffset(prazo, serverTzOffsetMinutes)}
            </div>
            <div className="flex justify-between gap-3 pt-0.5">
              <span>Prazo AIUSCE:</span>
              <span className={aiusceAberta ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
                {aiusceAberta ? "aberto" : "encerrado"}
              </span>
            </div>
            <div className="font-mono text-[10px]">
              {formatComOffset(prazoAiusce, serverTzOffsetMinutes)}
            </div>
            {(inicioAiuvlCand || prazoAiuvlCand) && (
              <>
                <div className="flex justify-between gap-3 pt-0.5">
                  <span>AIU-VL Candidatos:</span>
                  <span className={aiuvlCandAberta ? "text-green-600 font-medium" : agora < (inicioAiuvlCand ?? prazoAiuvlCand!) ? "text-yellow-500 font-medium" : "text-red-500 font-medium"}>
                    {aiuvlCandAberta ? "aberto" : agora < (inicioAiuvlCand ?? prazoAiuvlCand!) ? "em breve" : "encerrado"}
                  </span>
                </div>
                {inicioAiuvlCand && (
                  <div className="font-mono text-[10px]">
                    início: {formatComOffset(inicioAiuvlCand, serverTzOffsetMinutes)}
                  </div>
                )}
                {prazoAiuvlCand && (
                  <div className="font-mono text-[10px]">
                    fim: {formatComOffset(prazoAiuvlCand, serverTzOffsetMinutes)}
                  </div>
                )}
              </>
            )}
            {(inicioAiuvlEleit || prazoAiuvlEleit) && (
              <>
                <div className="flex justify-between gap-3 pt-0.5">
                  <span>AIU-VL Eleitores:</span>
                  <span className={aiuvlEleitAberta ? "text-green-600 font-medium" : agora < (inicioAiuvlEleit ?? prazoAiuvlEleit!) ? "text-yellow-500 font-medium" : "text-red-500 font-medium"}>
                    {aiuvlEleitAberta ? "aberto" : agora < (inicioAiuvlEleit ?? prazoAiuvlEleit!) ? "em breve" : "encerrado"}
                  </span>
                </div>
                {inicioAiuvlEleit && (
                  <div className="font-mono text-[10px]">
                    início: {formatComOffset(inicioAiuvlEleit, serverTzOffsetMinutes)}
                  </div>
                )}
                {prazoAiuvlEleit && (
                  <div className="font-mono text-[10px]">
                    fim: {formatComOffset(prazoAiuvlEleit, serverTzOffsetMinutes)}
                  </div>
                )}
              </>
            )}
            {(inicioAiuacpCand || prazoAiuacpCand) && (
              <>
                <div className="flex justify-between gap-3 pt-0.5">
                  <span>AIU-ACP Candidatos:</span>
                  <span className={aiuacpCandAberta ? "text-green-600 font-medium" : agora < (inicioAiuacpCand ?? prazoAiuacpCand!) ? "text-yellow-500 font-medium" : "text-red-500 font-medium"}>
                    {aiuacpCandAberta ? "aberto" : agora < (inicioAiuacpCand ?? prazoAiuacpCand!) ? "em breve" : "encerrado"}
                  </span>
                </div>
                {inicioAiuacpCand && (
                  <div className="font-mono text-[10px]">
                    início: {formatComOffset(inicioAiuacpCand, serverTzOffsetMinutes)}
                  </div>
                )}
                {prazoAiuacpCand && (
                  <div className="font-mono text-[10px]">
                    fim: {formatComOffset(prazoAiuacpCand, serverTzOffsetMinutes)}
                  </div>
                )}
              </>
            )}
            {(inicioAiuacpEleit || prazoAiuacpEleit) && (
              <>
                <div className="flex justify-between gap-3 pt-0.5">
                  <span>AIU-ACP Eleitores:</span>
                  <span className={aiuacpEleitAberta ? "text-green-600 font-medium" : agora < (inicioAiuacpEleit ?? prazoAiuacpEleit!) ? "text-yellow-500 font-medium" : "text-red-500 font-medium"}>
                    {aiuacpEleitAberta ? "aberto" : agora < (inicioAiuacpEleit ?? prazoAiuacpEleit!) ? "em breve" : "encerrado"}
                  </span>
                </div>
                {inicioAiuacpEleit && (
                  <div className="font-mono text-[10px]">
                    início: {formatComOffset(inicioAiuacpEleit, serverTzOffsetMinutes)}
                  </div>
                )}
                {prazoAiuacpEleit && (
                  <div className="font-mono text-[10px]">
                    fim: {formatComOffset(prazoAiuacpEleit, serverTzOffsetMinutes)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
