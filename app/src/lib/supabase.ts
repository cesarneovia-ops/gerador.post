import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Só URL e chave pública (anon/publishable) vão para o navegador.
// A chave da Claude API fica exclusivamente nos segredos da função.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const chavePublica = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && chavePublica ? createClient(url, chavePublica) : null;
