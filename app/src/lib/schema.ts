// Schema do carrossel, espelhando formatos_e_regras_de_produ_o.md.
// Limites editoriais ficam em LIMITES para ajuste sem tocar na lógica.

export type TipoSlide = 'capa' | 'conteudo' | 'checklist' | 'cta';

export interface Slide {
  numero: number;
  tipo: TipoSlide;
  tag: string;
  titulo: string;
  corpo?: string;
  itens?: string[];
}

export interface Carrossel {
  titulo_projeto: string;
  tema_pilar: string;
  autor_nome: string;
  autor_handle: string;
  slides: Slide[];
}

export const LIMITES = {
  slidesMin: 7,
  slidesMax: 9,
  tituloCapaMaxPalavras: 8,
  tituloMaxPalavras: 6,
  corpoMinPalavras: 15,
  corpoMaxPalavras: 25,
  corpoCapaMaxPalavras: 10,
  itensMin: 3,
  itensMax: 6,
  maxCaracteresCampo: 600,
} as const;

export const PILARES = ['Gestão', 'Liderança', 'Atualidades', 'IA'] as const;
const TIPOS: readonly TipoSlide[] = ['capa', 'conteudo', 'checklist', 'cta'];
const PLACEHOLDER = /\[(PREENCHER|INSERIR)[^\]]*\]/i;

export type Severidade = 'erro' | 'aviso';
export interface Achado {
  severidade: Severidade;
  local: string;
  mensagem: string;
}

export interface Resultado {
  carrossel: Carrossel | null;
  achados: Achado[];
}

export function contarPalavras(texto: string): number {
  const limpo = texto.replace(/\*\*/g, '').trim();
  return limpo ? limpo.split(/\s+/).length : 0;
}

const isStr = (v: unknown): v is string => typeof v === 'string';

export function validar(entrada: string): Resultado {
  const achados: Achado[] = [];
  const erro = (local: string, mensagem: string) => achados.push({ severidade: 'erro', local, mensagem });
  const aviso = (local: string, mensagem: string) => achados.push({ severidade: 'aviso', local, mensagem });

  let bruto: unknown;
  try {
    bruto = JSON.parse(entrada);
  } catch (e) {
    erro('JSON', `JSON inválido: ${(e as Error).message}`);
    return { carrossel: null, achados };
  }
  if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) {
    erro('JSON', 'A raiz deve ser um objeto.');
    return { carrossel: null, achados };
  }
  const obj = bruto as Record<string, unknown>;

  for (const campo of ['titulo_projeto', 'tema_pilar', 'autor_nome', 'autor_handle'] as const) {
    const v = obj[campo];
    if (!isStr(v) || !v.trim()) erro(campo, 'Campo obrigatório ausente ou vazio.');
    else if (PLACEHOLDER.test(v)) aviso(campo, 'Contém placeholder não preenchido.');
    else if (v.length > LIMITES.maxCaracteresCampo) erro(campo, 'Texto longo demais.');
  }
  if (isStr(obj.tema_pilar) && !PILARES.includes(obj.tema_pilar as (typeof PILARES)[number])) {
    aviso('tema_pilar', `Pilar fora da lista (${PILARES.join(', ')}).`);
  }

  if (!Array.isArray(obj.slides)) {
    erro('slides', 'Deve ser uma lista.');
    return { carrossel: null, achados };
  }
  const n = obj.slides.length;
  if (n < LIMITES.slidesMin || n > LIMITES.slidesMax) {
    erro('slides', `São ${n} slides; o formato exige de ${LIMITES.slidesMin} a ${LIMITES.slidesMax}.`);
  }

  const slides: Slide[] = [];
  obj.slides.forEach((s, i) => {
    const local = `Slide ${i + 1}`;
    if (typeof s !== 'object' || s === null) {
      erro(local, 'Slide inválido.');
      return;
    }
    const r = s as Record<string, unknown>;
    const tipo = r.tipo as TipoSlide;
    if (!TIPOS.includes(tipo)) {
      erro(local, `Tipo "${String(r.tipo)}" inválido. Use: ${TIPOS.join(', ')}.`);
      return;
    }
    if (r.numero !== i + 1) aviso(local, `Campo numero=${String(r.numero)} fora de sequência.`);
    if (!isStr(r.titulo) || !r.titulo.trim()) {
      erro(local, 'Título obrigatório.');
      return;
    }
    const tag = isStr(r.tag) ? r.tag : '';

    for (const [k, v] of [['tag', tag], ['titulo', r.titulo], ['corpo', r.corpo]] as const) {
      if (isStr(v) && v.length > LIMITES.maxCaracteresCampo) erro(local, `Campo ${k} longo demais.`);
      if (isStr(v) && PLACEHOLDER.test(v)) aviso(local, `Campo ${k} contém placeholder.`);
    }

    const maxTitulo = tipo === 'capa' ? LIMITES.tituloCapaMaxPalavras : LIMITES.tituloMaxPalavras;
    const pt = contarPalavras(r.titulo);
    if (tipo !== 'cta' && pt > maxTitulo) aviso(local, `Título com ${pt} palavras (máx. ${maxTitulo}).`);

    const slide: Slide = { numero: i + 1, tipo, tag, titulo: r.titulo };

    if (tipo === 'checklist') {
      const itens = Array.isArray(r.itens) ? r.itens.filter(isStr) : [];
      if (itens.length < LIMITES.itensMin || itens.length > LIMITES.itensMax) {
        erro(local, `Checklist com ${itens.length} itens (esperado ${LIMITES.itensMin} a ${LIMITES.itensMax}).`);
      }
      if (itens.some((t) => t.length > LIMITES.maxCaracteresCampo)) erro(local, 'Item longo demais.');
      slide.itens = itens;
    } else {
      const corpo = isStr(r.corpo) ? r.corpo : '';
      const pc = contarPalavras(corpo);
      if (tipo === 'capa') {
        if (pc > LIMITES.corpoCapaMaxPalavras) aviso(local, `Subtítulo com ${pc} palavras (máx. ${LIMITES.corpoCapaMaxPalavras}).`);
      } else if (tipo === 'conteudo') {
        if (pc < LIMITES.corpoMinPalavras || pc > LIMITES.corpoMaxPalavras) {
          aviso(local, `Corpo com ${pc} palavras (faixa ${LIMITES.corpoMinPalavras}–${LIMITES.corpoMaxPalavras}).`);
        }
      }
      slide.corpo = corpo;
    }
    slides.push(slide);
  });

  if (slides[0] && slides[0].tipo !== 'capa') erro('Slide 1', 'O primeiro slide deve ser do tipo "capa".');
  const ultimo = slides[slides.length - 1];
  if (ultimo && ultimo.tipo !== 'cta') erro(`Slide ${slides.length}`, 'O último slide deve ser do tipo "cta".');

  const temErro = achados.some((a) => a.severidade === 'erro');
  const carrossel: Carrossel | null = temErro
    ? null
    : {
        titulo_projeto: obj.titulo_projeto as string,
        tema_pilar: obj.tema_pilar as string,
        autor_nome: obj.autor_nome as string,
        autor_handle: obj.autor_handle as string,
        slides,
      };
  return { carrossel, achados };
}

// Divide "texto **destaque** texto" em segmentos, sem gerar HTML (evita XSS).
export function segmentarDestaque(texto: string): { texto: string; destaque: boolean }[] {
  return texto
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((p) => (p.startsWith('**') && p.endsWith('**') && p.length > 4
      ? { texto: p.slice(2, -2), destaque: true }
      : { texto: p, destaque: false }));
}
