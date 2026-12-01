// Sem dependências de servidor/banco — pode ser importado por componentes client.
export function pareceProtocoloAiuacp(valor: string): boolean {
  return /^AIUACP-\d{4}-\d{9}$/i.test(valor.trim());
}
