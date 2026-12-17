# Prospecta PRO — instruções para o Claude Code

Ferramenta particular do Thiago (Central IA) para achar empresas sem site, gerar propostas e vender sites. Não é SaaS.

## Regras permanentes
- **Sem IA na geração de sites.** Cada site sai de modelos, regras e bibliotecas do próprio código. Use o Claude só para construir/corrigir a ferramenta.
- **Não reconstruir.** Preservar Google Places, Instagram/Meta, WhatsApp, banco, leads, funil, login, prévias e editor.
- **Trabalhar direto no app principal** (ramo `main`, serviço `centralia-prospect-pro`): decisão do Thiago em 28/11/2026, para não gastar créditos com homologação. Testar localmente antes de publicar.
- **Nada inventado no site do cliente**: sem depoimentos, notas, números ou serviços que não vieram de dados reais. Sem informação → a seção some. Ver `rules/copy.md`.
- **Imagens**: reais da empresa primeiro; banco ilustrativo só como reserva e com crédito. Ver `rules/images.md`.
- Não instalar dependências nem contratar serviços pagos sem autorização. Ler `PROGRESS.md` antes de começar.

## Mapa do código
- `templates.js` — motor dos sites: registro `LAYOUTS`/`register()`, `applicable()` (layouts do segmento), TemplateRanker `rank`, Template Diversity Engine `similarity/diversity`, ContentValidator `clean/contentIssues`, layouts gerais `t1…t6`, `chooser`. Auxiliares para layouts em `TPL.h`.
- `layouts/segmentos.js` — layouts exclusivos por segmento. 9 arquiteturas (brasa, trattoria, delivery, revista, fatia, camadas, agenda, indice, local) + `SEG_CATALOG`: cada segmento escolhe 6 arquiteturas diferentes e dá a elas pele própria (fontes, cores `v`, rótulos `L`). Ids fixos: pizzaria 7–12, advocacia 13, salão 19, barbearia 25, oficina 31, pet 37, restaurante 43, contabilidade 49, odonto 55, imobiliária 61, academia 67 (6 cada). Novo segmento = nova entrada no catálogo com `from` seguinte (73…).
- **Fonte única:** o painel carrega `/engine/templates.js` e `/engine/layouts/*.js` do servidor (não copiar código para o app.html).
- **Site próprio (arquivo HTML por lead):** marque as imagens com `data-foto="1"`, `"2"`… e o logo com `data-logo`. Ao publicar, o servidor troca pelas fotos reais do lead (enviadas > Instagram > Google) e pelo logo da marca; sem foto real, fica a imagem do arquivo.
- `images.js` — Smart Image Engine (busca, ranking, validação, biblioteca, manifesto por modelo 1–6, SafeImage). `segments.js` — catálogo de segmentos.
- **Banco:** Supabase grátis, projeto `prospecta-pro` (us-east-1), via `SUPABASE_DB_URL` (pooler `aws-2-us-east-1`, papel `prospecta`, tabelas com RLS ligado). `DATABASE_URL` aponta para o Postgres antigo do Render (vence em 27/12/2026). Migrado em 02/12/2026; `MIGRATE_TO` copia o banco atual para outro, se precisar de novo.
- **Prospecção:** áreas para marcar (`REGIONS`/`BIG` no app.html) viram uma busca de até 60 por área. Registro permanente `registry` no cia_kv (`/api/registry`, chaves `id:` e `wa:`; tipos saved/deleted/sent/declined) tira da busca quem já foi salvo, abordado, recusou ou foi apagado. Verificação cacheada 30 dias (`pres:<id>`); contador mensal do Google em `gplaces:AAAA-MM` (1.000 grátis/mês).
- `meta.js` — Instagram oficial (Business Discovery). `server.js` — rotas, banco, prévias `/p/slug/1…6`.
- `design-systems/<família>/DESIGN.md` — regras visuais de cada família. `design-systems/segmentos/REFERENCIAS.md` — 5 referências por segmento; **segmento novo = pesquisar 5 referências antes de criar os layouts**. `rules/` — regras de texto e imagem.

## Números dos modelos (não mudar: propostas antigas dependem disso)
1 Corporativo Sofisticado · 2 Cinematográfico · 3 Alta Conversão · 4 Luxury Editorial · 5 Minimalista Premium · 6 Imersivo Interativo.
`lead.models` = modelos enviados ao cliente (sem campo = [1,2,3]).

## Skills e bibliotecas (usar sempre ao mexer em layouts)
- Skills: `frontend-design` (direção visual, evitar cara de IA), `gsap-animations` (timelines, ScrollTrigger, reduced-motion), `ui-design-engineering`, `site-visual-profissional`, `copy-de-conversao-sites`, `site-qualidade-tecnica`; `img2threejs` só se 3D realmente ajudar.
- Bibliotecas nos sites gerados (CDN jsDelivr, sem instalar no servidor): GSAP 3.13 + ScrollTrigger/SplitText (gratuito). Ícones: SVG Lucide embutidos (ISC). Carrossel próprio (scroll-snap + setas), sem Embla. Three.js: não usado ainda.
- Todo layout funciona sem a CDN (conteúdo visível) e respeita `prefers-reduced-motion`.
- Proibido nos layouts: títulos decorativos "Imagens/Fotos/Sobre nós", reels incorporados, botão de Instagram sem perfil válido, dados inventados.

## Testes
`/home/claude/centralia/test/sie_test.py` e `seg_test.py <demo-slug> <ids>` (Playwright) contra o servidor local com `DEMO_SEED=1 TEST_FIXTURES=/tmp/fx`.
