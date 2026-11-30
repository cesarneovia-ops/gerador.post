# Renderizador de carrossel

Gera posts, artigos e carrosséis com a Claude API (aba "Gerar texto", requer login; ver `../docs/implantacao.md`) e renderiza carrosséis em PDF (LinkedIn) e PNGs 1080×1350 (Instagram) direto no navegador.

```bash
cd app
npm install
npm run dev      # app local
npm test         # regras do schema
npm run build    # dist/ estático
```

1. No projeto Claude, peça o carrossel "em formato JSON".
2. Cole o JSON no app. Erros bloqueiam a exportação; avisos (limite de palavras, placeholders `[PREENCHER]`) não bloqueiam.
3. Baixe o PDF ou os PNGs.

## Decisões

- **Sem LLM, sem backend, sem login.** A geração fica no projeto Claude, que concentra as regras de tom. Nada sai do navegador.
- **Limites editoriais** em `src/lib/schema.ts` (`LIMITES`): 7–9 slides, título ≤ 6 palavras (capa ≤ 8), corpo 15–25 palavras (confirmado).
- **Identidade visual Nutrimax** (tema escuro) em `src/styles.css` (variáveis `--slide-*`), tirada do Design System Nutrimax: black-nutrimax #231f20, red-nutrimax #d71920 em pills/checks/faixa, accent #f68f10 só na palavra de `**destaque**`, Barlow (substituta de DIN) embutida via @fontsource. O logo não é usado.
- `**destaque**` vira texto colorido sem HTML injetado: o JSON colado não executa código.
- PDF com JPEG 92% (~0,5 MB para 9 slides); PNG puro gerava ~50 MB.
