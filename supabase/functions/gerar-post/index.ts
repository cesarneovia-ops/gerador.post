// Edge function (Deno, Supabase). Única peça que conhece a chave da Claude API.
// Segredos: ANTHROPIC_API_KEY, ALLOWED_EMAIL, ALLOWED_ORIGIN (+ SUPABASE_URL e
// SUPABASE_ANON_KEY, que o Supabase injeta sozinho).
import Anthropic from 'npm:@anthropic-ai/sdk@1.8.0';
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { REGRAS } from '../_shared/regras.ts';
import { conferirTexto, esquemaPara, especificacao, montarMensagem, validarPedido } from '../_shared/contrato.ts';

const MODELO = 'claude-opus-5-5';
const env = (k: string) => {
  const v = Deno.env.get(k);
  if (!v) throw new Error(`Segredo ausente: ${k}`);
  return v;
};

const anthropic = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), maxRetries: 2, timeout: 120_000 });

function cors(origem: string | null): HeadersInit {
  const permitida = env('ALLOWED_ORIGIN');
  return {
    'Access-Control-Allow-Origin': origem === permitida ? permitida : 'null',
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(corpo: unknown, status: number, h: HeadersInit) {
  return new Response(JSON.stringify(corpo), { status, headers: { ...h, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('Origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido.' }, 405, h);

  // 1. Só o usuário autorizado passa (o JWT é validado pelo Supabase Auth).
  const auth = req.headers.get('Authorization') ?? '';
  const sb = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data, error } = await sb.auth.getUser();
  const email = data?.user?.email?.toLowerCase();
  if (error || !email) return json({ erro: 'Sessão inválida. Entre de novo.' }, 401, h);
  if (email !== env('ALLOWED_EMAIL').toLowerCase()) return json({ erro: 'Usuário sem acesso.' }, 403, h);

  // 2. Valida o pedido antes de gastar tokens.
  let bruto: unknown;
  try {
    bruto = await req.json();
  } catch {
    return json({ erro: 'JSON inválido.' }, 400, h);
  }
  const v = validarPedido(bruto);
  if (!v.ok) return json({ erro: v.erro }, 400, h);
  const pedido = v.pedido;

  // 3. Chamada à Claude API. O tema NUNCA vai para logs (LGPD / sigilo).
  try {
    const resposta = await anthropic.beta.messages.create({
      model: MODELO,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: REGRAS, cache_control: { type: 'ephemeral' } }],
      output_config: {
        effort: pedido.etapa === 'angulos' ? 'low' : 'medium',
        format: { type: 'json_schema', schema: esquemaPara(pedido) },
      },
      messages: [{ role: 'user', content: montarMensagem(pedido) }],
    });

    console.log(JSON.stringify({
      etapa: pedido.etapa, formato: pedido.formato, modelo: resposta.model, stop: resposta.stop_reason,
      entrada: resposta.usage.input_tokens, saida: resposta.usage.output_tokens,
      cache_lido: resposta.usage.cache_read_input_tokens ?? 0,
    }));

    if (resposta.stop_reason === 'refusal') return json({ erro: 'O modelo recusou este tema. Reformule e tente de novo.' }, 422, h);
    if (resposta.stop_reason === 'max_tokens') return json({ erro: 'Resposta cortada por tamanho. Tente de novo.' }, 502, h);

    const bloco = resposta.content.find((b) => b.type === 'text');
    if (!bloco || bloco.type !== 'text') return json({ erro: 'Resposta vazia do modelo.' }, 502, h);
    const saida = JSON.parse(bloco.text);

    const avisos: string[] = [];
    if (pedido.etapa === 'angulos') {
      if (!Array.isArray(saida.angulos) || saida.angulos.length !== 3) avisos.push('O modelo não devolveu exatamente 3 ângulos.');
    } else {
      avisos.push(...conferirTexto(saida.texto ?? '', saida.hashtags ?? [], especificacao(pedido.rede, pedido.formato, pedido.tamanho)));
    }
    return json({ ...saida, avisos }, 200, h);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ erro: 'Limite de uso da API atingido. Aguarde um pouco.' }, 429, h);
    if (e instanceof Anthropic.AuthenticationError) return json({ erro: 'Chave da Claude API inválida (configure o segredo).' }, 500, h);
    if (e instanceof Anthropic.APIError) return json({ erro: `Erro da Claude API (${e.status}).` }, 502, h);
    if (e instanceof SyntaxError) return json({ erro: 'Resposta do modelo fora do formato. Tente de novo.' }, 502, h);
    console.error('falha', (e as Error).name);
    return json({ erro: 'Falha inesperada.' }, 500, h);
  }
});
