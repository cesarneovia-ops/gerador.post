import { supabase } from './supabase';
import type { Angulo, Pedido } from '../../../supabase/functions/_shared/contrato';

export interface RespostaAngulos {
  angulos: Angulo[];
  avisos: string[];
}

export interface RespostaFinal {
  titulo?: string;
  texto: string;
  hashtags: string[];
  pendencias: string[];
  avisos: string[];
  carrossel?: { titulo_projeto: string; tema_pilar: string; slides: unknown[] };
}

export async function chamarGerador<T>(pedido: Pedido): Promise<T> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const { data, error } = await supabase.functions.invoke('gerar-post', { body: pedido });
  if (error) {
    // FunctionsHttpError traz a resposta da função no contexto.
    const ctx = (error as { context?: Response }).context;
    let msg = error.message;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const corpo = await ctx.json();
        if (corpo?.erro) msg = corpo.erro;
      } catch { /* mantém a mensagem padrão */ }
    }
    throw new Error(msg);
  }
  return data as T;
}
