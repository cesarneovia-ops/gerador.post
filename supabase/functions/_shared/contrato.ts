// Contrato entre o app e a função gerar-post. TypeScript puro (sem Deno, sem npm),
// importado pelos dois lados e testado com vitest.

export type Rede = 'linkedin' | 'instagram';
export type Formato = 'post' | 'artigo' | 'carrossel';
export type Tamanho = 'curto' | 'longo';
export type Etapa = 'angulos' | 'final';

export const TIPOS_ANGULO = ['Prático/Operacional', 'Contraintuitivo', 'Conexão com Atualidade'] as const;
export type TipoAngulo = (typeof TIPOS_ANGULO)[number];

export interface Angulo {
  tipo: TipoAngulo;
  gancho: string;
  resumo: string;
}

export interface Pedido {
  etapa: Etapa;
  rede: Rede;
  formato: Formato;
  tamanho?: Tamanho;
  tema: string;
  angulo?: Angulo;
}

export interface Especificacao {
  rotulo: string;
  minCaracteres?: number;
  maxCaracteres?: number;
  maxHashtags: number;
}

export const MAX_TEMA = 6000;
export const MIN_TEMA = 20;

// Faixas de regras_consolidadas.md (decididas em 2026-11-30).
export function especificacao(rede: Rede, formato: Formato, tamanho?: Tamanho): Especificacao {
  if (formato === 'artigo') return { rotulo: 'Artigo LinkedIn', minCaracteres: 3000, maxCaracteres: 6000, maxHashtags: 3 };
  if (formato === 'carrossel') {
    return rede === 'linkedin'
      ? { rotulo: 'Carrossel + texto de apoio LinkedIn', minCaracteres: 300, maxCaracteres: 700, maxHashtags: 3 }
      : { rotulo: 'Carrossel + legenda Instagram', minCaracteres: 400, maxCaracteres: 900, maxHashtags: 5 };
  }
  if (tamanho === 'curto') {
    return { rotulo: `Post curto ${rede === 'linkedin' ? 'LinkedIn' : 'Instagram'}`, minCaracteres: 300, maxCaracteres: 700, maxHashtags: rede === 'linkedin' ? 3 : 5 };
  }
  return rede === 'linkedin'
    ? { rotulo: 'Post longo LinkedIn', minCaracteres: 800, maxCaracteres: 1400, maxHashtags: 3 }
    : { rotulo: 'Legenda longa Instagram', minCaracteres: 400, maxCaracteres: 900, maxHashtags: 5 };
}

export function combinacaoValida(rede: Rede, formato: Formato): boolean {
  return !(formato === 'artigo' && rede !== 'linkedin');
}

const REDES: readonly Rede[] = ['linkedin', 'instagram'];
const FORMATOS: readonly Formato[] = ['post', 'artigo', 'carrossel'];
const TAMANHOS: readonly Tamanho[] = ['curto', 'longo'];

export type ResultadoValidacao = { ok: true; pedido: Pedido } | { ok: false; erro: string };

const curto = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

export function validarPedido(bruto: unknown): ResultadoValidacao {
  if (typeof bruto !== 'object' || bruto === null) return { ok: false, erro: 'Corpo inválido.' };
  const b = bruto as Record<string, unknown>;
  if (b.etapa !== 'angulos' && b.etapa !== 'final') return { ok: false, erro: 'Etapa inválida.' };
  if (!REDES.includes(b.rede as Rede)) return { ok: false, erro: 'Rede inválida.' };
  if (!FORMATOS.includes(b.formato as Formato)) return { ok: false, erro: 'Formato inválido.' };
  const rede = b.rede as Rede;
  const formato = b.formato as Formato;
  if (!combinacaoValida(rede, formato)) return { ok: false, erro: 'Artigo existe só no LinkedIn.' };
  let tamanho: Tamanho | undefined;
  if (formato === 'post') {
    if (!TAMANHOS.includes(b.tamanho as Tamanho)) return { ok: false, erro: 'Escolha curto ou longo.' };
    tamanho = b.tamanho as Tamanho;
  }
  if (typeof b.tema !== 'string') return { ok: false, erro: 'Tema obrigatório.' };
  const tema = b.tema.trim();
  if (tema.length < MIN_TEMA) return { ok: false, erro: `Tema muito curto (mín. ${MIN_TEMA} caracteres).` };
  if (tema.length > MAX_TEMA) return { ok: false, erro: `Tema muito longo (máx. ${MAX_TEMA} caracteres).` };

  const pedido: Pedido = { etapa: b.etapa, rede, formato, tamanho, tema };
  if (b.etapa === 'final') {
    const a = b.angulo as Record<string, unknown> | undefined;
    if (!a || !TIPOS_ANGULO.includes(a.tipo as TipoAngulo) || !curto(a.gancho, 400) || !curto(a.resumo, 1200)) {
      return { ok: false, erro: 'Ângulo escolhido inválido.' };
    }
    pedido.angulo = { tipo: a.tipo as TipoAngulo, gancho: a.gancho as string, resumo: a.resumo as string };
  }
  return { ok: true, pedido };
}

// ---------- Esquemas de saída (structured outputs) ----------

const str = { type: 'string' } as const;

export const ESQUEMA_ANGULOS = {
  type: 'object',
  additionalProperties: false,
  required: ['angulos'],
  properties: {
    angulos: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tipo', 'gancho', 'resumo'],
        properties: {
          tipo: { type: 'string', enum: [...TIPOS_ANGULO] },
          gancho: str,
          resumo: str,
        },
      },
    },
  },
} as const;

export const ESQUEMA_TEXTO = {
  type: 'object',
  additionalProperties: false,
  required: ['titulo', 'texto', 'hashtags', 'pendencias'],
  properties: {
    titulo: str,
    texto: str,
    hashtags: { type: 'array', items: str },
    pendencias: { type: 'array', items: str },
  },
} as const;

const SLIDE = {
  type: 'object',
  additionalProperties: false,
  required: ['numero', 'tipo', 'tag', 'titulo', 'corpo', 'itens'],
  properties: {
    numero: { type: 'integer' },
    tipo: { type: 'string', enum: ['capa', 'conteudo', 'checklist', 'cta'] },
    tag: str,
    titulo: str,
    corpo: str,
    itens: { type: 'array', items: str },
  },
} as const;

export const ESQUEMA_CARROSSEL = {
  type: 'object',
  additionalProperties: false,
  required: ['carrossel', 'texto', 'hashtags', 'pendencias'],
  properties: {
    carrossel: {
      type: 'object',
      additionalProperties: false,
      required: ['titulo_projeto', 'tema_pilar', 'slides'],
      properties: {
        titulo_projeto: str,
        tema_pilar: { type: 'string', enum: ['Gestão', 'Liderança', 'Atualidades', 'IA'] },
        slides: { type: 'array', items: SLIDE },
      },
    },
    texto: str,
    hashtags: { type: 'array', items: str },
    pendencias: { type: 'array', items: str },
  },
} as const;

export function esquemaPara(p: Pedido) {
  if (p.etapa === 'angulos') return ESQUEMA_ANGULOS;
  return p.formato === 'carrossel' ? ESQUEMA_CARROSSEL : ESQUEMA_TEXTO;
}

// ---------- Mensagem do usuário ----------

const REDE_NOME: Record<Rede, string> = { linkedin: 'LinkedIn', instagram: 'Instagram' };

export function montarMensagem(p: Pedido): string {
  const e = especificacao(p.rede, p.formato, p.tamanho);
  const faixa = e.minCaracteres ? `${e.minCaracteres}–${e.maxCaracteres} caracteres` : '';
  const cab = [
    `Rede: ${REDE_NOME[p.rede]}`,
    `Peça: ${e.rotulo}${faixa ? ` (${faixa}${p.formato === 'carrossel' ? ' no texto/legenda' : ''})` : ''}`,
    `Hashtags: no máximo ${e.maxHashtags}`,
  ].join('\n');
  const tema = `<tema_do_autor>\n${p.tema}\n</tema_do_autor>`;

  if (p.etapa === 'angulos') {
    return `${cab}\n\n${tema}\n\nProponha exatamente 3 ângulos, um de cada tipo, nesta ordem: ${TIPOS_ANGULO.join(', ')}. ` +
      'Cada gancho tem no máximo 2 linhas e 140 caracteres somados. O resumo diz em 1 a 2 frases como o texto desenvolveria o ângulo.';
  }
  const a = p.angulo!;
  const pedidoFinal = p.formato === 'carrossel'
    ? 'Entregue o carrossel de 7 a 9 slides (slide 1 capa, último cta, penúltimo checklist com 3 a 6 itens) e, em "texto", o texto que acompanha a publicação. ' +
      'Nos slides que não são checklist, "itens" é lista vazia; no checklist, "corpo" é texto vazio.'
    : p.formato === 'artigo'
      ? 'Entregue o artigo com "titulo" (até 12 palavras) e subtítulos internos em linhas próprias.'
      : 'Entregue o post. "titulo" fica vazio.';
  return `${cab}\n\n${tema}\n\nÂngulo escolhido (${a.tipo}):\nGancho: ${a.gancho}\nResumo: ${a.resumo}\n\n${pedidoFinal} ` +
    'Liste em "pendencias" cada marcador [INSERIR DADO REAL] que você deixou no texto, explicando o que falta.';
}

// ---------- Conferência da saída ----------

export function conferirTexto(texto: string, hashtags: string[], e: Especificacao): string[] {
  const avisos: string[] = [];
  const n = [...texto].length;
  if (e.minCaracteres && n < e.minCaracteres) avisos.push(`Texto com ${n} caracteres; mínimo ${e.minCaracteres}.`);
  if (e.maxCaracteres && n > e.maxCaracteres) avisos.push(`Texto com ${n} caracteres; máximo ${e.maxCaracteres}.`);
  if (hashtags.length > e.maxHashtags) avisos.push(`${hashtags.length} hashtags; máximo ${e.maxHashtags}.`);
  return avisos;
}
