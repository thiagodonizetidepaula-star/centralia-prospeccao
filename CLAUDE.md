# Prospecta PRO — instruções para o Claude Code

Ferramenta particular do Thiago (Central IA) para achar empresas sem site, gerar propostas e vender sites. Não é SaaS.

## Regras permanentes
- **Sem IA na geração de sites.** Cada site sai de modelos, regras e bibliotecas do próprio código. Use o Claude só para construir/corrigir a ferramenta.
- **Não reconstruir.** Preservar Google Places, Instagram/Meta, WhatsApp, banco, leads, funil, login, prévias e editor.
- **Trabalhar direto no app principal** (ramo `main`, serviço `centralia-prospect-pro`), por decisão do Thiago em 28/11/2026: não gastar créditos com a homologação. Testar localmente antes de publicar.
- **Nada inventado no site do cliente**: sem depoimentos, notas, números ou serviços que não vieram de dados reais. Sem informação → a seção some. Ver `rules/copy.md`.
- **Imagens**: reais da empresa primeiro; banco ilustrativo só como reserva e com crédito. Ver `rules/images.md`.
- Não instalar dependências nem contratar serviços pagos sem autorização. Ler `PROGRESS.md` antes de começar.

## Mapa do código
- `templates.js` — motor dos sites (TemplateRegistry `FAMILIES`, TemplateRanker `rank`, ContentValidator `clean/contentIssues`, 6 famílias `t1…t6`, página de escolha `chooser`). **É usado no servidor e copiado dentro de `public/app.html`**: depois de editar, recopie o bloco entre `/* ===== Central IA — modelos de site` e `if (typeof module` (trocando `</script` por `<\/script`).
- `images.js` — Smart Image Engine (busca, ranking, validação, biblioteca, manifesto por modelo 1–6, SafeImage). `segments.js` — catálogo de segmentos.
- `meta.js` — Instagram oficial (Business Discovery). `server.js` — rotas, banco, prévias `/p/slug/1…6`.
- `design-systems/<família>/DESIGN.md` — regras visuais de cada família. `rules/` — regras de texto e imagem.

## Números dos modelos (não mudar: propostas antigas dependem disso)
1 Corporativo Sofisticado · 2 Cinematográfico · 3 Alta Conversão · 4 Luxury Editorial · 5 Minimalista Premium · 6 Imersivo Interativo.
`lead.models` = modelos enviados ao cliente (sem campo = [1,2,3]).

## Testes
`/home/claude/centralia/test/sie_test.py` (Playwright) contra o servidor local com `DEMO_SEED=1 TEST_FIXTURES=/tmp/fx`.
