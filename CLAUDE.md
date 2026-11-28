# Prospecta PRO — instruções para o Claude Code

Ferramenta particular do Thiago (Central IA) para achar empresas sem site, gerar propostas e vender sites. Não é SaaS.

## Regras permanentes
- **Sem IA na geração de sites.** Cada site sai de modelos, regras e bibliotecas do próprio código. Use o Claude só para construir/corrigir a ferramenta.
- **Não reconstruir.** Preservar Google Places, Instagram/Meta, WhatsApp, banco, leads, funil, login, prévias e editor.
- **Homologação para layouts novos** (ramo `homolog`, serviço `centralia-prospect-homolog`, página `/homolog`): pedido do Thiago em 28/11/2026 para o Engine 3.0. Produção (`main`) só depois da aprovação visual dele. Testar localmente antes.
- **Nada inventado no site do cliente**: sem depoimentos, notas, números ou serviços que não vieram de dados reais. Sem informação → a seção some. Ver `rules/copy.md`.
- **Imagens**: reais da empresa primeiro; banco ilustrativo só como reserva e com crédito. Ver `rules/images.md`.
- Não instalar dependências nem contratar serviços pagos sem autorização. Ler `PROGRESS.md` antes de começar.

## Mapa do código
- `templates.js` — motor dos sites: registro `LAYOUTS`/`register()`, `applicable()` (layouts do segmento), TemplateRanker `rank`, Template Diversity Engine `similarity/diversity`, ContentValidator `clean/contentIssues`, layouts gerais `t1…t6`, `chooser`. Auxiliares para layouts em `TPL.h`.
- `layouts/<segmento>.js` — layouts exclusivos por segmento (pizzaria = ids 7–12). Novo segmento = novo arquivo + `<script src="/engine/layouts/<seg>.js">` no app.html + `require` no fim do templates.js.
- **Fonte única:** o painel carrega `/engine/templates.js` e `/engine/layouts/*.js` do servidor (não copiar código para o app.html).
- `images.js` — Smart Image Engine (busca, ranking, validação, biblioteca, manifesto por modelo 1–6, SafeImage). `segments.js` — catálogo de segmentos.
- `meta.js` — Instagram oficial (Business Discovery). `server.js` — rotas, banco, prévias `/p/slug/1…6`.
- `design-systems/<família>/DESIGN.md` — regras visuais de cada família. `rules/` — regras de texto e imagem.

## Números dos modelos (não mudar: propostas antigas dependem disso)
1 Corporativo Sofisticado · 2 Cinematográfico · 3 Alta Conversão · 4 Luxury Editorial · 5 Minimalista Premium · 6 Imersivo Interativo.
`lead.models` = modelos enviados ao cliente (sem campo = [1,2,3]).

## Skills e bibliotecas (usar sempre ao mexer em layouts)
- Skills: `frontend-design` (direção visual, evitar cara de IA), `gsap-animations` (timelines, ScrollTrigger, reduced-motion), `ui-design-engineering`, `site-visual-profissional`, `copy-de-conversao-sites`, `site-qualidade-tecnica`; `img2threejs` só se 3D realmente ajudar.
- Bibliotecas nos sites gerados (CDN jsDelivr, sem instalar no servidor): GSAP 3.13 + ScrollTrigger/SplitText (gratuito). Ícones: SVG Lucide embutidos (ISC). Carrossel próprio (scroll-snap + setas), sem Embla. Three.js: não usado ainda.
- Todo layout funciona sem a CDN (conteúdo visível) e respeita `prefers-reduced-motion`.
- Proibido nos layouts: títulos decorativos "Imagens/Fotos/Sobre nós", reels incorporados, botão de Instagram sem perfil válido, dados inventados.

## Testes
`/home/claude/centralia/test/sie_test.py` e `pizza_test.py` (Playwright) contra o servidor local com `DEMO_SEED=1 TEST_FIXTURES=/tmp/fx`.
