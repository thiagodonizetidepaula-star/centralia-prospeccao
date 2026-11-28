# Progresso — Premium Website Engine 2.0

## Feito
- [x] Etapa 1 — análise (2026-11-28): reaproveitados templates.js (3 modelos), images.js, segments.js (47 segmentos), meta.js, rotas de prévia.
- [x] Etapa 2 — regras permanentes: CLAUDE.md, rules/copy.md, rules/images.md, design-systems/*/DESIGN.md; registro FAMILIES + TemplateRanker + ContentValidator em templates.js.
- [x] Etapa 3 — 6 famílias (3 novas: Luxury Editorial, Minimalista Premium, Imersivo Interativo), rotas /1…/6, manifesto de imagens 1–6, escolha de modelos no painel (marcar, favoritar, 3 melhores/todos), página do cliente com os modelos marcados, ZIP e prévia com computador/tablet/celular.
- [x] Parte da etapa 4 — textos: removidos slogans, serviços padrão inventados e "Sobre" genérico.

- [x] Engine 3.0 (28/11): registro modular (`register`, metadados, licenças), Template Diversity Engine, painel carrega o motor do servidor (fonte única), 6 layouts exclusivos de pizzaria (7–12), sem reels, Instagram só com perfil válido, sem títulos decorativos. Aprovado pelo Thiago e publicado no main em 28/11 (commit 97f1bb0). Propostas antigas mantêm as fotos (manifesto v6).

## Próximas etapas
- [x] 28/11: 60 layouts exclusivos para 10 segmentos (advocacia, salão+estética+manicure, barbearia, oficina, pet shop+veterinária, restaurante, contabilidade, odontologia, imobiliária, academia), ids 13–72; 3 arquiteturas novas (agenda, índice, local). Publicado direto no main.
- [ ] Próximos segmentos: os 33 restantes do catálogo (usam os modelos 1–6 por enquanto).
- [ ] Editor de cardápio (brand.menu) no painel.
- [ ] 4 — subsegmentos, identidade (fontes por marca), cardápio/catálogo quando houver dados.
- [ ] 5 — biblioteca de animações reutilizável (GSAP opcional, carregada só quando o modelo usa).
- [ ] 6 — editor: textos, seções, ordem, fontes, por modelo.
- [ ] 7 — auditoria automática (Playwright/Lighthouse) com nota 0–10 e bloqueio de envio.
- [ ] 8 — variantes de layout por família até 120 modelos reais (hoje: 6 famílias × 1 variante).

## Decisões
- 28/11/2026: etapas 1–3 publicadas no app principal; daqui em diante trabalhar direto em `main` (sem homologação).
- Números 1–3 = modelos antigos (propostas enviadas não mudam). Novos: 4, 5, 6.
- Código dos modelos fica em templates.js (servidor + painel); pastas design-systems/ e rules/ guardam as regras.
