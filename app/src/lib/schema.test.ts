import { describe, expect, it } from 'vitest';
import { contarPalavras, segmentarDestaque, validar } from './schema';
import { EXEMPLO } from './exemplo';

const json = (o: unknown) => JSON.stringify(o);
const clone = () => JSON.parse(json(EXEMPLO));

describe('validar', () => {
  it('aceita o exemplo, com avisos apenas para placeholders de autor', () => {
    const r = validar(json(EXEMPLO));
    expect(r.carrossel).not.toBeNull();
    expect(r.achados.filter((a) => a.severidade === 'erro')).toEqual([]);
    expect(r.achados.map((a) => a.local)).toEqual(['autor_nome', 'autor_handle']);
  });

  it('rejeita JSON inválido', () => {
    const r = validar('{ quebrado');
    expect(r.carrossel).toBeNull();
    expect(r.achados[0].mensagem).toMatch(/JSON inválido/);
  });

  it('rejeita quantidade de slides fora de 7 a 9', () => {
    const o = clone();
    o.slides = o.slides.slice(0, 5);
    o.slides[4].tipo = 'cta';
    expect(validar(json(o)).carrossel).toBeNull();
  });

  it('exige capa no início e cta no fim', () => {
    const o = clone();
    o.slides[0].tipo = 'conteudo';
    o.slides[8].tipo = 'conteudo';
    const locais = validar(json(o)).achados.filter((a) => a.severidade === 'erro').map((a) => a.local);
    expect(locais).toEqual(expect.arrayContaining(['Slide 1', 'Slide 9']));
  });

  it('rejeita tipo desconhecido e checklist sem itens suficientes', () => {
    const o = clone();
    o.slides[3].tipo = 'video';
    o.slides[7].itens = ['só um'];
    const r = validar(json(o));
    expect(r.carrossel).toBeNull();
    expect(r.achados.some((a) => a.mensagem.includes('Tipo "video"'))).toBe(true);
    expect(r.achados.some((a) => a.mensagem.includes('Checklist com 1'))).toBe(true);
  });

  it('avisa quando título ou corpo fogem dos limites, sem bloquear', () => {
    const o = clone();
    o.slides[2].titulo = 'um dois três quatro cinco seis sete';
    o.slides[2].corpo = 'curto demais';
    const r = validar(json(o));
    expect(r.carrossel).not.toBeNull();
    expect(r.achados.some((a) => a.local === 'Slide 3' && a.mensagem.startsWith('Título com 7'))).toBe(true);
    expect(r.achados.some((a) => a.local === 'Slide 3' && a.mensagem.startsWith('Corpo com 2'))).toBe(true);
  });
});

describe('utilitários', () => {
  it('conta palavras ignorando marcação de destaque', () => {
    expect(contarPalavras('Sua reunião não tem **dono**')).toBe(5);
    expect(contarPalavras('   ')).toBe(0);
  });

  it('segmenta destaques como texto puro (sem HTML)', () => {
    expect(segmentarDestaque('a **b** <script>')).toEqual([
      { texto: 'a ', destaque: false },
      { texto: 'b', destaque: true },
      { texto: ' <script>', destaque: false },
    ]);
  });
});
