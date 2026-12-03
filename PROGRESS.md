# Progresso — Premium Website Engine 2.0

## Feito
- [x] Etapa 1 — análise (2026-11-28): reaproveitados templates.js (3 modelos), images.js, segments.js (47 segmentos), meta.js, rotas de prévia.
- [x] Etapa 2 — regras permanentes: CLAUDE.md, rules/copy.md, rules/images.md, design-systems/*/DESIGN.md; registro FAMILIES + TemplateRanker + ContentValidator em templates.js.
- [x] Etapa 3 — 6 famílias (3 novas: Luxury Editorial, Minimalista Premium, Imersivo Interativo), rotas /1…/6, manifesto de imagens 1–6, escolha de modelos no painel (marcar, favoritar, 3 melhores/todos), página do cliente com os modelos marcados, ZIP e prévia com computador/tablet/celular.
- [x] Parte da etapa 4 — textos: removidos slogans, serviços padrão inventados e "Sobre" genérico.

- [x] Engine 3.0 (28/11): registro modular (`register`, metadados, licenças), Template Diversity Engine, painel carrega o motor do servidor (fonte única), 6 layouts exclusivos de pizzaria (7–12), sem reels, Instagram só com perfil válido, sem títulos decorativos. Aprovado pelo Thiago e publicado no main em 28/11 (commit 97f1bb0). Propostas antigas mantêm as fotos (manifesto v6).

## Em andamento (aguardando aprovação visual — NÃO publicado)
- [ ] 28/11 noite: Pizzaria 2.0 — reprovação dos modelos 7–12 atuais pelo Thiago. 6 layouts totalmente novos
  (arquiteturas, não só cor/fonte), cada um a partir de uma referência real e pública diferente
  (Tripletta Pizza, Rotolo's, Big Mamma Group, Bare Pizza/Poco, Orno Pizzeria, Framer Gallery — todas gratuitas,
  Awwwards/Colorlib/Framer Community). Ficha completa em design-systems/segmentos/pizzaria-v2.md.
  Código em layouts/pizzaria-v2.js, registrado em ids de teste 9007–9012 (segmento fictício `pizzaria_v2_lab`,
  isolado de qualquer lead real) — só entra nos ids comerciais 7–12 depois de aprovado.
  motionsites.co/mcp e vividsites.app/mcp exigem conta paga só para buscar referências — não contratados
  (sem autorização). Testado localmente (Playwright, 3 viewports) com fotos fictícias (fixtures); fotos reais
  usam o Smart Image Engine já existente quando o lead publicado for real.

## Próximas etapas
- [x] 28/11: 60 layouts exclusivos para 10 segmentos (advocacia, salão+estética+manicure, barbearia, oficina, pet shop+veterinária, restaurante, contabilidade, odontologia, imobiliária, academia), ids 13–72; 3 arquiteturas novas (agenda, índice, local). Publicado direto no main.
- [ ] Próximos segmentos: os 33 restantes do catálogo (usam os modelos 1–6 por enquanto).
- [ ] Editor de cardápio (brand.menu) no painel.
- [ ] 4 — subsegmentos, identidade (fontes por marca), cardápio/catálogo quando houver dados.
- [ ] 5 — biblioteca de animações reutilizável (GSAP opcional, carregada só quando o modelo usa).
- [ ] 6 — editor: textos, seções, ordem, fontes, por modelo.
- [ ] 7 — auditoria automática (Playwright/Lighthouse) com nota 0–10 e bloqueio de envio.
- [ ] 8 — variantes de layout por família até 120 modelos reais (hoje: 6 famílias × 1 variante).

- [x] 30/11: foco em 1 modelo por lead — decisão do Thiago. Ao criar/publicar um lead novo sem `models` definido,
  o painel não marca mais os "3 melhores" e sim só o 1º do ranking (`TPL.rank(l)[0].n]`), para trabalhar até a
  finalização de um site por vez em vez de gerar várias propostas de uma vez. Ficha do lead ganhou o botão "1
  melhor" (novo padrão, destacado) ao lado de "3 melhores"/"Todos", que continuam disponíveis para quando ele
  quiser comparar opções com o cliente. Título "Modelos para o cliente" vira "Modelo deste site" quando só 1
  está marcado. Página do cliente (`TPL.chooser`) e seu `<title>`/`<h1>` tratam o singular ("1 proposta de
  site" em vez de "1 propostas de site"). Testado localmente: `templates.js` carregado sem erro, `chooser()`
  gerando texto correto para 1 e para 3 modelos, sintaxe dos `<script>` do painel validada, servidor local
  subindo com `DEMO_SEED=1`. Nada em produção muda sozinho: leads já publicados mantêm os modelos que já
  tinham (`l.models` só é definido automaticamente se ainda não existir).

- [x] 30/11 (tarde): ficha do lead simplificada — decisão do Thiago. Removidos da ficha: "Diagnóstico" (teste de
  site), "Modelos para o cliente" (galeria/checkboxes dos 6 modelos) e "Acompanhamento" (etapa, follow-up,
  anotações, "Recusou", botão duplicado de excluir). "Prévia dos sites" virou "Prévia do site": em vez de
  escolher entre modelos, o Thiago carrega o arquivo .html do site pronto (feito com o Claude fora do motor de
  templates) direto na ficha; o servidor guarda esse HTML por lead e `/p/slug/` passa a servir esse arquivo
  direto, sem `TPL.chooser`/`TPL.render` nem manifesto de imagens do Google (lead sem arquivo próprio continua
  no fluxo antigo de modelos, inalterado). "Marca e redes" perdeu o botão "Ler site e redes"/"Ler de novo": a
  ficha já busca sozinha ao abrir o lead (`enrichBrand` roda uma vez, sem exigir clique), puxando Instagram/
  Facebook automaticamente quando a conta do Meta já está conectada. Para não estourar o limite de tamanho do
  `/api/state` (sincronização entre dispositivos) quando vários leads tiverem arquivo próprio, o HTML do site
  fica só no aparelho (localStorage) e em `/api/publish` (por lead); não viaja no snapshot agregado de todos os
  leads. Testado localmente: `server.js` e os 3 `<script>` do painel sem erro de sintaxe, `/api/publish` com
  `siteHtml` servindo o arquivo direto em `/p/slug/` (sem gastar manifesto de imagens), lead sem `siteHtml`
  continua pelo `TPL.chooser`/`TPL.render` de sempre, ficha renderizada via Playwright local confirma ausência
  dos 3 cartões removidos e presença do novo input de arquivo.

## Decisões
- 28/11/2026: etapas 1–3 publicadas no app principal; daqui em diante trabalhar direto em `main` (sem homologação).
- Números 1–3 = modelos antigos (propostas enviadas não mudam). Novos: 4, 5, 6.
- Código dos modelos fica em templates.js (servidor + painel); pastas design-systems/ e rules/ guardam as regras.
- 30/11/2026: padrão passa a ser 1 modelo por lead (foco até finalizar), não mais 3. "3 melhores"/"Todos" seguem
  disponíveis como opção manual, para quando ele quiser comparar com o cliente.
- 30/11/2026 (tarde): a ficha do lead deixa de girar em torno da galeria de 6 modelos. O fluxo principal agora
  é Thiago construir o site com o Claude fora do app e carregar o arquivo .html pronto na ficha, que já gera a
  prévia; a galeria de modelos/ranking (`TPL.rank`, `applicable`, chooser multi-modelo) continua existindo no
  motor para quem ainda não tiver um arquivo próprio, mas não é mais o caminho padrão mostrado na ficha.

- [x] 03/12: "2 modelos grátis" na ficha do lead (branch `modelos-agencia-pinterest`, NÃO publicado, aguardando aprovação visual do Thiago). `layouts/modelos-agencia.js` (carregado em `/engine/layouts/`) gera Dark Agency e Editorial claro sem IA, a partir de `TPL.h.data(lead)` (nada inventado; sem serviços → seção some), com `data-foto`/`data-logo` e `<meta name="prospecta-empresa">`. Botão na ficha ("Prévia do site") adiciona os 2 arquivos em `lead.siteFiles` (máx. 4). Campo opcional do link do Pinterest (`lead.pinterest`): rota `/api/pinterest` lê só título/descrição públicos do pin (oEmbed, sem custo) e ajusta cor/tema por palavras-chave. Pendente: pesquisar referências de Pinterest com a extensão do Chrome (PC desligado) e registrar em `design-systems/segmentos/REFERENCIAS.md`.
