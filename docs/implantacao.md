# Implantação do gerador (arquitetura A)

Navegador (React, `app/`) → Supabase Auth (login por link, 1 usuário) → função `gerar-post` (Deno) → Claude API (`claude-opus-5-5`).
A chave da Claude API existe **só** nos segredos da função. O navegador recebe apenas a URL e a chave pública do Supabase.

## 1. Supabase (conta pessoal)

1. Crie um projeto no plano gratuito.
2. **Authentication → Providers → Email**: deixe o login por link (magic link) ligado.
3. **Authentication → Sign In / Providers**: desligue **Allow new users to sign up**.
4. **Authentication → Users → Add user**: cadastre o seu e-mail. É o único usuário.
5. **Authentication → URL Configuration**: em Site URL e Redirect URLs, coloque o endereço onde o app ficar publicado.

## 2. Segredos da função

No painel (**Edge Functions → Secrets**) ou pela CLI do Supabase, no seu computador:

```bash
supabase secrets set ANTHROPIC_API_KEY=<sua chave pessoal> ALLOWED_EMAIL=<seu e-mail> ALLOWED_ORIGIN=<https://endereço-do-app>
supabase functions deploy gerar-post
```

Nunca cole a chave em chat, issue, commit ou arquivo `.env` do front.

## 3. Front

Hospede `app/` em qualquer host estático (Vercel ou Netlify no plano gratuito funcionam com repo privado):

- Diretório: `app`; build: `npm run build`; saída: `dist`.
- Variáveis: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Project Settings → API).

## 4. Proteções

- **Limite de gasto** no Console da Anthropic (Billing → Limits), por exemplo US$ 10/mês. A estimativa de uso é de ~US$ 2/mês.
- A função recusa quem não é `ALLOWED_EMAIL` (403), valida o pedido antes de chamar a API e **não registra o tema** nos logs: só tokens e tipo de peça.
- O app exige marcar a confirmação de anonimização antes de enviar o texto.
- Recusas do modelo usam fallback automático (`fallbacks: "default"`).

## Faixas (regras_consolidadas.md)

| Peça | Caracteres | Hashtags |
|---|---|---|
| Post curto (LinkedIn/Instagram) | 300–700 | 3 / 5 |
| Post longo LinkedIn | 800–1.400 | 3 |
| Legenda longa Instagram | 400–900 | 5 |
| Artigo LinkedIn | 3.000–6.000 | 3 |
| Carrossel | 7–9 slides + texto de apoio (LinkedIn 300–700, Instagram 400–900) | 3 / 5 |
