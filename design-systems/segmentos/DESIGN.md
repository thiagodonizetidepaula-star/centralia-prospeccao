# Pizzaria — 6 layouts exclusivos (ids 7–12, layouts/pizzaria.js)

Regra: cada layout parece feito por um designer diferente. Diferença real de HTML, 1ª dobra, navegação, ordem das seções, fotos, tipografia, movimento e estratégia comercial (ver `sig` no registro; o Template Diversity Engine compara).

| id | Layout | 1ª dobra | Navegação | Tipografia | Paleta | Movimento | Comercial |
|---|---|---|---|---|---|---|---|
| 7 | Brasa · Cinematográfico | slideshow tela cheia + título em cartaz | menu em tela cheia | Big Shoulders + Manrope | carvão, brasa #ff7a2f, farinha | GSAP SplitText, pin com clip-path, faixa horizontal | um botão de pedido |
| 8 | Trattoria · Vintage | foto em arco + selo giratório com a nota real | centralizada com ornamento | Abril Fatface + Libre Caslon | verde-garrafa, marfim, tomate, ouro | só CSS: ornamentos desenhados, selo | cardápio em cartão |
| 9 | Forno Express · Delivery | compacta + carrossel com setas | barra de app + categorias fixas | Rubik | branco, tomate, manjericão | microinterações | sacola → mensagem pronta no WhatsApp |
| 10 | Capa · Revista | capa de revista (masthead + chamadas reais) | sumário | Fraunces + Instrument Sans | papel, tinta, vermelho | GSAP: recorte das fotos com scrub | chamadas da capa |
| 11 | Fatia · Tipografia ousada | nome gigante com fotos dentro da linha | linha simples | Bricolage Grotesque + Space Grotesk | mostarda, espresso, tomate | marquee CSS, foto seguindo o cursor | botão circular |
| 12 | Camadas · Imersivo | círculos de fotos que se juntam ao rolar | pontos de capítulo | Gloock + Figtree | massa, tomate, manjericão, forno | GSAP pin/scrub + cor por capítulo | capítulo final "Como pedir" |

Dados: cardápio só de `brand.menu` ({cat, items:[{n,d,p}]}) ou categorias dos serviços confirmados. Sem reels do Instagram. Instagram só com perfil válido.
Sem GSAP (CDN bloqueado ou movimento reduzido) todo conteúdo aparece; animações são acréscimo.

## Demais segmentos (ids 13–72)
Mesmas 9 arquiteturas + 3 novas: **Agenda** (cartão de agendamento na 1ª dobra → mensagem pronta no WhatsApp), **Índice** (coluna fixa com contato + índice de serviços que abre), **Local** (mapa em tela cheia + cartão: endereço, horário de hoje, ligar, rota, WhatsApp).
Cada segmento usa 6 arquiteturas diferentes entre si, com fontes, cores e rótulos próprios (ver `SEG_CATALOG` em layouts/segmentos.js). Entre segmentos a arquitetura pode se repetir com outra pele; o cliente só vê os 6 do seu segmento.
