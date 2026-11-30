import { describe, expect, it } from 'vitest';
import {
  conferirTexto, especificacao, esquemaPara, montarMensagem, validarPedido,
  ESQUEMA_ANGULOS, ESQUEMA_CARROSSEL, ESQUEMA_TEXTO, MAX_TEMA, type Pedido,
} from './contrato';

const TEMA = 'Falta operador na linha de ensaque e a direção quer IA.';
const ANGULO = { tipo: 'Contraintuitivo', gancho: 'A escassez não é o problema.', resumo: 'Automatizar expõe dependência.' };

describe('especificacao', () => {
  it('segue as faixas decididas', () => {
    expect(especificacao('linkedin', 'post', 'longo')).toMatchObject({ minCaracteres: 800, maxCaracteres: 1400, maxHashtags: 3 });
    expect(especificacao('linkedin', 'post', 'curto')).toMatchObject({ minCaracteres: 300, maxCaracteres: 700 });
    expect(especificacao('instagram', 'post', 'curto')).toMatchObject({ minCaracteres: 300, maxCaracteres: 700, maxHashtags: 5 });
    expect(especificacao('instagram', 'post', 'longo')).toMatchObject({ minCaracteres: 400, maxCaracteres: 900 });
    expect(especificacao('linkedin', 'artigo')).toMatchObject({ minCaracteres: 3000, maxCaracteres: 6000 });
  });
});

describe('validarPedido', () => {
  it('aceita um pedido de ângulos válido', () => {
    const r = validarPedido({ etapa: 'angulos', rede: 'linkedin', formato: 'post', tamanho: 'curto', tema: TEMA });
    expect(r.ok).toBe(true);
  });

  it('recusa artigo no Instagram, post sem tamanho e tema curto ou longo demais', () => {
    expect(validarPedido({ etapa: 'angulos', rede: 'instagram', formato: 'artigo', tema: TEMA }).ok).toBe(false);
    expect(validarPedido({ etapa: 'angulos', rede: 'linkedin', formato: 'post', tema: TEMA }).ok).toBe(false);
    expect(validarPedido({ etapa: 'angulos', rede: 'linkedin', formato: 'artigo', tema: 'curto' }).ok).toBe(false);
    expect(validarPedido({ etapa: 'angulos', rede: 'linkedin', formato: 'artigo', tema: 'x'.repeat(MAX_TEMA + 1) }).ok).toBe(false);
  });

  it('exige ângulo válido na etapa final e descarta campos extras', () => {
    expect(validarPedido({ etapa: 'final', rede: 'linkedin', formato: 'artigo', tema: TEMA }).ok).toBe(false);
    expect(validarPedido({ etapa: 'final', rede: 'linkedin', formato: 'artigo', tema: TEMA, angulo: { ...ANGULO, tipo: 'Narrativo' } }).ok).toBe(false);
    const r = validarPedido({ etapa: 'final', rede: 'linkedin', formato: 'artigo', tema: TEMA, angulo: ANGULO, modelo: 'outro' });
    expect(r.ok && r.pedido).toEqual({ etapa: 'final', rede: 'linkedin', formato: 'artigo', tamanho: undefined, tema: TEMA, angulo: ANGULO });
  });

  it('ignora tamanho fora de post', () => {
    const r = validarPedido({ etapa: 'angulos', rede: 'instagram', formato: 'carrossel', tamanho: 'curto', tema: TEMA });
    expect(r.ok && r.pedido.tamanho).toBeUndefined();
  });
});

describe('esquemas e mensagem', () => {
  const base: Pedido = { etapa: 'angulos', rede: 'linkedin', formato: 'carrossel', tema: TEMA };

  it('escolhe o esquema pela etapa e formato', () => {
    expect(esquemaPara(base)).toBe(ESQUEMA_ANGULOS);
    expect(esquemaPara({ ...base, etapa: 'final', angulo: ANGULO as Pedido['angulo'] })).toBe(ESQUEMA_CARROSSEL);
    expect(esquemaPara({ ...base, etapa: 'final', formato: 'post', tamanho: 'longo' })).toBe(ESQUEMA_TEXTO);
  });

  it('todo objeto do esquema é estrito (additionalProperties false e required completo)', () => {
    const visitar = (n: unknown): void => {
      if (!n || typeof n !== 'object') return;
      const o = n as Record<string, unknown>;
      if (o.type === 'object') {
        expect(o.additionalProperties).toBe(false);
        expect([...(o.required as string[])].sort()).toEqual(Object.keys(o.properties as object).sort());
      }
      Object.values(o).forEach(visitar);
    };
    [ESQUEMA_ANGULOS, ESQUEMA_TEXTO, ESQUEMA_CARROSSEL].forEach(visitar);
  });

  it('isola o tema em tag e leva a faixa de caracteres', () => {
    const m = montarMensagem({ ...base, formato: 'post', tamanho: 'curto' });
    expect(m).toContain(`<tema_do_autor>\n${TEMA}\n</tema_do_autor>`);
    expect(m).toContain('300–700 caracteres');
  });
});

describe('conferirTexto', () => {
  it('avisa fora da faixa e com hashtags demais', () => {
    const e = especificacao('linkedin', 'post', 'curto');
    expect(conferirTexto('a'.repeat(500), ['#a'], e)).toEqual([]);
    expect(conferirTexto('a'.repeat(100), ['#a', '#b', '#c', '#d'], e)).toHaveLength(2);
  });
});
