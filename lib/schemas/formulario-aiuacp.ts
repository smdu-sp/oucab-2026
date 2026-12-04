import { z } from "zod";

function validarCNPJ(cnpj: string): boolean {
  cnpj = cnpj.replace(/[^\d]/g, "");
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const calc = (str: string, len: number) => {
    let sum = 0, pos = len - 7;
    for (let i = len; i >= 1; i--) {
      sum += parseInt(str.charAt(len - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(cnpj, 12) === parseInt(cnpj[12]) && calc(cnpj, 13) === parseInt(cnpj[13]);
}

function validarCPF(cpf: string): boolean {
  cpf = cpf.replace(/[^\d]/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += parseInt(cpf[i]) * (10 - i);
  let r = 11 - (soma % 11);
  if (r >= 10) r = 0;
  if (r !== parseInt(cpf[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += parseInt(cpf[i]) * (11 - i);
  r = 11 - (soma % 11);
  if (r >= 10) r = 0;
  return r === parseInt(cpf[10]);
}

function validarData(data: string): boolean {
  const [dia, mes, ano] = data.split("/").map(Number);
  if (!dia || !mes || !ano) return false;
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

/** Anos completos entre `inicio` e hoje (negativo se `inicio` for futuro). */
export function anosCompletosDesde(inicio: Date, hoje: Date = new Date()): number {
  let anos = hoje.getFullYear() - inicio.getFullYear();
  if (
    hoje.getMonth() < inicio.getMonth() ||
    (hoje.getMonth() === inicio.getMonth() && hoje.getDate() < inicio.getDate())
  ) anos--;
  return anos;
}

function parseDataBR(data: string): Date {
  const [dia, mes, ano] = data.split("/").map(Number);
  return new Date(ano, mes - 1, dia);
}

// Edital 001/2026/SPURBANISMO/AIU-ACP
// Art. 2º §2º, I: candidatos (titular/suplente) devem "ser maior de 18 (dezoito) anos" — na data da inscrição.
export const IDADE_MINIMA_CANDIDATO = 18;
// Art. 4º §1º, IV e VI-c / Art. 8º §1º, IV e VI-c: entidade com "data de abertura de, no mínimo,
// 02 (dois) anos antes da publicação deste edital" (DOC 27/11/2026) → aberta até 27/11/2024.
export const ANOS_MINIMOS_ATUACAO = 2;
export const DATA_PUBLICACAO_EDITAL_AIUACP = new Date(2026, 10, 27);

// Limites (min/max) dos campos de data — o calendário do navegador já bloqueia fora da faixa;
// o schema abaixo continua validando (digitação manual e servidor).
export const DATA_MAX_ABERTURA = new Date(
  DATA_PUBLICACAO_EDITAL_AIUACP.getFullYear() - ANOS_MINIMOS_ATUACAO,
  DATA_PUBLICACAO_EDITAL_AIUACP.getMonth(),
  DATA_PUBLICACAO_EDITAL_AIUACP.getDate(),
);
export const DATA_MIN_ABERTURA = new Date(1850, 0, 1);
export function dataMaxNascimento(): Date {
  const h = new Date();
  return new Date(h.getFullYear() - IDADE_MINIMA_CANDIDATO, h.getMonth(), h.getDate());
}
export function dataMinNascimento(): Date {
  const h = new Date();
  return new Date(h.getFullYear() - 110, h.getMonth(), h.getDate());
}

const cpfSchema = z
  .string()
  .min(1, "CPF é obrigatório")
  .refine((v) => validarCPF(v), "CPF inválido");

const cnpjSchema = z
  .string()
  .min(1, "CNPJ é obrigatório")
  .refine((v) => validarCNPJ(v), "CNPJ inválido");

const dataSchema = z
  .string()
  .min(1, "Data é obrigatória")
  .regex(/^\d{2}\/\d{2}\/\d{4}$/, "Data deve estar no formato DD/MM/AAAA")
  .refine(validarData, "Data inválida");

const dataNascimentoSchema = dataSchema
  .refine((v) => parseDataBR(v) <= new Date(), "Data de nascimento não pode ser futura")
  .refine(
    (v) => anosCompletosDesde(parseDataBR(v)) >= IDADE_MINIMA_CANDIDATO,
    `Candidatos devem ter pelo menos ${IDADE_MINIMA_CANDIDATO} anos`,
  );

/** Verdadeiro se a entidade foi aberta há pelo menos 2 anos da publicação do edital. */
export function aberturaAtendeEdital(abertura: Date): boolean {
  return anosCompletosDesde(abertura, DATA_PUBLICACAO_EDITAL_AIUACP) >= ANOS_MINIMOS_ATUACAO;
}

const dataAberturaSchema = dataSchema
  .refine((v) => parseDataBR(v) <= new Date(), "Data de abertura não pode ser futura")
  .refine(
    (v) => aberturaAtendeEdital(parseDataBR(v)),
    `A entidade deve ter data de abertura até 27/11/2024 (mínimo de ${ANOS_MINIMOS_ATUACAO} anos antes da publicação do edital, em 27/11/2026)`,
  );

const arquivoOpcional = z.instanceof(File).nullable().optional();

const segmentoAiuacp = z.enum(
  ["ENTIDADE_ACADEMICA", "REP_EMPRESARIAL", "MOVIMENTO_MORADIA", "ASSOCIACAO_BAIRRO"],
  { required_error: "Selecione o segmento" },
);

const SEGMENTOS_COM_ENDERECO_OBRIGATORIO = ["MOVIMENTO_MORADIA", "ASSOCIACAO_BAIRRO"];

export const TIPOS_COMPROVACAO_ATUACAO = [
  "COMPROVANTE_ENDERECO",
  "ATAS_REUNIOES",
  "RELATORIOS_EXECUCAO",
  "REGISTROS_FOTOGRAFICOS",
  "OUTROS",
] as const;

const comprovacaoAtuacaoSchema = z.enum(TIPOS_COMPROVACAO_ATUACAO);

// ---------------------------------------------------------------------------
// Sub-schemas
// ---------------------------------------------------------------------------

export const entidadeCandidataAiuacpSchema = z.object({
  razaoSocial:         z.string().min(3, "Razão social deve ter pelo menos 3 caracteres").max(200),
  cnpj:                cnpjSchema,
  segmento:            segmentoAiuacp,
  dataAbertura:        dataAberturaSchema,
  cep:                 z.string().regex(/^\d{5}-\d{3}$/, "CEP inválido. Formato: 00000-000"),
  logradouro:          z.string().min(2, "Logradouro é obrigatório").max(200),
  numero:              z.string().min(1, "Número é obrigatório").max(20),
  complemento:         z.string().max(100).optional().or(z.literal("")),
  bairro:              z.string().min(2, "Bairro é obrigatório").max(100),
  cidade:              z.string().min(2, "Cidade é obrigatória").max(100),
  uf:                  z.string().length(2, "UF inválida"),
  repNome:             z.string().min(3, "Nome do representante deve ter pelo menos 3 caracteres").max(100),
  repCpf:              cpfSchema,
  repTituloEleitor:    z.string().max(20).optional().or(z.literal("")),
  repDomicilio:        z.string().max(200).optional().or(z.literal("")),
  emailEntidade:       z.string().email("E-mail inválido").max(100),
  confirmEmailEntidade:z.string().min(1, "Confirmação de e-mail é obrigatória"),
  telefone:            z.string().regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/, "Formato: (00) 00000-0000").optional().or(z.literal("")),
  // Comprovação de atuação no perímetro há no mínimo 2 anos (Anexo II)
  comprovacaoAtuacao:        z.array(comprovacaoAtuacaoSchema).min(1, "Selecione ao menos um tipo de documentação apresentada"),
  comprovacaoAtuacaoOutros:  z.string().max(300).optional().or(z.literal("")),
  comprovacaoAtuacaoProjetos:z.string().min(10, "Descreva ao menos um projeto/atuação, com nome e data de realização").max(2000),
});

export const entidadeEleitoraAiuacpSchema = z.object({
  razaoSocial:         z.string().min(3, "Razão social deve ter pelo menos 3 caracteres").max(200),
  cnpj:                cnpjSchema,
  // O segmento de votação é sempre o mesmo da entidade (Art. 15 §3º do Edital: "cada entidade
  // eleitora terá direito a um único voto, necessariamente em entidade de sua categoria").
  segmento:            segmentoAiuacp,
  dataAbertura:        dataAberturaSchema,
  cep:                 z.string().regex(/^\d{5}-\d{3}$/, "CEP inválido. Formato: 00000-000"),
  logradouro:          z.string().min(2, "Logradouro é obrigatório").max(200),
  numero:              z.string().min(1, "Número é obrigatório").max(20),
  complemento:         z.string().max(100).optional().or(z.literal("")),
  bairro:              z.string().min(2, "Bairro é obrigatório").max(100),
  cidade:              z.string().min(2, "Cidade é obrigatória").max(100),
  uf:                  z.string().length(2, "UF inválida"),
  repNome:             z.string().min(3, "Nome do representante deve ter pelo menos 3 caracteres").max(100),
  repCpf:              cpfSchema,
  repTituloEleitor:    z.string().max(20).optional().or(z.literal("")),
  repDomicilio:        z.string().max(200).optional().or(z.literal("")),
  emailEntidade:       z.string().email("E-mail inválido").max(100),
  confirmEmailEntidade:z.string().min(1, "Confirmação de e-mail é obrigatória"),
  telefone:            z.string().regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/, "Formato: (00) 00000-0000").optional().or(z.literal("")),
  // Comprovação de atuação no perímetro há no mínimo 2 anos (Anexo II)
  comprovacaoAtuacao:        z.array(comprovacaoAtuacaoSchema).min(1, "Selecione ao menos um tipo de documentação apresentada"),
  comprovacaoAtuacaoOutros:  z.string().max(300).optional().or(z.literal("")),
  comprovacaoAtuacaoProjetos:z.string().min(10, "Descreva ao menos um projeto/atuação, com nome e data de realização").max(2000),
});

export const entidadeParceiraChapaAiuacpSchema = z.object({
  razaoSocial:   z.string().min(3, "Razão social deve ter pelo menos 3 caracteres").max(200),
  cnpj:          cnpjSchema,
  sede:          z.string().min(5, "Informe o endereço da sede").max(300),
  dataAbertura:  dataAberturaSchema,
  emailEntidade: z.string().email("E-mail inválido").max(100),
  telefone:      z.string().regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/, "Formato: (00) 00000-0000").optional().or(z.literal("")),
  repNome:          z.string().min(3, "Nome do representante deve ter pelo menos 3 caracteres").max(100),
  repCpf:           cpfSchema,
  repTituloEleitor: z.string().max(20).optional().or(z.literal("")),
  repDomicilio:     z.string().max(200).optional().or(z.literal("")),
});

export const candidatoAiuacpSchema = z.object({
  nome:              z.string().min(2, "Nome deve ter pelo menos 2 caracteres").max(100),
  nomeSocial:        z.string().max(100).optional().or(z.literal("")),
  genero:            z.enum(["MASCULINO", "FEMININO"], { required_error: "Selecione o gênero" }),
  dataNascimento:    dataNascimentoSchema,
  cpf:               cpfSchema,
  tituloEleitor:     z.string().max(20).optional().or(z.literal("")),
  domicilioEleitoral:z.string().max(200).optional().or(z.literal("")),
  email:             z.string().email("E-mail inválido").max(100),
  telefone:          z.string().regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/, "Formato: (00) 00000-0000").optional().or(z.literal("")),
});

// ---------------------------------------------------------------------------
// Schema principal
// ---------------------------------------------------------------------------

export const formularioAiuacpSchema = z.object({
  tipoInscricao: z.enum(["CANDIDATO", "ELEITOR"], { required_error: "Selecione o tipo de inscrição" }),

  entidadeCandidata: entidadeCandidataAiuacpSchema.partial().optional(),
  titular:           candidatoAiuacpSchema.partial().optional(),
  suplente:          candidatoAiuacpSchema.partial().optional(),

  entidadeEleitora:  entidadeEleitoraAiuacpSchema.partial().optional(),

  // Chapa (Art. 3º do Edital) — candidatura única reunindo titular de uma
  // entidade e suplente de outra. Só para CANDIDATO.
  fazParteChapa:     z.boolean().optional(),
  nomeChapa:         z.string().max(100).optional().or(z.literal("")),
  chapaPapel:        z.enum(["TITULAR", "SUPLENTE"]).optional(),
  entidadeParceira:  entidadeParceiraChapaAiuacpSchema.partial().optional(),
  parceiraCandidato: candidatoAiuacpSchema.partial().optional(),
  chapaAnexoIV:                   arquivoOpcional,
  chapaParceiraEstatuto:          arquivoOpcional,
  chapaParceiraAtaEleicao:        arquivoOpcional,
  chapaParceiraCnpjDoc:           arquivoOpcional,
  chapaParceiraDeclaracaoAtuacao: arquivoOpcional,
  chapaParceiraComprovanteEndereco: arquivoOpcional,
  parceiraCandIdentidade:    arquivoOpcional,
  parceiraCandCpfDoc:        arquivoOpcional,
  parceiraCandFoto:          arquivoOpcional,
  parceiraCandTituloEleitor: arquivoOpcional,

  // Procurador para a Assembleia (Art. 3º §3º do Edital) — pode já ser declarado no
  // cadastro da candidatura, para o caso de a candidatura ser homologada. Só para CANDIDATO.
  usaProcurador:           z.boolean().optional(),
  procuradorNome:          z.string().max(100).optional().or(z.literal("")),
  procuradorCpf:           z.string().optional().or(z.literal("")),
  procuradorTituloEleitor: z.string().max(20).optional().or(z.literal("")),
  procuradorGenero:        z.enum(["MASCULINO", "FEMININO"]).optional(),
  procuracaoAnexoIII:      arquivoOpcional,

  // Documentos — candidata (entidade)
  candEntRequerimento:         arquivoOpcional,
  candEntDeclaracaoAtuacao:    arquivoOpcional,
  candEntComprovanteEndereco:  arquivoOpcional,
  candEntEstatuto:             arquivoOpcional,
  candEntAtaEleicao:           arquivoOpcional,
  candEntCnpj:                 arquivoOpcional,
  // Documentos — titular
  titularIdentidade:           arquivoOpcional,
  titularCpfDoc:               arquivoOpcional,
  titularFoto:                 arquivoOpcional,
  titularTituloEleitor:        arquivoOpcional,
  // Documentos — suplente
  suplenteIdentidade:          arquivoOpcional,
  suplenteCpfDoc:              arquivoOpcional,
  suplenteFoto:                arquivoOpcional,
  suplenteTituloEleitor:       arquivoOpcional,
  // Documentos — eleitora (entidade)
  eleitEntRequerimento:         arquivoOpcional,
  eleitEntDeclaracaoAtuacao:    arquivoOpcional,
  eleitEntComprovanteEndereco:  arquivoOpcional,
  eleitEntEstatuto:             arquivoOpcional,
  eleitEntAtaEleicao:           arquivoOpcional,
  eleitEntCnpj:                 arquivoOpcional,
  // Documentos — representante eleitora
  eleitRepIdentidade:           arquivoOpcional,
  eleitRepCpfDoc:               arquivoOpcional,
  eleitRepTituloEleitor:        arquivoOpcional,
}).superRefine((data, ctx) => {
  if (data.tipoInscricao === "CANDIDATO") {
    const ec = entidadeCandidataAiuacpSchema.safeParse(data.entidadeCandidata);
    if (!ec.success) {
      for (const issue of ec.error.issues) {
        ctx.addIssue({ ...issue, path: ["entidadeCandidata", ...issue.path] });
      }
    }
    // Email confirmation check
    if (
      data.entidadeCandidata?.emailEntidade &&
      data.entidadeCandidata?.confirmEmailEntidade &&
      data.entidadeCandidata.emailEntidade !== data.entidadeCandidata.confirmEmailEntidade
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Os e-mails não coincidem",
        path: ["entidadeCandidata", "confirmEmailEntidade"],
      });
    }
    const souTitular = !data.fazParteChapa || data.chapaPapel === "TITULAR";
    const souSuplente = !data.fazParteChapa || data.chapaPapel === "SUPLENTE";

    if (souTitular) {
      const tit = candidatoAiuacpSchema.safeParse(data.titular);
      if (!tit.success) {
        for (const issue of tit.error.issues) {
          ctx.addIssue({ ...issue, path: ["titular", ...issue.path] });
        }
      }
    }
    if (souSuplente) {
      const sup = candidatoAiuacpSchema.safeParse(data.suplente);
      if (!sup.success) {
        for (const issue of sup.error.issues) {
          ctx.addIssue({ ...issue, path: ["suplente", ...issue.path] });
        }
      }
    }

    // Mínimo 01 (um) do gênero feminino ou que se autodeclare como tal (Art. 2º §2º do Edital):
    // considera o candidato próprio (titular OU suplente, conforme o papel na chapa) e,
    // se houver chapa, o(a) candidato(a) da parceira.
    const meuGenero = data.chapaPapel === "SUPLENTE" ? data.suplente?.genero : data.titular?.genero;
    const outroGenero = data.fazParteChapa ? data.parceiraCandidato?.genero : (data.chapaPapel === "SUPLENTE" ? data.titular?.genero : data.suplente?.genero);
    if (meuGenero && outroGenero && meuGenero !== "FEMININO" && outroGenero !== "FEMININO") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Deve haver no mínimo 01 (um) do gênero feminino ou que se autodeclare como tal entre os dois candidatos (titular ou suplente)",
        path: data.fazParteChapa ? ["parceiraCandidato", "genero"] : ["suplente", "genero"],
      });
    }

    if (
      data.entidadeCandidata?.segmento &&
      SEGMENTOS_COM_ENDERECO_OBRIGATORIO.includes(data.entidadeCandidata.segmento) &&
      !data.candEntComprovanteEndereco
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Comprovante de endereço da sede é obrigatório para este segmento",
        path: ["candEntComprovanteEndereco"],
      });
    }

    if (
      data.entidadeCandidata?.comprovacaoAtuacao?.includes("OUTROS") &&
      !data.entidadeCandidata?.comprovacaoAtuacaoOutros
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Descreva os outros documentos apresentados",
        path: ["entidadeCandidata", "comprovacaoAtuacaoOutros"],
      });
    }

    if (data.usaProcurador) {
      if (!data.procuradorNome) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Informe o nome do(a) procurador(a)", path: ["procuradorNome"] });
      }
      if (!data.procuradorCpf || !validarCPF(data.procuradorCpf)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Informe um CPF válido do(a) procurador(a)", path: ["procuradorCpf"] });
      }
      if (!data.procuracaoAnexoIII) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Anexe o Anexo III assinado com a procuração outorgada", path: ["procuracaoAnexoIII"] });
      }
    }

    if (data.fazParteChapa) {
      if (!data.nomeChapa) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Informe o nome da chapa", path: ["nomeChapa"] });
      }
      if (!data.chapaPapel) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Selecione qual candidato(a) desta entidade compõe a chapa", path: ["chapaPapel"] });
      }

      const ep = entidadeParceiraChapaAiuacpSchema.safeParse(data.entidadeParceira);
      if (!ep.success) {
        for (const issue of ep.error.issues) {
          ctx.addIssue({ ...issue, path: ["entidadeParceira", ...issue.path] });
        }
      } else if (data.entidadeCandidata?.cnpj && ep.data.cnpj.replace(/\D/g, "") === data.entidadeCandidata.cnpj.replace(/\D/g, "")) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "A entidade parceira deve ser distinta da sua própria", path: ["entidadeParceira", "cnpj"] });
      }

      const pc = candidatoAiuacpSchema.safeParse(data.parceiraCandidato);
      if (!pc.success) {
        for (const issue of pc.error.issues) {
          ctx.addIssue({ ...issue, path: ["parceiraCandidato", ...issue.path] });
        }
      }

      if (!data.chapaAnexoIV) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Anexe o Anexo IV assinado por ambas as entidades e candidatos", path: ["chapaAnexoIV"] });
      }
      if (!data.chapaParceiraEstatuto) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Anexe o Estatuto Social da entidade parceira", path: ["chapaParceiraEstatuto"] });
      }
      if (!data.chapaParceiraAtaEleicao) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Anexe a Ata de Eleição da entidade parceira", path: ["chapaParceiraAtaEleicao"] });
      }
      if (!data.chapaParceiraCnpjDoc) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Anexe o comprovante de CNPJ da entidade parceira", path: ["chapaParceiraCnpjDoc"] });
      }
      if (!data.chapaParceiraDeclaracaoAtuacao) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Anexe a comprovação de atuação da entidade parceira", path: ["chapaParceiraDeclaracaoAtuacao"] });
      }
      if (
        data.entidadeCandidata?.segmento &&
        SEGMENTOS_COM_ENDERECO_OBRIGATORIO.includes(data.entidadeCandidata.segmento) &&
        !data.chapaParceiraComprovanteEndereco
      ) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Anexe o comprovante de endereço da sede da entidade parceira", path: ["chapaParceiraComprovanteEndereco"] });
      }
    }
  }
  if (data.tipoInscricao === "ELEITOR") {
    const ee = entidadeEleitoraAiuacpSchema.safeParse(data.entidadeEleitora);
    if (!ee.success) {
      for (const issue of ee.error.issues) {
        ctx.addIssue({ ...issue, path: ["entidadeEleitora", ...issue.path] });
      }
    }
    if (
      data.entidadeEleitora?.emailEntidade &&
      data.entidadeEleitora?.confirmEmailEntidade &&
      data.entidadeEleitora.emailEntidade !== data.entidadeEleitora.confirmEmailEntidade
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Os e-mails não coincidem",
        path: ["entidadeEleitora", "confirmEmailEntidade"],
      });
    }
    if (
      data.entidadeEleitora?.segmento &&
      SEGMENTOS_COM_ENDERECO_OBRIGATORIO.includes(data.entidadeEleitora.segmento) &&
      !data.eleitEntComprovanteEndereco
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Comprovante de endereço da sede é obrigatório para este segmento",
        path: ["eleitEntComprovanteEndereco"],
      });
    }
    if (
      data.entidadeEleitora?.comprovacaoAtuacao?.includes("OUTROS") &&
      !data.entidadeEleitora?.comprovacaoAtuacaoOutros
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Descreva os outros documentos apresentados",
        path: ["entidadeEleitora", "comprovacaoAtuacaoOutros"],
      });
    }
  }
});

export type EntidadeCandidataAiuacpData = z.infer<typeof entidadeCandidataAiuacpSchema>;
export type EntidadeEleitoraAiuacpData = z.infer<typeof entidadeEleitoraAiuacpSchema>;
export type EntidadeParceiraChapaAiuacpData = z.infer<typeof entidadeParceiraChapaAiuacpSchema>;
export type CandidatoAiuacpData = z.infer<typeof candidatoAiuacpSchema>;
export type FormularioAiuacpData = z.infer<typeof formularioAiuacpSchema>;
