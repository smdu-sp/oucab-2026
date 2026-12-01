import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import { readFile } from "fs/promises";
import { join } from "path";
import type { Genero, Segmento } from "@/lib/generated/aiuacp";

export const ORDEM_COMPROVACAO_ATUACAO = [
  "COMPROVANTE_ENDERECO",
  "ATAS_REUNIOES",
  "RELATORIOS_EXECUCAO",
  "REGISTROS_FOTOGRAFICOS",
  "OUTROS",
] as const;
export type TipoComprovacaoAtuacao = (typeof ORDEM_COMPROVACAO_ATUACAO)[number];

const ANEXOS_DIR = join(process.cwd(), "public", "aiuacp", "editais", "anexos");

const ARQUIVOS = {
  I: "Anexo I - Requerimento de Inscrição.pdf",
  II: "Anexo II - Comprovação de Atuação.pdf",
  III: "Anexo III - Requerimento de Inscrição Entidade Eleitora.pdf",
  IV: "Anexo IV - Requerimento de Inscrição de Chapa.pdf",
} as const;

// Ordem das 4 alternativas de segmento, igual em todos os anexos (Art. 2º do edital)
const ORDEM_SEGMENTO: Segmento[] = ["ENTIDADE_ACADEMICA", "REP_EMPRESARIAL", "MOVIMENTO_MORADIA", "ASSOCIACAO_BAIRRO"];

function formatarData(data: Date | string | null | undefined): string {
  if (!data) return "";
  const d = typeof data === "string" ? new Date(data) : data;
  if (Number.isNaN(d.getTime())) return "";
  const dia = String(d.getUTCDate()).padStart(2, "0");
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const ano = d.getUTCFullYear();
  return `${dia}/${mes}/${ano}`;
}

function formatarCpf(cpf: string | null | undefined): string {
  const n = (cpf ?? "").replace(/\D/g, "");
  if (n.length !== 11) return cpf ?? "";
  return `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`;
}

function formatarCnpj(cnpj: string | null | undefined): string {
  const n = (cnpj ?? "").replace(/\D/g, "");
  if (n.length !== 14) return cnpj ?? "";
  return `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8, 12)}-${n.slice(12)}`;
}

/** Estima a posição x logo após `marker` dentro de `fullStr`, assumindo largura de caractere uniforme dentro do item extraído. */
function apos(x: number, width: number, fullStr: string, marker: string, extra = 2): number {
  const idx = fullStr.indexOf(marker);
  const charW = width / fullStr.length;
  const base = idx === -1 ? 0 : (idx + marker.length) * charW;
  return x + base + extra;
}

class Preenchedor {
  constructor(private page: PDFPage, private font: PDFFont) {}

  texto(valor: string | null | undefined, x: number, y: number, size = 9) {
    const v = (valor ?? "").trim();
    if (!v) return;
    this.page.drawText(v, { x, y: y + 1.5, size, font: this.font, color: rgb(0.1, 0.1, 0.5) });
  }

  marca(x: number, y: number) {
    this.page.drawText("X", { x, y: y + 1, size: 9, font: this.font, color: rgb(0.1, 0.1, 0.5) });
  }

  /** Quebra `texto` em múltiplas linhas, uma por posição y em `linhasY` (ordem decrescente de y).
   *  A primeira linha começa em `xPrimeira` (após o rótulo impresso); as demais, em `xDemais` (início da margem). */
  textoMultilinha(valor: string | null | undefined, xPrimeira: number, xDemais: number, linhasY: readonly number[], larguraMax: number, size = 9) {
    const v = (valor ?? "").trim();
    if (!v) return;
    const palavras = v.split(/\s+/);
    const linhas: string[] = [];
    let linhaAtual = "";
    for (const palavra of palavras) {
      const tentativa = linhaAtual ? `${linhaAtual} ${palavra}` : palavra;
      const largura = this.font.widthOfTextAtSize(tentativa, size);
      const limite = linhas.length === 0 ? larguraMax - (xPrimeira - xDemais) : larguraMax;
      if (largura > limite && linhaAtual) {
        linhas.push(linhaAtual);
        linhaAtual = palavra;
      } else {
        linhaAtual = tentativa;
      }
    }
    if (linhaAtual) linhas.push(linhaAtual);

    linhas.slice(0, linhasY.length).forEach((linha, i) => this.texto(linha, i === 0 ? xPrimeira : xDemais, linhasY[i], size));
  }
}

async function carregarDocumento(arquivo: string): Promise<PDFDocument> {
  const bytes = await readFile(join(ANEXOS_DIR, arquivo));
  return PDFDocument.load(bytes);
}

async function finalizar(doc: PDFDocument): Promise<Buffer> {
  return Buffer.from(await doc.save());
}

// y-base das 4 alternativas de segmento, por documento (Art. 2º — mesmo texto/ordem em todos)
const Y_SEGMENTO = {
  I: [243.7, 177.4, 151.2, 125.0],
  II: [676.3, 610.0, 583.8, 557.6],
  III: [478.9, 426.6, 405.1, 383.8],
  IV: [636.8, 584.4, 563.0, 541.6],
} as const;

function marcarSegmento(p: Preenchedor, segmento: Segmento, tabela: readonly number[]) {
  const idx = ORDEM_SEGMENTO.indexOf(segmento);
  if (idx === -1) return;
  p.marca(70, tabela[idx]);
}

// y-base das 5 opções de documentação apresentada (Anexo II)
const Y_COMPROVACAO_ATUACAO = [447.6, 417.5, 391.3, 365.2, 339.1] as const;
// linhas disponíveis para o texto livre de "citar nome do projeto e data de realização" (Anexo II, página 1)
const Y_PROJETOS = [268.7, 248.5, 228.4, 208.2, 188.0, 167.9, 147.8, 127.7, 107.5, 87.4] as const;

function marcarComprovacaoAtuacao(p: Preenchedor, selecionados: readonly TipoComprovacaoAtuacao[]) {
  for (const tipo of selecionados) {
    const idx = ORDEM_COMPROVACAO_ATUACAO.indexOf(tipo);
    if (idx !== -1) p.marca(70, Y_COMPROVACAO_ATUACAO[idx]);
  }
}

function marcarGenero(p: Preenchedor, genero: Genero, y: number) {
  if (genero === "FEMININO") p.marca(103, y);
  else if (genero === "MASCULINO") p.marca(185, y);
}

export interface DadosEntidadeAnexo {
  razaoSocial: string;
  cnpj: string;
  segmento: Segmento;
  sede: string;
  emailEntidade: string;
  telefone?: string | null;
}

export interface DadosPessoaAnexo {
  nome: string;
  nomeSocial?: string | null;
  genero: Genero;
  email: string;
  telefone?: string | null;
  cpf: string;
  tituloEleitor?: string | null;
}

export interface DadosAnexoI {
  entidade: DadosEntidadeAnexo;
  titular: DadosPessoaAnexo;
  suplente: DadosPessoaAnexo;
}

export async function preencherAnexoI(dados: DadosAnexoI): Promise<Buffer> {
  const doc = await carregarDocumento(ARQUIVOS.I);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const [pagina1, pagina2] = doc.getPages();
  const p1 = new Preenchedor(pagina1, font);
  const p2 = new Preenchedor(pagina2, font);

  const { entidade, titular, suplente } = dados;

  p1.texto(entidade.razaoSocial, 108, 714.7);
  p1.texto(entidade.sede, apos(54, 362.3, "etc)_______________________________________________________________", "etc)"), 694.6);
  const linhaCnpj = "n°______________________, e-mail_______________________________, telefone____________________";
  p1.texto(formatarCnpj(entidade.cnpj), apos(54, 487.4, linhaCnpj, "n°"), 674.4);
  p1.texto(entidade.emailEntidade, apos(54, 487.4, linhaCnpj, "e-mail"), 674.4);
  p1.texto(entidade.telefone, apos(54, 487.4, linhaCnpj, "telefone"), 674.4);

  const preencherPessoa = (p: Preenchedor, pessoa: DadosPessoaAnexo, yNomeCivil: number, yNomeSocial: number, yGenero: number, yContato: number, yDocs: number) => {
    p.texto(pessoa.nome, apos(54, 486.3, "Nome Civil: _______________________________________________________________________________", "Nome Civil:"), yNomeCivil);
    p.texto(pessoa.nomeSocial, apos(54, 485.2, "Nome Social: _____________________________________________________________________________", "Nome Social:"), yNomeSocial);
    marcarGenero(p, pessoa.genero, yGenero);
    const linhaContato = "E-mail: _________________________________________________ Telefone: _________________________";
    p.texto(pessoa.email, apos(54, 485.9, linhaContato, "E-mail:"), yContato);
    p.texto(pessoa.telefone, apos(54, 485.9, linhaContato, "Telefone:"), yContato);
    const linhaDocs = "CPF ______________________________________ Título de eleitor nº _______________________________";
    p.texto(formatarCpf(pessoa.cpf), apos(54, 486.2, linhaDocs, "CPF"), yDocs);
    p.texto(pessoa.tituloEleitor, apos(54, 486.2, linhaDocs, "Título de eleitor nº"), yDocs);
  };

  preencherPessoa(p1, titular, 600.6, 573.7, 546.8, 520.0, 493.1);
  preencherPessoa(p1, suplente, 432.1, 405.2, 378.5, 351.6, 324.7);

  marcarSegmento(p1, entidade.segmento, Y_SEGMENTO.I);

  p2.texto(formatarData(new Date()), apos(54, 150.7, "São Paulo, _____/_____/_______", "São Paulo,"), 459.6);

  return finalizar(doc);
}

export interface DadosAnexoII {
  entidade: DadosEntidadeAnexo;
  comprovacaoAtuacao?: readonly TipoComprovacaoAtuacao[] | null;
  comprovacaoAtuacaoOutros?: string | null;
  comprovacaoAtuacaoProjetos?: string | null;
}

export async function preencherAnexoII(dados: DadosAnexoII): Promise<Buffer> {
  const doc = await carregarDocumento(ARQUIVOS.II);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const [pagina1, pagina2] = doc.getPages();
  const p1 = new Preenchedor(pagina1, font);
  const p2 = new Preenchedor(pagina2, font);

  const { entidade } = dados;

  p1.texto(entidade.razaoSocial, apos(105.7, 435.5, "_______________________________________________________________________________,", ""), 726.6);
  const linhaCnpj = "portadora do CNPJ n º______________________________________, candidata à vaga de representante de:";
  p1.texto(formatarCnpj(entidade.cnpj), apos(54, 484.2, linhaCnpj, "n º"), 706.4);

  marcarSegmento(p1, entidade.segmento, Y_SEGMENTO.II);

  if (dados.comprovacaoAtuacao?.length) {
    marcarComprovacaoAtuacao(p1, dados.comprovacaoAtuacao);
    if (dados.comprovacaoAtuacao.includes("OUTROS")) {
      const linhaOutros = "abrangido pelo perímetro da AIUACP: __________________________________________________________";
      p1.texto(dados.comprovacaoAtuacaoOutros, apos(54, 487.2, linhaOutros, "AIUACP:"), 319.0);
    }
  }

  p1.textoMultilinha(
    dados.comprovacaoAtuacaoProjetos,
    apos(54, 487.3, "Citar nome do projeto e data de realização:_________________________________________________", "data de realização:"),
    54,
    Y_PROJETOS,
    480,
  );

  p2.texto(formatarData(new Date()), apos(54, 145.2, "São Paulo, _____/_____/______", "São Paulo,"), 655.0);

  return finalizar(doc);
}

export interface DadosAnexoIII {
  entidade: DadosEntidadeAnexo;
  repNome: string;
  repCpf: string;
  repTituloEleitor?: string | null;
  procurador?: {
    nome: string;
    cpf: string;
    tituloEleitor?: string | null;
    genero?: Genero | null;
  } | null;
}

export async function preencherAnexoIII(dados: DadosAnexoIII): Promise<Buffer> {
  const doc = await carregarDocumento(ARQUIVOS.III);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const [pagina1] = doc.getPages();
  const p1 = new Preenchedor(pagina1, font);

  const { entidade } = dados;

  p1.texto(entidade.razaoSocial, apos(54, 487.2, "A entidade___________________________________________________________, situada na (rua/avenida,", "A entidade"), 732.6);
  p1.texto(entidade.sede, apos(54, 362.3, "etc)_______________________________________________________________", "etc)"), 712.4);
  const linhaCnpj = "n°______________________, e-mail_______________________________, telefone____________________";
  p1.texto(formatarCnpj(entidade.cnpj), apos(54, 485.6, linhaCnpj, "n°"), 692.4);
  p1.texto(entidade.emailEntidade, apos(54, 485.6, linhaCnpj, "e-mail"), 692.4);
  p1.texto(entidade.telefone, apos(54, 485.6, linhaCnpj, "telefone"), 692.4);

  p1.texto(dados.repNome, apos(54, 486.3, "Nome Civil: _______________________________________________________________________________", "Nome Civil:"), 652.1);
  const linhaContato = "E-mail: _________________________________________________ Telefone: _________________________";
  p1.texto(entidade.emailEntidade, apos(54, 485.9, linhaContato, "E-mail:"), 591.6);
  p1.texto(entidade.telefone, apos(54, 485.9, linhaContato, "Telefone:"), 591.6);
  const linhaDocs = "CPF ______________________________________ Título de eleitor nº _______________________________";
  p1.texto(formatarCpf(dados.repCpf), apos(54, 486.2, linhaDocs, "CPF"), 571.6);
  p1.texto(dados.repTituloEleitor, apos(54, 486.2, linhaDocs, "Título de eleitor nº"), 571.6);

  marcarSegmento(p1, entidade.segmento, Y_SEGMENTO.III);

  if (dados.procurador) {
    const linhaProcurador = "Em minha ausência, indico como procurador(a) __________________________________________________,";
    p1.texto(dados.procurador.nome, apos(54, 487.3, linhaProcurador, "procurador(a)"), 330.8);
    const linhaDocsProcurador = "portador(a) do CPF nº _________________________, Título de eleitor nº ____________________________";
    p1.texto(formatarCpf(dados.procurador.cpf), apos(54, 487.3, linhaDocsProcurador, "CPF nº"), 310.7);
    p1.texto(dados.procurador.tituloEleitor, apos(54, 487.3, linhaDocsProcurador, "Título de eleitor nº"), 310.7);
    if (dados.procurador.genero === "FEMININO") p1.marca(107, 290.6);
    else if (dados.procurador.genero === "MASCULINO") p1.marca(185, 290.6);
  }

  p1.texto(formatarData(new Date()), apos(54, 150.7, "São Paulo, _____/_____/_______", "São Paulo,"), 102.1);

  return finalizar(doc);
}

export interface DadosAnexoIV {
  nomeChapa: string;
  segmento: Segmento;
  entidadeTitular: DadosEntidadeAnexo;
  entidadeSuplente: DadosEntidadeAnexo;
  titular: DadosPessoaAnexo;
  suplente: DadosPessoaAnexo;
}

export async function preencherAnexoIV(dados: DadosAnexoIV): Promise<Buffer> {
  const doc = await carregarDocumento(ARQUIVOS.IV);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const [pagina1, pagina2] = doc.getPages();
  const p1 = new Preenchedor(pagina1, font);
  const p2 = new Preenchedor(pagina2, font);

  p1.texto(dados.nomeChapa, apos(54, 487.2, "A chapa (nome da chapa) ___________________________________________________________________,", "(nome da chapa)"), 709.2);
  marcarSegmento(p1, dados.segmento, Y_SEGMENTO.IV);

  const preencherEntidade = (p: Preenchedor, entidade: DadosEntidadeAnexo, yNome: number, yEndereco: number, yCnpj: number, yContato: number) => {
    p.texto(entidade.razaoSocial, apos(54, 487.3, "A Entidade _____________________________________________________________________, situado na", "A Entidade"), yNome);
    p.texto(entidade.sede, apos(54, 487.2, "(rua/avenida, etc)__________________________________________________________________________", "etc)"), yEndereco);
    p.texto(formatarCnpj(entidade.cnpj), apos(54, 487.1, "_______________________________________portadora do CNPJ n°_______________________________,", "CNPJ n°"), yCnpj);
    const linhaContato = "e-mail_________________________________________________, telefone __________________________";
    p.texto(entidade.emailEntidade, apos(54, 484.1, linhaContato, "e-mail"), yContato);
    p.texto(entidade.telefone, apos(54, 484.1, linhaContato, "telefone"), yContato);
  };

  preencherEntidade(p1, dados.entidadeTitular, 418.3, 398.2, 378.1, 358.0);
  preencherEntidade(p1, dados.entidadeSuplente, 144.2, 124.1, 103.9, 83.8);

  const preencherPessoa = (p: Preenchedor, pessoa: DadosPessoaAnexo, yNomeCivil: number, yNomeSocial: number, yGenero: number, yContato: number, yDocs: number) => {
    p.texto(pessoa.nome, apos(54, 486.3, "Nome Civil: _______________________________________________________________________________", "Nome Civil:"), yNomeCivil);
    p.texto(pessoa.nomeSocial, apos(54, 485.2, "Nome Social: _____________________________________________________________________________", "Nome Social:"), yNomeSocial);
    marcarGenero(p, pessoa.genero, yGenero);
    const linhaContato = "E-mail: _________________________________________________ Telefone: _________________________";
    p.texto(pessoa.email, apos(54, 485.9, linhaContato, "E-mail:"), yContato);
    p.texto(pessoa.telefone, apos(54, 485.9, linhaContato, "Telefone:"), yContato);
    const linhaDocs = "CPF ______________________________________ Título de eleitor nº _______________________________";
    p.texto(formatarCpf(pessoa.cpf), apos(54, 486.2, linhaDocs, "CPF"), yDocs);
    p.texto(pessoa.tituloEleitor, apos(54, 486.2, linhaDocs, "Título de eleitor nº"), yDocs);
  };

  preencherPessoa(p1, dados.titular, 300.4, 274.9, 249.5, 229.3, 209.2);
  preencherPessoa(p2, dados.suplente, 732.0, 706.6, 681.2, 661.1, 640.9);

  p2.texto(formatarData(new Date()), apos(54, 150.7, "São Paulo, _____/_____/_______", "São Paulo,"), 322.9);

  return finalizar(doc);
}
