/* ===== Layouts exclusivos de PIZZARIA (ids 7–12) =====
   Cada layout tem arquitetura própria (HTML, 1ª dobra, navegação, ordem de seções, fotos, tipografia e movimento).
   Regras: design-systems/pizzaria/DESIGN.md · Nada inventado: cardápio só com dados (brand.menu) ou serviços confirmados.
   Bibliotecas: GSAP 3.13 (+ScrollTrigger/SplitText, licença gratuita "Standard No Charge") via jsDelivr; ícones Lucide (ISC) embutidos.
   Sem GSAP (bloqueio de CDN ou movimento reduzido) todo o conteúdo continua visível. */
(function () {
function install(T) {
  const { data, head, tail, img, esc, logoImg, socialRow, hoursList, stars, fmtRating, ribbon } = T.h;

  /* ---------- peças comuns ---------- */
  const IC = {
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', minus: '<path d="M5 12h14"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  const ic = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
  const GSV = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/';
  const gsapHead = (plugins) => `<script src="${GSV}gsap.min.js"></script>${plugins.map(p => `<script src="${GSV}${p}.min.js"></script>`).join('')}<script>if(window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('gs')</script>`;
  const withHead = (html, extra) => html.replace('</head>', extra + '</head>');
  const digits = lead => String(lead.wa || '').replace(/\D/g, '');
  const waLink = (lead, d, text) => digits(lead) ? `https://wa.me/${digits(lead)}?text=${encodeURIComponent(text)}` : d.wa;
  const price = p => (p || p === 0) && !isNaN(+p) ? 'R$ ' + (+p).toFixed(2).replace('.', ',') : '';
  // Cardápio: só dados reais (brand.menu = [{cat, items:[{n, d, p}]}]); sem isso, as categorias vêm dos serviços confirmados
  function menuOf(lead, d) {
    const m = (lead.brand || {}).menu;
    if (Array.isArray(m) && m.length) return m.filter(c => c && c.cat).map(c => ({ cat: String(c.cat), items: (c.items || []).filter(i => i && i.n).slice(0, 14) }));
    return d.services.map(([t]) => ({ cat: t, items: [] }));
  }
  const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ratingLine = d => d.rating && d.count ? `Nota ${fmtRating(d.rating)} no Google, em ${d.count} avaliações` : '';
  const mapFrame = (d, cls = '') => `<iframe class="${cls}" src="${esc(d.map)}" loading="lazy" title="Mapa de ${esc(d.name)}" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  const BASE_SEG = ['pizzaria'];
  // título gigante proporcional ao nome (nomes longos não estouram a primeira dobra)
  const fit = (d, max, k) => `clamp(40px,min(${max}vw,${(k / Math.max(8, String(d.name).length)).toFixed(2)}vw),${Math.round(max * 15)}px)`;
  // barra fixa sempre abaixo da faixa da prévia
  const belowRibbon = sel => `<script>(function(){var r=document.getElementById('top'),n=document.querySelector('${sel}');if(!r||!n||r===n)return;var g=parseFloat(getComputedStyle(n).top)||0;function f(){n.style.top=Math.max(g,r.getBoundingClientRect().bottom+g)+'px'}f();addEventListener('scroll',f,{passive:true});addEventListener('resize',f)})()</script>`;
  const LIC = 'Fontes Google Fonts (OFL); GSAP 3.13 gratuito; ícones Lucide (ISC); fotos conforme manifesto (créditos no rodapé)';

  /* =====================================================================
     7 · BRASA — Cinematic Experience
     Cena de cinema: slideshow em crossfade na capa, foto que cresce até ocupar a tela (pin), faixa horizontal
     presa ao scroll e encerramento em "créditos". Menu em tela cheia.
     ===================================================================== */
  function brasa(lead, S) {
    const d = data(lead, S.id), p = d.photos, menu = menuOf(lead, d);
    const slides = p.slice(0, 3), frame = p[3], strip = p.slice(4, 9);
    const css = `:root{--smoke:#1d1611;--coal:#120d0a;--ember:#ff7a2f;--crust:#e9b872;--flour:#f4ece0;--mut:#b9aa98}
body{background:var(--coal);color:var(--flour);font:17px/1.6 'Manrope',system-ui,sans-serif}
h1,h2{font-family:'Big Shoulders Display',Impact,sans-serif;font-weight:900;line-height:.86;letter-spacing:-.01em;margin:0}
.top{position:fixed;top:0;left:0;right:0;z-index:40;display:flex;justify-content:space-between;align-items:center;padding:20px clamp(18px,4vw,48px);mix-blend-mode:difference;color:#fff}
.top a{text-decoration:none}.nm{display:flex;align-items:center;gap:10px;font:800 15px 'Manrope';letter-spacing:.02em}.top .r{display:flex;gap:18px;align-items:center}
.mbtn{background:none;border:0;color:inherit;cursor:pointer;display:flex;align-items:center;gap:8px;font:700 14px 'Manrope';padding:8px}
.ov{position:fixed;inset:0;z-index:60;background:var(--smoke);display:flex;flex-direction:column;justify-content:center;padding:0 clamp(24px,8vw,120px);clip-path:inset(0 0 100% 0);transition:clip-path .7s cubic-bezier(.77,0,.18,1);visibility:hidden}
.ov.on{clip-path:inset(0);visibility:visible}.ov a{font:900 clamp(48px,9vw,120px)/1 'Big Shoulders Display';text-decoration:none;color:var(--flour);display:block;padding:6px 0;transition:color .3s}.ov a:hover{color:var(--ember)}
.ov .x{position:absolute;top:22px;right:clamp(18px,4vw,48px)}
.hero{position:relative;height:100svh;min-height:620px;overflow:hidden}
.sl{position:absolute;inset:0;opacity:0;animation:xf 18s infinite}.sl img{width:100%;height:100%;object-fit:cover;animation:kb 18s infinite}
.sl:nth-child(1){animation-delay:0s}.sl:nth-child(1) img{animation-delay:0s}.sl:nth-child(2){animation-delay:6s}.sl:nth-child(2) img{animation-delay:6s}.sl:nth-child(3){animation-delay:12s}.sl:nth-child(3) img{animation-delay:12s}
.sl:only-child{opacity:1;animation:none}
@keyframes xf{0%{opacity:0}5%,33%{opacity:1}39%,100%{opacity:0}}@keyframes kb{0%{transform:scale(1.12)}40%{transform:scale(1)}100%{transform:scale(1)}}
.hero::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 70% 110%,color-mix(in srgb,var(--ember) 38%,transparent),transparent 55%),linear-gradient(180deg,color-mix(in srgb,var(--coal) 55%,transparent),transparent 35%,color-mix(in srgb,var(--coal) 92%,transparent))}
.cap{position:absolute;z-index:2;left:clamp(18px,4vw,48px);right:clamp(18px,4vw,48px);bottom:clamp(28px,7vh,72px)}
.cap h1{font-size:${fit(d,15,240)};text-transform:uppercase;color:var(--flour)}
.cap p{max-width:34em;color:#e7dccd;margin:18px 0 26px;font-size:18px}
.btn{display:inline-flex;align-items:center;gap:10px;min-height:54px;padding:0 28px;border-radius:999px;background:var(--ember);color:#1a0f08;font:800 15px 'Manrope';text-decoration:none;transition:transform .25s cubic-bezier(.23,1,.32,1),background .3s}.btn:active{transform:scale(.97)}.btn:hover{background:var(--crust)}
.ghost{background:transparent;color:var(--flour);box-shadow:inset 0 0 0 1px rgba(244,236,224,.4)}.ghost:hover{background:rgba(244,236,224,.1)}
.scene{position:relative;height:100svh;display:grid;place-items:center;overflow:hidden}
.frame{position:absolute;inset:0;overflow:hidden}.frame img{width:100%;height:100%;object-fit:cover}
.frame::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(18,13,10,.8),rgba(18,13,10,.15))}
.say{position:relative;z-index:2;max-width:860px;padding:0 24px;text-align:center;font:600 clamp(24px,3.2vw,40px)/1.3 'Manrope';letter-spacing:-.01em;text-wrap:balance}
.strip{padding:110px 0 80px}.strip h2{font-size:clamp(54px,9vw,140px);padding:0 clamp(18px,4vw,48px);text-transform:uppercase;color:var(--crust)}
.track{display:flex;gap:22px;padding:40px clamp(18px,4vw,48px) 10px;overflow-x:auto;scrollbar-width:none}.track::-webkit-scrollbar{display:none}
.shot{flex:none;width:clamp(260px,34vw,520px);margin:0}.shot img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:4px}
.shot figcaption{margin-top:12px;font:900 clamp(24px,2.6vw,36px) 'Big Shoulders Display';text-transform:uppercase}
.credits{padding:140px 24px 150px;text-align:center;background:linear-gradient(180deg,var(--coal),var(--smoke))}
.credits h2{font-size:clamp(56px,10vw,150px);text-transform:uppercase}.credits dl{max-width:620px;margin:56px auto 0;display:grid;gap:30px}
.credits dt{color:var(--mut);font-size:14px;margin-bottom:4px}.credits dd{margin:0;font-size:clamp(19px,2vw,24px);font-weight:600}
.credits .hrs{list-style:none;padding:0;margin:0}.credits .hrs li{display:flex;justify-content:center;gap:12px}.credits .hrs span{color:var(--mut);text-transform:capitalize}
.credits .soc{justify-content:center;margin-top:10px}.mapl{color:var(--crust)}
footer{padding:30px 24px 110px;text-align:center;color:var(--mut);font-size:14px;background:var(--smoke)}
.gs .cap h1,.gs .cap p,.gs .cap .acts{visibility:hidden}
@media(max-width:760px){.nm span{max-width:34vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.top .ped{font-size:13px;max-width:44vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.say{font-size:22px}}
@media(prefers-reduced-motion:reduce){.sl{animation:none;opacity:0}.sl:first-child{opacity:1}.sl img{animation:none}.ov{transition:none}}`;
    const js = `<script>(function(){var b=document.querySelector('.mbtn'),o=document.querySelector('.ov');function t(v){o.classList.toggle('on',v);b.setAttribute('aria-expanded',v);if(v)o.querySelector('a').focus()}b.addEventListener('click',function(){t(true)});o.querySelector('.x').addEventListener('click',function(){t(false)});o.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){t(false)})});addEventListener('keydown',function(e){if(e.key==='Escape')t(false)});
if(!window.gsap||!document.documentElement.classList.contains('gs'))return;gsap.registerPlugin(ScrollTrigger,SplitText);
var tl=gsap.timeline({defaults:{ease:'power3.out'}});var sp=new SplitText('.cap h1',{type:'chars'});gsap.set(['.cap h1','.cap p','.cap .acts'],{visibility:'visible'});
tl.from(sp.chars,{yPercent:110,opacity:0,duration:1.1,stagger:.035}).from('.cap p',{y:24,opacity:0,duration:.8},'-=.6').from('.cap .acts',{y:20,opacity:0,duration:.7},'-=.5');
var mm=gsap.matchMedia();mm.add('(min-width:761px)',function(){
gsap.fromTo('.frame',{clipPath:'inset(22% 26% 22% 26% round 18px)'},{clipPath:'inset(0% 0% 0% 0% round 0px)',ease:'none',scrollTrigger:{trigger:'.scene',start:'top top',end:'+=120%',scrub:true,pin:true}});
gsap.from('.say',{opacity:0,y:40,scrollTrigger:{trigger:'.scene',start:'top 30%',end:'top -40%',scrub:true}});
var tr=document.querySelector('.track');if(tr&&tr.scrollWidth>innerWidth){tr.style.overflow='visible';gsap.to(tr,{x:function(){return -(tr.scrollWidth-innerWidth)},ease:'none',scrollTrigger:{trigger:'.strip',start:'top top',end:function(){return '+='+(tr.scrollWidth-innerWidth)},scrub:1,pin:true,invalidateOnRefresh:true}})}});
addEventListener('load',function(){ScrollTrigger.refresh()})})()</script>`;
    const links = [menu.length ? ['#cardapio', S.L.menu] : null, ['#onde', 'Onde estamos'], [d.wa, d.cta]].filter(Boolean);
    return withHead(head(d, S.title || 'Brasa', S.q || 'family=Big+Shoulders+Display:wght@800;900&family=Manrope:wght@500;600;700;800', skin(css, S)), gsapHead(['ScrollTrigger', 'SplitText'])) + `<body>${ribbon(d, S.id)}
<header class="top"><a class="nm" href="#top">${logoImg(d, 30)}<span>${esc(d.name)}</span></a><div class="r"><a class="ped" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a><button class="mbtn" aria-expanded="false" aria-controls="ov">${ic('menu')}<span>Menu</span></button></div></header>
<nav class="ov" id="ov" aria-label="Menu"><button class="mbtn x" aria-label="Fechar menu">${ic('x', 26)}</button>${links.map(([h, t]) => `<a href="${esc(h)}"${/^http/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a>`).join('')}</nav>
<header class="hero">${slides.map((s, i) => `<div class="sl">${img(s, d.name, '', i === 0)}</div>`).join('')}
<div class="cap"><h1>${esc(d.name)}</h1><p>${esc(d.hero)}. ${esc(d.sub)}</p><div class="acts"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></div></header>
${frame ? `<section class="scene"><div class="frame">${img(frame, d.name)}</div><p class="say">${esc(d.about)}</p></section>` : ''}
${strip.length ? `<section class="strip" id="cardapio"><h2>${menu.length ? esc(S.L.menu) : esc(d.city)}</h2><div class="track">${strip.map((s, i) => `<figure class="shot">${img(s, menu[i] ? menu[i].cat : d.name)}${menu[i] ? `<figcaption>${esc(menu[i].cat)}</figcaption>` : ''}</figure>`).join('')}</div></section>` : ''}
<section class="credits" id="onde"><h2>${esc(d.name)}</h2><dl>
${d.address ? `<div><dt>Endereço</dt><dd>${esc(d.address)}<br><a class="mapl" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener">Abrir no mapa</a></dd></div>` : ''}
${d.hours.length ? `<div><dt>Horários</dt><dd>${hoursList(d)}</dd></div>` : ''}
${d.phone ? `<div><dt>Telefone</dt><dd><a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a></dd></div>` : ''}
${ratingLine(d) ? `<div><dt>Google</dt><dd>${ratingLine(d)}</dd></div>` : ''}
${d.socials.length ? `<div><dt>Redes</dt><dd>${socialRow(d)}</dd></div>` : ''}</dl>
<p style="margin-top:50px"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></p></section>
<footer>© ${d.year} ${esc(d.name)}</footer>${js}${belowRibbon('.top')}` + tail(d);
  }

  /* =====================================================================
     8 · TRATTORIA — Vintage Luxury (italiano clássico)
     Simetria clássica, foto em arco, selo giratório com a nota real, faixa de toalha xadrez, cardápio em cartão
     com pontilhado, polaroides. Movimento só em CSS: ornamentos que se desenham e o selo que gira devagar.
     ===================================================================== */
  function trattoria(lead, S) {
    const d = data(lead, S.id), p = d.photos, menu = menuOf(lead, d), rv = d.reviews.slice(0, 2);
    const orn = `<svg class="orn" viewBox="0 0 240 24" aria-hidden="true"><path pathLength="1" d="M2 12h86M152 12h86M100 12c6-10 14-10 20 0s14 10 20 0M120 4v16"/></svg>`;
    const seal = ratingLine(d) ? `<a class="seal" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener" aria-label="${esc(ratingLine(d))}"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="c" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"/></defs><text><textPath href="#c">avaliações no Google · ${d.count} avaliações · nota ${fmtRating(d.rating)} ·</textPath></text></svg><b>${fmtRating(d.rating)}</b></a>` : '';
    const css = `:root{--bottle:#173a2a;--ivory:#f3ecdc;--paper:#fbf6ea;--tomato:#a8281f;--gold:#b48a2c;--ink:#2a231b;--mut:#6d6253;--band:repeating-conic-gradient(var(--tomato) 0 25%,var(--paper) 0 50%) 0 0/46px 46px}
body{background:var(--ivory);color:var(--ink);font:18px/1.75 'Libre Caslon Text',Georgia,serif}
h1,h2,h3{font-family:'Abril Fatface',Georgia,serif;font-weight:400;line-height:1.05;margin:0}
.w{max-width:1120px;margin:auto;padding:0 24px}
.mast{text-align:center;padding:38px 0 20px}.mast h1{font-size:clamp(46px,8vw,104px);color:var(--bottle)}
.mast .k{font-style:italic;color:var(--mut);margin-top:6px}
.links{display:flex;justify-content:center;flex-wrap:wrap;gap:4px 26px;margin-top:20px;font:italic 17px 'Libre Caslon Text'}.links a{text-decoration:none;color:var(--tomato)}.links a:hover{text-decoration:underline}
.orn{display:block;width:min(240px,60vw);height:24px;margin:16px auto;fill:none;stroke:var(--gold);stroke-width:1.3}
.orn path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 2.2s cubic-bezier(.65,0,.35,1)}.orn.in path{stroke-dashoffset:0}
.hero{display:grid;grid-template-columns:1fr minmax(280px,440px) 1fr;gap:40px;align-items:center;padding:30px 0 70px}
.arch{border-radius:999px 999px 6px 6px;overflow:hidden;border:6px solid var(--paper);box-shadow:0 0 0 1px var(--gold)}.arch img{width:100%;aspect-ratio:3/4;object-fit:cover}
.side{font-size:19px;text-align:right;font-style:italic;color:var(--mut)}.side+div+.side{text-align:left}
.side .cta{display:inline-block;margin-top:18px;font:400 18px 'Abril Fatface';letter-spacing:.02em;color:var(--paper);background:var(--tomato);padding:14px 24px;text-decoration:none;font-style:normal}
.seal{position:relative;display:inline-grid;place-items:center;width:170px;height:170px;color:var(--bottle);text-decoration:none}
.seal svg{position:absolute;inset:0;width:100%;height:100%;animation:spin 40s linear infinite;font:italic 15px 'Libre Caslon Text';fill:var(--bottle)}
.seal b{font:400 46px 'Abril Fatface'}@keyframes spin{to{transform:rotate(360deg)}}
.cloth{height:46px;background:var(--band);opacity:.9}
.carta{background:var(--paper);margin:80px auto;max-width:760px;padding:56px clamp(22px,6vw,70px);outline:1px solid var(--gold);outline-offset:-14px;box-shadow:0 1px 0 var(--gold)}
.carta h2{text-align:center;font-size:clamp(36px,5vw,54px);color:var(--bottle)}
.cat{margin-top:38px}.cat h3{text-align:center;font-size:26px;color:var(--tomato);margin-bottom:14px}
.it{display:flex;align-items:baseline;gap:10px;margin:10px 0}.it b{font-weight:700}.it i{flex:1;border-bottom:1px dotted var(--mut);transform:translateY(-5px)}.it small{display:block;color:var(--mut);font-size:15px;font-style:italic}
.cats{list-style:none;padding:0;margin:26px 0 0;text-align:center;font-size:22px;line-height:2}
.pol{display:flex;justify-content:center;gap:clamp(12px,3vw,34px);flex-wrap:wrap;padding:30px 0 90px}
.pol figure{margin:0;background:#fff;padding:12px 12px 46px;box-shadow:0 14px 30px -16px rgba(42,35,27,.45);transition:transform .5s cubic-bezier(.22,.61,.36,1);width:clamp(200px,24vw,280px)}
.pol figure:nth-child(1){transform:rotate(-4deg)}.pol figure:nth-child(2){transform:rotate(2deg) translateY(18px)}.pol figure:nth-child(3){transform:rotate(-1.5deg)}.pol figure:nth-child(4){transform:rotate(3.5deg) translateY(10px)}
.pol figure:hover{transform:rotate(0) translateY(-6px)}.pol img{width:100%;aspect-ratio:1;object-fit:cover}
.story{max-width:680px;margin:auto;text-align:center;padding:20px 24px 80px}.story p::first-letter{font:400 64px/0.8 'Abril Fatface';color:var(--tomato);float:left;margin:8px 10px 0 0}.story p{text-align:left}
.quotes{background:var(--bottle);color:var(--ivory);padding:90px 24px;text-align:center}.quotes blockquote{font:italic 400 clamp(22px,2.6vw,30px)/1.5 'Libre Caslon Text';max-width:760px;margin:0 auto 10px}.quotes cite{font-style:normal;color:#c9bfa6;font-size:16px}.quotes .q+.q{margin-top:46px}.quotes .st{color:var(--gold);letter-spacing:3px}
.visit{display:grid;grid-template-columns:1fr 1.2fr;gap:50px;padding:90px 0}.visit h2{font-size:40px;color:var(--bottle)}
.hrs{list-style:none;padding:0;margin:20px 0}.hrs li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dotted var(--mut);padding:8px 0}.hrs span{text-transform:capitalize;font-style:italic}
.visit iframe{width:100%;height:100%;min-height:380px;border:0;filter:sepia(.55) saturate(.8);outline:1px solid var(--gold);outline-offset:8px}
footer{text-align:center;padding:30px 24px 110px;color:var(--mut);font-style:italic}
@media(max-width:860px){.hero{grid-template-columns:1fr;text-align:center}.side,.side+div+.side{text-align:center}.visit{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.seal svg{animation:none}.orn path{transition:none;stroke-dashoffset:0}}`;
    const js = `<script>(function(){var o=document.querySelectorAll('.orn');if(!('IntersectionObserver' in window)){o.forEach(function(e){e.classList.add('in')});return}var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.6});o.forEach(function(e){io.observe(e)})})()</script>`;
    const hasItems = menu.some(c => c.items.length);
    return head(d, S.title || 'Trattoria', S.q || 'family=Abril+Fatface&family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400', skin(css, S)) + `<body>${ribbon(d, S.id)}
<header class="mast w"><div style="display:flex;justify-content:center">${logoImg(d, 56)}</div><h1>${esc(d.name)}</h1><div class="k">${esc(d.category || S.L.cat)} em ${esc(d.city)}</div>${orn}
<nav class="links" aria-label="Seções">${menu.length ? `<a href="#carta">${esc(S.L.menu)}</a>` : ''}<a href="#casa">${esc(S.L.house)}</a><a href="#visita">${esc(S.L.visit)}</a><a href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></nav></header>
<section class="w hero"><div class="side">${esc(d.hero)}.<br><a class="cta" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div><div>${p[0] ? `<div class="arch">${img(p[0], d.name, '', true)}</div>` : ''}</div><div class="side">${seal}</div></section>
<div class="cloth" aria-hidden="true"></div>
${menu.length ? `<section class="w"><div class="carta" id="carta"><h2>${esc(S.L.menu)}</h2>${orn}${hasItems ? menu.map(c => `<div class="cat"><h3>${esc(c.cat)}</h3>${c.items.map(i => `<div><div class="it"><b>${esc(i.n)}</b><i></i><span>${price(i.p)}</span></div>${i.d ? `<small>${esc(i.d)}</small>` : ''}</div>`).join('')}</div>`).join('') : `<ul class="cats">${menu.map(c => `<li>${esc(c.cat)}</li>`).join('')}</ul>`}</div></section>` : ''}
${p.length > 1 ? `<div class="pol">${p.slice(1, 5).map(s => `<figure>${img(s, d.name)}</figure>`).join('')}</div>` : ''}
<section class="story" id="casa">${orn}<p>${esc(d.about)}</p></section>
${rv.length ? `<section class="quotes">${rv.map(r => `<div class="q"><div class="st">${stars(r.rating)}</div><blockquote>“${esc(r.text)}”</blockquote><cite>${esc(r.author || 'Cliente')}, no Google</cite></div>`).join('')}</section>` : ''}
<section class="w visit" id="visita"><div><h2>${esc(S.L.visit)}</h2><p>${esc(d.address)}${d.phone ? `<br><a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a>` : ''}</p>${hoursList(d)}${socialRow(d)}</div><div>${mapFrame(d)}</div></section>
<footer>${orn}${esc(d.name)} · ${d.year}</footer>${js}` + tail(d);
  }

  /* =====================================================================
     9 · FORNO EXPRESS — Modern Commerce (delivery)
     Cabeçalho de app, carrossel com setas, categorias fixas com destaque da seção atual, itens com "Adicionar",
     sacola que monta a mensagem do pedido no WhatsApp. Sem GSAP: só microinterações.
     ===================================================================== */
  function delivery(lead, S) {
    const d = data(lead, S.id), p = d.photos, menu = menuOf(lead, d), wa = digits(lead);
    const css = `:root{--red:#d62f1f;--red2:#b8261a;--basil:#1f7a3a;--ink:#24201d;--mut:#6f6862;--bg:#ffffff;--soft:#f6f3ef;--line:#ebe6e0}
body{background:var(--bg);color:var(--ink);font:16px/1.55 'Rubik',system-ui,sans-serif}
h1,h2,h3{font-weight:700;letter-spacing:-.015em;line-height:1.1;margin:0}
.w{max-width:1180px;margin:auto;padding:0 20px}
.bar{position:sticky;top:0;z-index:40;background:rgba(255,255,255,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.bar .w{display:flex;align-items:center;gap:12px;height:66px}.bar .nm{display:flex;align-items:center;gap:10px;font-weight:700;text-decoration:none;flex:1;min-width:0}.bar .nm span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cartb{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:12px;border:0;background:var(--red);color:#fff;font:600 15px 'Rubik';cursor:pointer}.cartb[data-n="0"] .n{display:none}.cartb .n{background:#fff;color:var(--red);border-radius:999px;min-width:22px;height:22px;display:grid;place-items:center;font-size:13px}
.hero{display:grid;grid-template-columns:1fr 1.1fr;gap:32px;align-items:center;padding:34px 0 26px}
.hero h1{font-size:clamp(34px,4.6vw,58px)}.hero p{color:var(--mut);font-size:18px;margin:14px 0 22px}
.acts{display:flex;gap:10px;flex-wrap:wrap}.b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 22px;border-radius:12px;font:600 16px 'Rubik';text-decoration:none;border:0;cursor:pointer;transition:transform .15s}.b:active{transform:scale(.97)}
.b.p{background:var(--red);color:#fff}.b.p:hover{background:var(--red2)}.b.o{background:var(--soft);color:var(--ink)}
.facts{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:22px;color:var(--mut);font-size:15px}.facts span{display:inline-flex;align-items:center;gap:6px}
.car{position:relative}.car .vp{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;border-radius:20px;scrollbar-width:none}.car .vp::-webkit-scrollbar{display:none}
.car .sl{flex:0 0 100%;scroll-snap-align:start}.car img{width:100%;aspect-ratio:4/3;object-fit:cover}
.car .nav{position:absolute;bottom:14px;right:14px;display:flex;gap:8px}.car button{width:44px;height:44px;border-radius:12px;border:0;background:rgba(255,255,255,.92);color:var(--ink);display:grid;place-items:center;cursor:pointer}
.dots{position:absolute;left:16px;bottom:24px;display:flex;gap:6px}.dots i{width:8px;height:8px;border-radius:99px;background:rgba(255,255,255,.55);transition:width .3s}.dots i.on{width:22px;background:#fff}
.chips{position:sticky;top:66px;z-index:30;background:#fff;border-bottom:1px solid var(--line)}.chips .w{display:flex;gap:8px;overflow-x:auto;padding:10px 20px;scrollbar-width:none}.chips .w::-webkit-scrollbar{display:none}
.chips a{flex:none;padding:9px 16px;border-radius:999px;background:var(--soft);text-decoration:none;font-weight:500;font-size:15px;transition:background .2s,color .2s}.chips a.on{background:var(--ink);color:#fff}
.sec{padding:34px 0 10px;scroll-margin-top:130px}.sec h2{font-size:26px;margin-bottom:14px}
.items{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:12px}
.item{display:flex;gap:14px;align-items:center;justify-content:space-between;padding:16px;border:1px solid var(--line);border-radius:16px}
.item h3{font-size:17px}.item p{margin:4px 0 0;color:var(--mut);font-size:14px}.item b{display:block;margin-top:8px;color:var(--basil)}
.add{flex:none;width:44px;height:44px;border-radius:12px;border:0;background:var(--soft);color:var(--red);display:grid;place-items:center;cursor:pointer;transition:background .2s,transform .15s}.add:hover{background:#ffe9e5}.add:active{transform:scale(.9)}
.catcta{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:18px;border-radius:16px;background:var(--soft)}
.info{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px;padding:40px 0}.info>div{padding:20px;border-radius:16px;background:var(--soft)}.info h3{font-size:16px;display:flex;gap:8px;align-items:center;margin-bottom:10px}
.hrs{list-style:none;padding:0;margin:0}.hrs li{display:flex;justify-content:space-between;gap:10px;padding:4px 0}.hrs span{text-transform:capitalize;color:var(--mut)}
.mapw iframe{width:100%;height:300px;border:0;border-radius:16px}
.cart{position:fixed;left:50%;bottom:16px;transform:translate(-50%,140%);z-index:55;width:min(560px,calc(100% - 24px));background:var(--ink);color:#fff;border-radius:18px;padding:16px;box-shadow:0 20px 50px -20px rgba(0,0,0,.5);transition:transform .45s cubic-bezier(.23,1,.32,1)}
.cart.on{transform:translate(-50%,0)}.cart ul{list-style:none;padding:0;margin:0 0 12px;max-height:34vh;overflow:auto}.cart li{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.12)}
.cart .q{display:flex;gap:6px;align-items:center}.cart .q button{width:30px;height:30px;border-radius:8px;border:0;background:rgba(255,255,255,.14);color:#fff;display:grid;place-items:center;cursor:pointer}
.cart .send{width:100%;background:#22a85a;color:#fff}.has-cart .fab{display:none}
footer{padding:20px 20px 120px;text-align:center;color:var(--mut);font-size:14px}
@media(max-width:820px){.hero{grid-template-columns:1fr}.car{order:-1}}`;
    const items = menu.flatMap((c, ci) => c.items.map((it, ii) => ({ k: ci + '-' + ii, n: it.n, p: +it.p || 0 })));
    const js = `<script>(function(){
var car=document.querySelector('.car');if(car){var vp=car.querySelector('.vp'),n=vp.children.length,ds=car.querySelectorAll('.dots i'),cur=0,auto;
function go(i){cur=(i+n)%n;vp.scrollTo({left:vp.clientWidth*cur,behavior:'smooth'})}
car.querySelector('.pv').onclick=function(){go(cur-1);stop()};car.querySelector('.nx').onclick=function(){go(cur+1);stop()};
vp.addEventListener('scroll',function(){cur=Math.round(vp.scrollLeft/vp.clientWidth);ds.forEach(function(d,i){d.classList.toggle('on',i===cur)})},{passive:true});
function stop(){clearInterval(auto)}if(n>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){auto=setInterval(function(){go(cur+1)},5200);car.addEventListener('pointerenter',stop)}}
var chips=[].slice.call(document.querySelectorAll('.chips a'));if('IntersectionObserver' in window&&chips.length){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){chips.forEach(function(c){var on=c.getAttribute('href')==='#'+e.target.id;c.classList.toggle('on',on);if(on)c.scrollIntoView({block:'nearest',inline:'center'})})}})},{rootMargin:'-140px 0px -60% 0px'});document.querySelectorAll('.sec').forEach(function(s){io.observe(s)})}
var ITEMS=${JSON.stringify(items)},cart={},wa=${JSON.stringify(wa)},nome=${JSON.stringify(lead.name)};
var box=document.querySelector('.cart'),list=box.querySelector('ul'),tot=box.querySelector('.tot'),cb=document.querySelector('.cartb');
function money(v){return 'R$ '+v.toFixed(2).replace('.',',')}
function draw(){var keys=Object.keys(cart).filter(function(k){return cart[k]>0}),q=0,t=0;list.innerHTML='';keys.forEach(function(k){var it=ITEMS.filter(function(x){return x.k===k})[0]||{n:k,p:0};q+=cart[k];t+=it.p*cart[k];var li=document.createElement('li');li.innerHTML='<span>'+cart[k]+'x '+it.n.replace(/</g,'&lt;')+'</span><span class="q"><button aria-label="Tirar um" data-m="'+k+'">−</button><button aria-label="Pôr mais um" data-p="'+k+'">+</button></span>';list.appendChild(li)});
cb.dataset.n=q;cb.querySelector('.n').textContent=q;tot.textContent=t?money(t):'';box.classList.toggle('on',q>0);document.body.classList.toggle('has-cart',q>0)}
document.addEventListener('click',function(e){var a=e.target.closest('[data-add]');if(a){cart[a.dataset.add]=(cart[a.dataset.add]||0)+1;draw()}var m=e.target.closest('[data-m]');if(m){cart[m.dataset.m]--;draw()}var pl=e.target.closest('[data-p]');if(pl){cart[pl.dataset.p]++;draw()}});
cb.addEventListener('click',function(){if(+cb.dataset.n)box.classList.toggle('on');else document.querySelector('#cardapio').scrollIntoView({behavior:'smooth'})});
box.querySelector('.send').addEventListener('click',function(){var lines=Object.keys(cart).filter(function(k){return cart[k]>0}).map(function(k){var it=ITEMS.filter(function(x){return x.k===k})[0]||{n:k};return '• '+cart[k]+'x '+it.n});var msg='Olá, '+nome+'! Quero fazer um pedido:\\n'+lines.join('\\n')+(tot.textContent?'\\nTotal aproximado: '+tot.textContent:'');var u=wa?'https://wa.me/'+wa+'?text='+encodeURIComponent(msg):null;if(u)window.open(u,'_blank','noopener')});
draw()})()</script>`;
    const facts = [d.address ? `<span>${ic('pin', 16)}${esc(d.address.split(' · ')[0])}</span>` : '', d.hours[0] ? `<span>${ic('clock', 16)}${esc(d.hours[0])}</span>` : '', ratingLine(d) ? `<span>${stars(d.rating)} ${esc(ratingLine(d))}</span>` : ''].join('');
    return head(d, S.title || 'Forno Express', S.q || 'family=Rubik:wght@400;500;600;700', skin(css, S)) + `<body>${ribbon(d, S.id)}
<header class="bar"><div class="w"><a class="nm" href="#top">${logoImg(d, 34)}<span>${esc(d.name)}</span></a><button class="cartb" data-n="0" aria-label="Sacola">${ic('bag', 18)}<span>Sacola</span><span class="n">0</span></button></div></header>
<section class="w hero"><div><h1>${esc(d.name)}</h1><p>${esc(d.hero)}. ${esc(d.sub)}</p><div class="acts"><a class="b p" href="#cardapio">${menu.length ? 'Ver ' + esc(S.L.menu.toLowerCase()) : esc(d.cta)}</a>${d.phone ? `<a class="b o" href="tel:${esc(d.phone.replace(/\D/g, ''))}">${ic('phone', 18)}Ligar</a>` : ''}</div><div class="facts">${facts}</div></div>
${p.length ? `<div class="car" aria-roledescription="carrossel"><div class="vp">${p.slice(0, 5).map((s, i) => `<div class="sl">${img(s, d.name, '', i === 0)}</div>`).join('')}</div>${p.length > 1 ? `<div class="dots">${p.slice(0, 5).map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div><div class="nav"><button class="pv" aria-label="Foto anterior">${ic('left')}</button><button class="nx" aria-label="Próxima foto">${ic('right')}</button></div>` : ''}</div>` : ''}</section>
${menu.length ? `<nav class="chips" aria-label="Categorias"><div class="w">${menu.map(c => `<a href="#c-${slug(c.cat)}">${esc(c.cat)}</a>`).join('')}</div></nav>
<main class="w" id="cardapio">${menu.map((c, ci) => `<section class="sec" id="c-${slug(c.cat)}"><h2>${esc(c.cat)}</h2>${c.items.length ? `<div class="items">${c.items.map((it, ii) => `<div class="item"><div><h3>${esc(it.n)}</h3>${it.d ? `<p>${esc(it.d)}</p>` : ''}${price(it.p) ? `<b>${price(it.p)}</b>` : ''}</div><button class="add" data-add="${ci}-${ii}" aria-label="Adicionar ${esc(it.n)}">${ic('plus')}</button></div>`).join('')}</div>` : `<div class="catcta"><span>${esc(S.L.askShort)} ${esc(c.cat.toLowerCase())}</span><a class="b p" href="${esc(waLink(lead, d, S.L.ask + ' ' + c.cat + '?'))}" target="_blank" rel="noopener">Perguntar</a></div>`}</section>`).join('')}</main>` : ''}
<section class="w info" id="onde">${d.hours.length ? `<div><h3>${ic('clock', 18)}Horários</h3>${hoursList(d)}</div>` : ''}<div><h3>${ic('pin', 18)}Endereço</h3><p style="margin:0">${esc(d.address || d.city)}</p>${d.phone ? `<p><a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a></p>` : ''}${socialRow(d)}</div><div class="mapw">${mapFrame(d)}</div></section>
<div class="cart" role="region" aria-label="Seu pedido"><ul></ul><div style="display:flex;justify-content:space-between;margin-bottom:10px"><span>Total aproximado</span><b class="tot"></b></div><button class="b send">Enviar pedido pelo WhatsApp</button></div>
<footer>© ${d.year} ${esc(d.name)}</footer>${js}` + tail(d);
  }

  /* =====================================================================
     10 · CAPA — Magazine Editorial
     A primeira dobra é a capa de uma revista (masthead gigante sobre a foto, chamadas só com dados reais),
     depois um "sumário" e a matéria em colunas com revelação das fotos por recorte ligada ao scroll.
     ===================================================================== */
  function revista(lead, S) {
    const d = data(lead, S.id), p = d.photos, menu = menuOf(lead, d), rv = d.reviews[0];
    const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const ed = `${months[new Date().getMonth()]} de ${d.year}`;
    const lines = [ratingLine(d), d.hours[0] ? `Horário: ${d.hours[0]}` : '', d.address ? d.address.split(' · ')[0] : ''].filter(Boolean);
    const css = `:root{--paper:#fdfcf9;--ink:#191714;--red:#e0241b;--mut:#6b655d;--rule:#d8d2c8}
body{background:var(--paper);color:var(--ink);font:17px/1.7 'Instrument Sans',system-ui,sans-serif}
h1,h2,h3{font-family:'Fraunces',Georgia,serif;font-optical-sizing:auto;margin:0;line-height:.95}
.cover{position:relative;height:100svh;min-height:640px;overflow:hidden;background:#2a2622;color:#fff}
.cover>.ph{position:absolute;inset:0}.cover>.ph img{width:100%;height:100%;object-fit:cover}
.cover::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35),transparent 30%,transparent 60%,rgba(0,0,0,.55))}
.mh{position:absolute;z-index:2;top:3vh;left:0;right:0;text-align:center;padding:0 2vw}
.mh h1{font-size:${fit(d,14,190)};font-weight:900;letter-spacing:-.045em;line-height:.85;font-variation-settings:'SOFT' 100,'WONK' 1}
.mh .iss{display:flex;justify-content:space-between;max-width:1200px;margin:10px auto 0;font-size:14px;border-top:1px solid rgba(255,255,255,.6);padding-top:8px}
.lines{position:absolute;z-index:2;left:4vw;bottom:6vh;max-width:min(520px,88vw)}
.lines .big{font:800 clamp(30px,4.2vw,56px)/1 'Fraunces';margin-bottom:16px}.lines p{margin:6px 0;font-weight:600;font-size:clamp(16px,1.5vw,19px);padding-left:14px;border-left:4px solid var(--red)}
.lines a{display:inline-block;margin-top:18px;background:var(--red);color:#fff;text-decoration:none;font-weight:700;padding:13px 20px}
.toc{max-width:1200px;margin:auto;padding:70px 24px;display:grid;grid-template-columns:220px 1fr;gap:40px;border-bottom:1px solid var(--rule)}
.toc h2{font-size:34px}.toc ol{list-style:none;padding:0;margin:0;columns:2;column-gap:40px}.toc li{break-inside:avoid;margin-bottom:12px}
.toc a{display:flex;gap:14px;align-items:baseline;text-decoration:none;font:600 22px 'Fraunces'}.toc a:hover{color:var(--red)}.toc a small{font:500 14px 'Instrument Sans';color:var(--red)}
.spread{max-width:1200px;margin:auto;padding:90px 24px;display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:start}
.spread .ph{position:sticky;top:30px}.spread .ph img{width:100%;aspect-ratio:3/4;object-fit:cover}
.kick{color:var(--red);font-weight:700;font-size:15px;margin-bottom:14px}
.spread h2{font-size:clamp(40px,5vw,74px);font-weight:800;letter-spacing:-.03em;margin-bottom:26px}
.stand{font:400 italic 23px/1.45 'Fraunces';color:var(--mut);margin:0 0 26px}
.body{columns:2;column-gap:32px}.body p{margin:0 0 1em}.body p:first-child::first-letter{font:900 86px/.78 'Fraunces';float:left;margin:6px 10px 0 0;color:var(--red)}
.pull{margin:44px 0;padding:26px 0;border-top:3px solid var(--ink);border-bottom:1px solid var(--rule);font:700 clamp(24px,2.6vw,34px)/1.25 'Fraunces';letter-spacing:-.01em}.pull cite{display:block;margin-top:12px;font:500 15px 'Instrument Sans';color:var(--mut);font-style:normal}
.essay{max-width:1200px;margin:auto;padding:20px 24px 90px;display:grid;grid-template-columns:repeat(12,1fr);gap:20px}
.essay figure{margin:0}.essay img{width:100%;object-fit:cover}.essay figcaption{font-size:14px;color:var(--mut);margin-top:8px}
.essay figure:nth-child(1){grid-column:1/8}.essay figure:nth-child(1) img{aspect-ratio:4/3}.essay figure:nth-child(2){grid-column:8/13;align-self:end}.essay figure:nth-child(2) img{aspect-ratio:3/4}
.essay figure:nth-child(3){grid-column:3/11}.essay figure:nth-child(3) img{aspect-ratio:16/8}
.gs .essay .clip{clip-path:inset(0 100% 0 0)}
.back{background:var(--ink);color:var(--paper);padding:90px 24px}.back .in{max-width:1200px;margin:auto;display:grid;grid-template-columns:1.1fr 1fr;gap:50px}
.back h2{font-size:clamp(40px,6vw,86px);font-weight:900;letter-spacing:-.03em}.ad{border:2px solid var(--paper);padding:26px}.ad h3{font:800 26px 'Fraunces';margin-bottom:12px}
.ad .hrs{list-style:none;padding:0;margin:12px 0}.ad .hrs li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dotted rgba(253,252,249,.35);padding:5px 0}.ad .hrs span{text-transform:capitalize}
.ad a.cta{display:inline-block;margin-top:16px;background:var(--red);color:#fff;padding:13px 20px;text-decoration:none;font-weight:700}
.back iframe{width:100%;height:100%;min-height:360px;border:0;filter:grayscale(1) contrast(1.05)}
footer{background:var(--ink);color:#a39d94;text-align:center;padding:0 24px 110px;font-size:14px}
@media(max-width:860px){.toc,.spread,.back .in{grid-template-columns:1fr}.toc ol{columns:1}.body{columns:1}.spread .ph{position:static}.essay figure{grid-column:1/-1!important}}`;
    const toc = [menu.length ? ['#materia', S.L.menu, menu.length + ' ' + S.L.unit] : null, ['#materia', S.L.house, d.city], rv ? ['#voz', 'Quem já provou', 'Avaliação no Google'] : null, ['#servico', 'Serviço', 'Endereço e horários']].filter(Boolean);
    const js = `<script>(function(){if(!window.gsap||!document.documentElement.classList.contains('gs'))return;gsap.registerPlugin(ScrollTrigger);
gsap.from('.mh h1',{yPercent:30,opacity:0,duration:1.2,ease:'power4.out'});gsap.from('.lines>*',{x:-30,opacity:0,duration:.8,stagger:.12,delay:.4,ease:'power3.out'});
gsap.utils.toArray('.essay .clip').forEach(function(el){gsap.to(el,{clipPath:'inset(0 0% 0 0)',ease:'none',scrollTrigger:{trigger:el,start:'top 85%',end:'top 35%',scrub:true}})});
addEventListener('load',function(){ScrollTrigger.refresh()})})()</script>`;
    const paras = String(d.about).split(/(?<=\.)\s+/);
    return withHead(head(d, S.title || 'Capa', S.q || 'family=Fraunces:opsz,wght,SOFT,WONK@9..144,400..900,0..100,0..1&family=Instrument+Sans:wght@400;500;600;700', skin(css, S)), gsapHead(['ScrollTrigger'])) + `<body>${ribbon(d, S.id)}
<header class="cover"><div class="ph">${p[0] ? img(p[0], d.name, '', true) : ''}</div><div class="mh"><h1>${esc(d.name)}</h1><div class="iss"><span>${esc(d.category || S.L.cat)}</span><span>${esc(ed)}</span></div></div>
<div class="lines"><div class="big">${esc(d.hero)}</div>${lines.map(l => `<p>${esc(l)}</p>`).join('')}<a href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></header>
<nav class="toc" aria-label="Nesta página"><h2>Nesta página</h2><ol>${toc.map(([h, t, s]) => `<li><a href="${h}"><span>${esc(t)}</span><small>${esc(s)}</small></a></li>`).join('')}</ol></nav>
<article class="spread" id="materia"><div class="ph">${p[1] ? img(p[1], d.name) : ''}</div><div><div class="kick">${esc(d.city)}</div><h2>${esc(d.name)}</h2><p class="stand">${esc(paras[0] || d.about)}</p><div class="body">${paras.slice(1).map(x => `<p>${esc(x)}</p>`).join('') || `<p>${esc(d.sub)}</p>`}${menu.length ? `<p><b>${esc(S.L.menu)}:</b> ${menu.map(c => esc(c.cat)).join(', ')}.</p>` : ''}</div>
${rv ? `<blockquote class="pull" id="voz">“${esc(rv.text)}”<cite>${esc(rv.author || 'Cliente')}, ${stars(rv.rating)} no Google</cite></blockquote>` : ''}</div></article>
${p.length > 2 ? `<section class="essay">${p.slice(2, 5).map((s, i) => `<figure><div class="clip">${img(s, d.name)}</div>${menu[i] ? `<figcaption>${esc(menu[i].cat)}</figcaption>` : ''}</figure>`).join('')}</section>` : ''}
<section class="back" id="servico"><div class="in"><div><h2>Serviço</h2><div class="ad" style="margin-top:28px"><h3>${esc(d.name)}</h3><p style="margin:0">${esc(d.address || d.city)}${d.phone ? `<br>${esc(d.phone)}` : ''}</p>${hoursList(d)}${socialRow(d)}<a class="cta" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></div><div>${mapFrame(d)}</div></div></section>
<footer>${esc(d.name)} · ${esc(ed)}</footer>${js}` + tail(d);
  }

  /* =====================================================================
     11 · FATIA — Bold Typography / Creative Studio
     Tipografia gigante com fotos dentro da linha do título, faixas em movimento com as categorias,
     lista enorme em que passar o mouse mostra a foto seguindo o cursor, colagem assimétrica e botão circular.
     ===================================================================== */
  function fatia(lead, S) {
    const d = data(lead, S.id), p = d.photos, menu = menuOf(lead, d);
    const words = String(d.name).split(/\s+/).filter(Boolean);
    const cats = menu.map(c => c.cat);
    const css = `:root{--mus:#f5c84b;--esp:#2b1b12;--tom:#d93a2b;--cream:#fff7e6}
body{background:var(--mus);color:var(--esp);font:17px/1.55 'Space Grotesk',system-ui,sans-serif}
.nav{display:flex;justify-content:space-between;align-items:center;padding:18px clamp(16px,3vw,36px)}.nav a{text-decoration:none}.nav .nm{display:flex;gap:10px;align-items:center;font-weight:700}
.nav{gap:12px}.nav .r{display:flex;gap:18px;font-weight:600;align-items:center;flex:none}.nav .ncta{background:var(--esp);color:var(--mus);padding:10px 16px;border-radius:999px;white-space:nowrap}.nav .nm{min-width:0}.nav .nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.big{margin:0;font-weight:800;padding:2vh clamp(16px,3vw,36px) 6vh;font:800 clamp(52px,12.5vw,210px)/.86 'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:-.055em;text-transform:lowercase}
.big .ln{display:flex;flex-wrap:wrap;align-items:center;gap:0 .18em;overflow:hidden}.big .wd{display:inline-block}
.pill{display:inline-block;height:.72em;aspect-ratio:2/1;border-radius:999px;overflow:hidden;vertical-align:middle;transform:translateY(.04em)}.pill img{width:100%;height:100%;object-fit:cover}
.lead{display:flex;justify-content:space-between;gap:30px;align-items:end;flex-wrap:wrap;padding:0 clamp(16px,3vw,36px) 50px}.lead p{max-width:30em;font-size:20px;margin:0}
.circ{position:relative;width:150px;height:150px;display:grid;place-items:center;border-radius:50%;background:var(--tom);color:var(--cream);text-decoration:none;font:700 18px 'Space Grotesk';flex:none;transition:transform .4s cubic-bezier(.23,1,.32,1)}.circ:hover{transform:scale(1.06) rotate(-6deg)}
.circ svg{position:absolute;inset:6px;width:calc(100% - 12px);height:calc(100% - 12px);animation:spin 18s linear infinite;fill:var(--cream);font:600 12.5px 'Space Grotesk'}@keyframes spin{to{transform:rotate(360deg)}}
.mq{background:var(--esp);color:var(--mus);overflow:hidden;white-space:nowrap;padding:16px 0;font:800 clamp(30px,4vw,56px)/1 'Bricolage Grotesque';letter-spacing:-.03em}
.mq.b{background:var(--tom);color:var(--cream);transform:rotate(-1.5deg);margin-top:-6px}
.mq div{display:inline-flex;gap:.8em;animation:mq 26s linear infinite;padding-right:.8em}.mq.b div{animation-direction:reverse}.mq span::after{content:"✳";margin-left:.8em;font-size:.6em;vertical-align:middle}@keyframes mq{to{transform:translateX(-100%)}}
.list{padding:90px clamp(16px,3vw,36px)}.list a{display:flex;justify-content:space-between;align-items:baseline;gap:20px;border-top:2px solid var(--esp);padding:18px 0;text-decoration:none;font:800 clamp(38px,6vw,92px)/1 'Bricolage Grotesque';letter-spacing:-.04em;transition:color .25s,padding .35s cubic-bezier(.23,1,.32,1)}
.list a:last-child{border-bottom:2px solid var(--esp)}.list a:hover{color:var(--tom);padding-left:18px}.list a small{font:600 16px 'Space Grotesk';letter-spacing:0}
.peek{position:fixed;left:0;top:0;width:260px;aspect-ratio:4/5;border-radius:14px;overflow:hidden;pointer-events:none;z-index:45;opacity:0;transform:translate(-50%,-50%) scale(.6);transition:opacity .25s,transform .35s cubic-bezier(.23,1,.32,1)}.peek.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.peek img{width:100%;height:100%;object-fit:cover}
.col{position:relative;height:min(78vw,720px);margin:20px clamp(16px,3vw,36px) 0}
.col figure{position:absolute;margin:0;border-radius:10px;overflow:hidden;box-shadow:0 30px 60px -30px rgba(43,27,18,.6);transition:transform .5s cubic-bezier(.23,1,.32,1)}.col img{width:100%;height:100%;object-fit:cover}
.col figure:nth-child(1){left:0;top:6%;width:44%;height:66%;transform:rotate(-3deg)}.col figure:nth-child(2){left:36%;top:28%;width:34%;height:58%;transform:rotate(2.5deg);z-index:2}.col figure:nth-child(3){right:0;top:0;width:30%;height:48%;transform:rotate(-1deg)}
.col figure:hover{transform:rotate(0) scale(1.02);z-index:3}
.end{padding:110px clamp(16px,3vw,36px) 120px;display:grid;grid-template-columns:1.2fr 1fr;gap:40px;align-items:end}
.end h2{font:800 clamp(56px,10vw,170px)/.85 'Bricolage Grotesque';letter-spacing:-.05em;margin:0;text-transform:lowercase}
.end .info{font-size:19px}.end .hrs{list-style:none;padding:0;margin:14px 0}.end .hrs li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(43,27,18,.25);padding:6px 0}.end .hrs span{text-transform:capitalize}
footer{padding:0 clamp(16px,3vw,36px) 110px;display:flex;justify-content:space-between;font-weight:600}
@media(max-width:820px){.nav .r .hl,.nav .r a[href="#onde"]{display:none}.end{grid-template-columns:1fr}.col{height:120vw}.peek{display:none}}
@media(prefers-reduced-motion:reduce){.mq div,.circ svg{animation:none}}`;
    const cphotos = p.slice(0, 3), rest = p.slice(3, 6);
    const lineA = words.slice(0, Math.ceil(words.length / 2)), lineB = words.slice(Math.ceil(words.length / 2));
    const js = `<script>(function(){var pk=document.querySelector('.peek');if(pk&&matchMedia('(pointer:fine)').matches){var im=pk.querySelector('img'),x=0,y=0,tx=0,ty=0,raf;function loop(){x+=(tx-x)*.18;y+=(ty-y)*.18;pk.style.left=x+'px';pk.style.top=y+'px';raf=requestAnimationFrame(loop)}
document.querySelectorAll('.list a[data-img]').forEach(function(a){a.addEventListener('pointerenter',function(){im.src=a.dataset.img;pk.classList.add('on');if(!raf)loop()});a.addEventListener('pointerleave',function(){pk.classList.remove('on')})});addEventListener('pointermove',function(e){tx=e.clientX;ty=e.clientY},{passive:true})}
if(!window.gsap||!document.documentElement.classList.contains('gs'))return;gsap.from('.big .wd,.big .pill',{yPercent:120,rotate:6,opacity:0,duration:1,stagger:.08,ease:'power4.out'});gsap.from('.circ',{scale:0,rotate:-90,duration:.9,delay:.6,ease:'back.out(1.6)'})})()</script>`;
    const pill = (s) => s ? `<span class="pill">${img(s, d.name, '', true)}</span>` : '';
    const listItems = (cats.length ? cats : []).slice(0, 6);
    return withHead(head(d, S.title || 'Fatia', S.q || 'family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Space+Grotesk:wght@400;500;600;700', skin(css, S)), gsapHead([])) + `<body>${ribbon(d, S.id)}
<nav class="nav"><a class="nm" href="#top">${logoImg(d, 30)}<span>${esc(d.name)}</span></a><div class="r">${listItems.length ? `<a class="hl" href="#cardapio">${esc(S.L.menu)}</a>` : ''}<a href="#onde">${esc(S.L.visit)}</a><a class="ncta" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(S.L.bookShort || d.cta.split(' ')[0])}</a></div></nav>
<header><h1 class="big"><span class="ln">${lineA.map(w => `<span class="wd">${esc(w)}</span>`).join('')}${pill(cphotos[0])}</span>${lineB.length ? `<span class="ln">${pill(cphotos[1])}${lineB.map(w => `<span class="wd">${esc(w)}</span>`).join('')}</span>` : ''}</h1></header>
<div class="lead"><p>${esc(d.hero)}. ${esc(d.sub)}</p><a class="circ" href="${esc(d.wa)}" target="_blank" rel="noopener"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><path id="cc" d="M50,50 m-40,0 a40,40 0 1,1 80,0 a40,40 0 1,1 -80,0"/></defs><text><textPath href="#cc">${esc(d.cta)} · ${esc(d.cta)} ·</textPath></text></svg><span>${esc(d.cta.split(' ')[0])}</span></a></div>
${cats.length ? `<div class="mq" aria-hidden="true"><div>${cats.concat(cats).map(c => `<span>${esc(c)}</span>`).join('')}</div><div>${cats.concat(cats).map(c => `<span>${esc(c)}</span>`).join('')}</div></div><div class="mq b" aria-hidden="true"><div>${[d.city, d.category || S.L.cat].concat([d.city, d.category || S.L.cat]).map(c => `<span>${esc(c)}</span>`).join('')}</div><div>${[d.city, d.category || 'Pizzaria'].concat([d.city, d.category || 'Pizzaria']).map(c => `<span>${esc(c)}</span>`).join('')}</div></div>` : ''}
${listItems.length ? `<section class="list" id="cardapio">${listItems.map((c, i) => `<a href="${esc(waLink(lead, d, S.L.ask + ' ' + c + '.'))}" target="_blank" rel="noopener"${p[i % Math.max(1, p.length)] ? ` data-img="${esc(p[i % p.length])}"` : ''}><span>${esc(c)}</span><small>Perguntar no WhatsApp</small></a>`).join('')}</section><div class="peek" aria-hidden="true"><img alt=""></div>` : ''}
${rest.length ? `<section class="col">${rest.map(s => `<figure>${img(s, d.name)}</figure>`).join('')}</section>` : ''}
<section class="end" id="onde"><h2>${esc(d.city)}</h2><div class="info"><p style="margin:0">${esc(d.address || '')}${d.phone ? `<br>${esc(d.phone)}` : ''}</p>${hoursList(d)}${ratingLine(d) ? `<p>${stars(d.rating)} ${esc(ratingLine(d))}</p>` : ''}${socialRow(d)}</div></section>
<footer><span>${esc(d.name)}</span><span>${d.year}</span></footer>${js}` + tail(d);
  }

  /* =====================================================================
     12 · CAMADAS — Interactive Storytelling / Immersive
     Capa com fotos em círculos que se juntam numa composição ao rolar (profundidade), depois capítulos:
     coluna de imagens fixa à esquerda que troca conforme o capítulo e a cor de fundo que muda a cada etapa.
     ===================================================================== */
  function camadas(lead, S) {
    const d = data(lead, S.id), p = d.photos, menu = menuOf(lead, d);
    const orbit = p.slice(1, 5), media = p.slice(5, 9).length ? p.slice(5, 9) : p.slice(0, 4);
    const chapters = [
      menu.length ? { id: 'cardapio', bg: S.ch[0][0], fg: S.ch[0][1], t: S.L.menu, html: `<ul class="cl">${menu.map(c => `<li>${esc(c.cat)}${c.items.length ? `<small>${c.items.slice(0, 4).map(i => esc(i.n)).join(', ')}</small>` : ''}</li>`).join('')}</ul>` } : null,
      { id: 'onde', bg: S.ch[1][0], fg: S.ch[1][1], t: 'Onde estamos', html: `<p class="lg">${esc(d.address || d.city)}</p><a class="lk" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener">Abrir no mapa</a>` },
      d.hours.length ? { id: 'quando', bg: S.ch[2][0], fg: S.ch[2][1], t: 'Quando', html: hoursList(d) } : null,
      { id: 'pedido', bg: S.ch[3][0], fg: S.ch[3][1], t: S.L.how, html: `<p class="lg">${esc(d.sub)}</p><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a>${d.phone ? `<p style="margin-top:16px"><a class="lk" href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a></p>` : ''}${socialRow(d)}` }
    ].filter(Boolean);
    const css = `:root{--dough:#f6ead3;--crust:#7a451f;--ink:#2b1a10}
body{background:var(--dough);color:var(--ink);font:18px/1.65 'Figtree',system-ui,sans-serif;transition:background-color .7s ease,color .7s ease}
h1,h2{font-family:'Gloock',Georgia,serif;font-weight:400;line-height:.95;margin:0}
.nav{position:fixed;top:16px;left:16px;right:16px;z-index:40;display:flex;justify-content:space-between;align-items:center;pointer-events:none}
.nav>*{pointer-events:auto}.nav .nm{display:flex;align-items:center;gap:10px;background:var(--dough);color:var(--ink);padding:8px 14px 8px 8px;border-radius:999px;text-decoration:none;font-weight:700;box-shadow:0 6px 20px -12px rgba(0,0,0,.5)}
.nav .nm span{max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ncta{background:var(--cta,#e8642c);color:#fff;text-decoration:none;font-weight:700;padding:10px 16px;border-radius:999px;font-size:15px;white-space:nowrap}.dotsn{display:flex;gap:8px;background:var(--dough);padding:10px 12px;border-radius:999px}.dotsn a{width:10px;height:10px;border-radius:50%;background:var(--crust);opacity:.3;transition:opacity .3s,transform .3s}.dotsn a.on{opacity:1;transform:scale(1.3)}
.intro{position:relative;height:100svh;min-height:640px;display:grid;place-items:center;overflow:hidden;text-align:center}
.core{position:relative;width:min(64vmin,560px);aspect-ratio:1;border-radius:50%;overflow:hidden;box-shadow:0 40px 90px -40px rgba(43,26,16,.7)}.core img{width:100%;height:100%;object-fit:cover}
.orb{position:absolute;border-radius:50%;overflow:hidden;width:min(20vmin,180px);aspect-ratio:1;box-shadow:0 20px 50px -24px rgba(43,26,16,.7)}.orb img{width:100%;height:100%;object-fit:cover}
.o1{left:8%;top:14%}.o2{right:9%;top:10%;width:min(15vmin,130px)}.o3{left:13%;bottom:10%;width:min(14vmin,120px)}.o4{right:12%;bottom:14%}
.ttl{position:absolute;z-index:3;left:0;right:0;bottom:7vh;padding:0 20px}.ttl h1{font-size:${fit(d,8.5,170)};text-shadow:0 2px 30px rgba(246,234,211,.9)}.ttl p{margin:10px auto 0;max-width:34em}.ttl .city{font-weight:600;opacity:.8}
.story{display:grid;grid-template-columns:1fr 1fr;gap:0}
.media{position:sticky;top:0;height:100svh;overflow:hidden}.media figure{position:absolute;inset:0;margin:0;opacity:0;transition:opacity .9s ease,transform 1.4s cubic-bezier(.22,.61,.36,1);transform:scale(1.06)}.media figure.on{opacity:1;transform:none}.media img{width:100%;height:100%;object-fit:cover}
.chs{padding:0 clamp(20px,5vw,80px)}.ch{min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:80px 0}
.ch h2{font-size:clamp(46px,6vw,92px);margin-bottom:26px}.lg{font-size:clamp(22px,2.2vw,30px);line-height:1.35;margin:0 0 18px}
.cl{list-style:none;padding:0;margin:0}.cl li{font:400 clamp(26px,3vw,40px)/1.2 'Gloock';padding:10px 0;border-bottom:1px solid currentColor}.cl small{display:block;font:400 15px 'Figtree';opacity:.75;margin-top:4px}
.hrs{list-style:none;padding:0;margin:0;font-size:20px}.hrs li{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid currentColor}.hrs span{text-transform:capitalize}
.lk{color:inherit;font-weight:600}.btn{display:inline-flex;align-items:center;min-height:56px;padding:0 30px;border-radius:999px;background:var(--cta,#e8642c);color:#fff;font-weight:700;text-decoration:none;margin-top:8px;transition:transform .25s cubic-bezier(.23,1,.32,1)}.btn:active{transform:scale(.97)}
.about{max-width:820px;margin:auto;padding:130px 24px;text-align:center}.about p{font:400 clamp(24px,2.8vw,36px)/1.35 'Gloock'}
footer{padding:30px 20px 110px;text-align:center;font-size:14px;opacity:.8}
@media(max-width:860px){.story{grid-template-columns:1fr}.media{position:sticky;top:0;height:42svh;z-index:2}.ch{min-height:80svh}.dotsn{display:none}.orb{display:none}}
@media(prefers-reduced-motion:reduce){body,.media figure{transition:none}}`;
    const js = `<script>(function(){var CH=${JSON.stringify(chapters.map(c => ({ id: c.id, bg: c.bg, fg: c.fg })))},figs=document.querySelectorAll('.media figure'),dots=document.querySelectorAll('.dotsn a');
function set(i){var c=CH[i];if(!c)return;document.body.style.backgroundColor=c.bg;document.body.style.color=c.fg;figs.forEach(function(f,j){f.classList.toggle('on',j===i%figs.length)});dots.forEach(function(a,j){a.classList.toggle('on',j===i)})}
function reset(){document.body.style.backgroundColor='';document.body.style.color='';dots.forEach(function(a){a.classList.remove('on')})}
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var i=CH.map(function(c){return c.id}).indexOf(e.target.id);if(i>=0)set(i)}})},{rootMargin:'-45% 0px -45% 0px'});document.querySelectorAll('.ch').forEach(function(c){io.observe(c)});
var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)reset()})},{rootMargin:'-45% 0px -45% 0px'});document.querySelectorAll('.intro,.about').forEach(function(c){io2.observe(c)})}
if(!window.gsap||!document.documentElement.classList.contains('gs'))return;gsap.registerPlugin(ScrollTrigger);
var mm=gsap.matchMedia();mm.add('(min-width:861px)',function(){var tl=gsap.timeline({scrollTrigger:{trigger:'.intro',start:'top top',end:'+=90%',scrub:1,pin:true}});
tl.to('.o1',{x:'22vw',y:'14vh',scale:.55,ease:'none'},0).to('.o2',{x:'-22vw',y:'16vh',scale:.6,ease:'none'},0).to('.o3',{x:'20vw',y:'-14vh',scale:.6,ease:'none'},0).to('.o4',{x:'-20vw',y:'-16vh',scale:.55,ease:'none'},0).to('.core',{scale:.82,ease:'none'},0).to('.ttl',{y:-40,ease:'none'},0)});
gsap.from('.core',{scale:.6,opacity:0,duration:1.2,ease:'power3.out'});gsap.from('.orb',{scale:0,opacity:0,duration:.9,stagger:.12,delay:.3,ease:'back.out(1.4)'});
addEventListener('load',function(){ScrollTrigger.refresh()})})()</script>`;
    return withHead(head(d, S.title || 'Camadas', S.q || 'family=Gloock&family=Figtree:wght@400;600;700', skin(css, S)), gsapHead(['ScrollTrigger'])) + `<body>${ribbon(d, S.id)}
<nav class="nav" aria-label="Capítulos"><a class="nm" href="#top">${logoImg(d, 30)}<span>${esc(d.name)}</span></a><div style="display:flex;gap:10px;align-items:center"><div class="dotsn">${chapters.map(c => `<a href="#${c.id}" aria-label="${esc(c.t)}"></a>`).join('')}</div><a class="ncta" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></nav>
<header class="intro">${p[0] ? `<div class="core">${img(p[0], d.name, '', true)}</div>` : ''}${orbit.map((s, i) => `<div class="orb o${i + 1}">${img(s, d.name)}</div>`).join('')}<div class="ttl"><h1>${esc(d.name)}</h1><p>${esc(d.hero)}. <span class="city">${esc(d.category || S.L.cat)} em ${esc(d.city)}</span></p></div></header>
<section class="about"><p>${esc(d.about)}</p></section>
<section class="story"><div class="media" aria-hidden="true">${media.map((s, i) => `<figure class="${i ? '' : 'on'}">${img(s, '')}</figure>`).join('')}</div><div class="chs">${chapters.map(c => `<article class="ch" id="${c.id}"><h2>${esc(c.t)}</h2>${c.html}</article>`).join('')}</div></section>
<footer>© ${d.year} ${esc(d.name)}</footer>${js}${belowRibbon('.nav')}` + tail(d);
  }


  /* ---------- pele (skin): fontes, cores e rótulos por segmento ---------- */
  const FONTS = { brasa: ['Big Shoulders Display', 'Manrope'], trattoria: ['Abril Fatface', 'Libre Caslon Text'], delivery: ['Rubik', 'Rubik'], revista: ['Fraunces', 'Instrument Sans'], fatia: ['Bricolage Grotesque', 'Space Grotesk'], camadas: ['Gloock', 'Figtree'], agenda: ['Cormorant Garamond', 'Karla'], indice: ['Hanken Grotesk', 'Hanken Grotesk'], local: ['Outfit', 'Outfit'] };
  function skin(css, S) {
    const [d0, b0] = FONTS[S.arch];
    if (S.d && S.d !== d0) css = css.split(`'${d0}'`).join(`'${S.d}'`);
    if (S.b && S.b !== b0 && b0 !== d0) css = css.split(`'${b0}'`).join(`'${S.b}'`);
    if (S.v) css = css.replace(/:root\{([^}]*)\}/, (m, body) => { const vars = {}; body.split(';').forEach(p => { const k = p.indexOf(':'); if (k > 0) vars[p.slice(0, k).trim()] = p.slice(k + 1); }); Object.assign(vars, S.v); return ':root{' + Object.entries(vars).map(([k, v]) => k + ':' + v).join(';') + '}'; });
    return css;
  }
  const svcList = d => d.services.map(([t]) => t);

  /* =====================================================================
     AGENDA — reserva de horário (serviços de atendimento)
     Cartão de agendamento na 1ª dobra: escolhe serviço(s) e período, a mensagem sai pronta no WhatsApp.
     Depois: serviços com foto, avaliações reais, horários e mapa. Movimento só em microinterações.
     ===================================================================== */
  function agenda(lead, S) {
    const d = data(lead, S.id), p = d.photos, sv = svcList(d), rv = d.reviews.slice(0, 3), wa = digits(lead);
    const css = `:root{--bg:#f7f2ec;--ink:#2a2420;--mut:#776c63;--acc:#8c5a3c;--acc2:#e9ddd0;--card:#fffdfa;--line:#e4d9cd}
body{background:var(--bg);color:var(--ink);font:17px/1.6 'Karla',system-ui,sans-serif}
h1,h2,h3{font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;line-height:1.02;margin:0;letter-spacing:-.01em}
.w{max-width:1180px;margin:auto;padding:0 22px}
.tb{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:18px 0}.tb .nm{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:700;min-width:0}.tb .nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb nav{display:flex;gap:20px;align-items:center;flex:none}.tb .nm{flex:1}.tb nav a{text-decoration:none;color:var(--mut)}.tb nav .top-cta{color:#fff;background:var(--acc);padding:10px 18px;border-radius:999px;font-weight:700}.tb nav a:hover{color:var(--ink)}
.hero{display:grid;grid-template-columns:1.05fr .95fr;gap:44px;align-items:start;padding:30px 0 70px}
.where{margin:0 0 12px;color:var(--acc);font-weight:700}.hero h1{font-size:clamp(46px,6.4vw,92px)}.hero .lead{font-size:20px;color:var(--mut);margin:18px 0 26px;max-width:30em}
.ph{border-radius:22px;overflow:hidden}.ph img{width:100%;aspect-ratio:4/3;object-fit:cover}
.book{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:26px;box-shadow:0 30px 60px -40px rgba(42,36,32,.45)}
.book h2{font-size:34px;margin-bottom:6px}.book .st{color:var(--mut);font-size:15px;margin:18px 0 10px}
.opts{display:flex;flex-wrap:wrap;gap:8px}.opts button{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);font:500 15px 'Karla';cursor:pointer;transition:background .2s,border-color .2s,color .2s}
.opts button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.book input{width:100%;min-height:48px;border-radius:12px;border:1px solid var(--line);background:var(--bg);padding:0 14px;font:16px 'Karla';color:var(--ink)}
.go{display:flex;width:100%;justify-content:center;align-items:center;gap:10px;min-height:56px;margin-top:20px;border:0;border-radius:14px;background:var(--acc);color:#fff;font:700 17px 'Karla';cursor:pointer;text-decoration:none;transition:transform .15s,filter .2s}.go:hover{filter:brightness(1.08)}.go:active{transform:scale(.98)}
.note{font-size:13px;color:var(--mut);margin-top:10px}
.svs{padding:80px 0;border-top:1px solid var(--line)}.svs h2{font-size:clamp(38px,4.6vw,60px);margin-bottom:34px}
.sv{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:22px}.sv figure{margin:0}.sv img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px}.sv figcaption{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font:600 24px 'Cormorant Garamond'}
.sv figcaption button{border:0;background:var(--acc2);color:var(--ink);border-radius:999px;min-height:36px;padding:0 14px;font:600 14px 'Karla';cursor:pointer}
.sv .t{padding:22px;border-radius:16px;background:var(--acc2);font:600 26px 'Cormorant Garamond';display:flex;align-items:end;min-height:150px}
.rv{padding:80px 0;background:var(--ink);color:var(--bg)}.rv .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:34px}.rv blockquote{margin:0;font:500 24px/1.4 'Cormorant Garamond'}.rv cite{display:block;margin-top:12px;font:14px 'Karla';opacity:.7;font-style:normal}.rv .sc{margin-bottom:26px;opacity:.85}
.inf{display:grid;grid-template-columns:1fr 1.3fr;gap:40px;padding:80px 0}.inf h2{font-size:44px;margin-bottom:16px}
.hrs{list-style:none;padding:0;margin:16px 0}.hrs li{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--line)}.hrs span{text-transform:capitalize;color:var(--mut)}
.inf iframe{width:100%;height:100%;min-height:340px;border:0;border-radius:18px}
footer{padding:20px 22px 110px;text-align:center;color:var(--mut);font-size:14px}
@media(max-width:860px){.hero,.inf{grid-template-columns:1fr}.tb nav a:not(.top-cta){display:none}}`;
    const per = S.periods || ['Manhã', 'Tarde', 'Noite'];
    const js = `<script>(function(){var wa=${JSON.stringify(wa)},nome=${JSON.stringify(lead.name)},fb=${JSON.stringify(d.wa)};
function sel(g){return [].slice.call(document.querySelectorAll('[data-g="'+g+'"][aria-pressed=true]')).map(function(b){return b.textContent})}
document.addEventListener('click',function(e){var b=e.target.closest('.opts button');if(b){if(b.dataset.g==='p')document.querySelectorAll('[data-g=p]').forEach(function(x){if(x!==b)x.setAttribute('aria-pressed','false')});b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true')}
var q=e.target.closest('[data-pick]');if(q){var t=document.querySelector('.opts [data-g=s][data-v="'+q.dataset.pick+'"]');if(t)t.setAttribute('aria-pressed','true');document.querySelector('.book').scrollIntoView({behavior:'smooth',block:'center'})}});
document.querySelector('.book').addEventListener('submit',function(e){e.preventDefault();var s=sel('s'),p=sel('p'),n=(document.querySelector('.book input').value||'').trim();
var m='Olá, '+nome+'! '+${JSON.stringify(S.L.msg || 'Quero agendar um horário.')}+(s.length?'\\n'+${JSON.stringify(S.L.menu)}+': '+s.join(', '):'')+(p.length?'\\nPeríodo: '+p[0]:'')+(n?'\\nNome: '+n:'');
window.open(wa?'https://wa.me/'+wa+'?text='+encodeURIComponent(m):fb,'_blank','noopener')})})()</script>`;
    return head(d, S.title, S.q || 'family=Cormorant+Garamond:wght@500;600&family=Karla:wght@400;500;700', skin(css, S)) + `<body>${ribbon(d, S.id)}
<div class="w"><header class="tb"><a class="nm" href="#top">${logoImg(d, 34)}<span>${esc(d.name)}</span></a><nav>${sv.length ? `<a href="#servicos">${esc(S.L.menu)}</a>` : ''}<a href="#onde">${esc(S.L.visit)}</a><a class="top-cta" href="#agendar">${esc(S.L.bookShort || 'Agendar')}</a></nav></header>
<section class="hero"><div><p class="where">${esc(d.category || S.L.cat)} em ${esc(d.city)}</p><h1>${esc(d.name)}</h1><p class="lead">${esc(d.hero)}. ${esc(d.sub)}</p>${p[0] ? `<div class="ph">${img(p[0], d.name, '', true)}</div>` : ''}</div>
<form class="book" id="agendar"><h2>${esc(S.L.book || 'Agende seu horário')}</h2>
${sv.length ? `<div class="st">${esc(S.L.pick || 'O que você quer fazer?')}</div><div class="opts">${sv.map(t => `<button type="button" data-g="s" data-v="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div>` : ''}
<div class="st">Melhor período</div><div class="opts">${per.map(t => `<button type="button" data-g="p" aria-pressed="false">${esc(t)}</button>`).join('')}</div>
<div class="st">Seu nome (opcional)</div><input autocomplete="name" aria-label="Seu nome">
<button class="go" type="submit">${ic('phone', 18)}${esc(S.L.send || 'Pedir horário pelo WhatsApp')}</button><p class="note">A confirmação do horário vem pelo WhatsApp.</p></form></section></div>
${sv.length ? `<section class="svs" id="servicos"><div class="w"><h2>${esc(S.L.menu)}</h2><div class="sv">${sv.map((t, i) => p[i + 1] ? `<figure>${img(p[i + 1], t)}<figcaption>${esc(t)}<button type="button" data-pick="${esc(t)}">Escolher</button></figcaption></figure>` : `<div class="t">${esc(t)}</div>`).join('')}</div></div></section>` : ''}
${rv.length ? `<section class="rv"><div class="w">${ratingLine(d) ? `<p class="sc">${stars(d.rating)} ${esc(ratingLine(d))}</p>` : ''}<div class="g">${rv.map(r => `<div><blockquote>“${esc(r.text)}”</blockquote><cite>${esc(r.author || 'Cliente')}, no Google</cite></div>`).join('')}</div></div></section>` : ''}
<section class="w inf" id="onde"><div><h2>${esc(S.L.visit)}</h2><p>${esc(d.address || d.city)}${d.phone ? `<br><a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a>` : ''}</p>${hoursList(d)}${socialRow(d)}</div><div>${mapFrame(d)}</div></section>
<footer>© ${d.year} ${esc(d.name)}</footer>${js}` + tail(d);
  }

  /* =====================================================================
     ÍNDICE — escritório / serviço profissional (grade suíça)
     Coluna fixa à esquerda com nome, contato e botão; à direita a apresentação em corpo grande e o índice dos
     serviços em linhas que abrem. Sem animação de biblioteca: só abrir/fechar nativo.
     ===================================================================== */
  function indice(lead, S) {
    const d = data(lead, S.id), p = d.photos, sv = d.services, rv = d.reviews.slice(0, 2);
    const css = `:root{--bg:#f4f4f1;--ink:#14171a;--mut:#5d6369;--acc:#1f4b99;--line:#cfd2cf}
body{background:var(--bg);color:var(--ink);font:17px/1.6 'Hanken Grotesk',system-ui,sans-serif}
h1,h2,h3{font-family:'Hanken Grotesk',system-ui,sans-serif;font-weight:700;letter-spacing:-.03em;line-height:1;margin:0}
.wrap{display:grid;grid-template-columns:minmax(280px,380px) 1fr;min-height:100svh}
.side{position:sticky;top:0;height:100svh;display:flex;flex-direction:column;justify-content:space-between;padding:34px;border-right:1px solid var(--line)}
.side h1{font-size:clamp(34px,3.2vw,48px)}.side .cat{color:var(--mut);margin-top:10px}
.side dl{margin:0;display:grid;gap:14px;font-size:15px}.side dt{color:var(--mut);font-size:13px}.side dd{margin:0}
.btn{display:flex;justify-content:center;align-items:center;gap:10px;min-height:54px;border-radius:6px;background:var(--acc);color:#fff;text-decoration:none;font-weight:700;margin-top:22px;transition:filter .2s}.btn:hover{filter:brightness(1.12)}
.main{padding:34px clamp(22px,5vw,80px) 110px}
.intro{font-size:clamp(26px,2.8vw,40px);line-height:1.25;letter-spacing:-.02em;max-width:22em;margin:40px 0 70px;font-weight:500}
.ix{border-top:2px solid var(--ink)}.ix h2{font-size:15px;letter-spacing:0;font-weight:700;padding:14px 0;color:var(--mut)}
.ix details{border-top:1px solid var(--line)}.ix summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:20px;padding:22px 0;cursor:pointer;font:600 clamp(24px,2.6vw,36px)/1.1 'Hanken Grotesk';letter-spacing:-.02em}.ix summary::-webkit-details-marker{display:none}
.ix summary i{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;font-style:normal;transition:transform .3s,background .2s}.ix details[open] summary i{transform:rotate(45deg);background:var(--ink);color:var(--bg)}
.ix .bd{padding:0 0 24px;color:var(--mut);max-width:40em}.ix .bd a{color:var(--acc);font-weight:600}
.pics{display:grid;grid-template-columns:2fr 1fr;gap:14px;margin:70px 0}.pics img{width:100%;height:100%;object-fit:cover;aspect-ratio:4/3}.pics div:nth-child(2) img{aspect-ratio:3/4}
.quote{border-left:3px solid var(--acc);padding:4px 0 4px 22px;margin:34px 0;font-size:22px;line-height:1.45}.quote cite{display:block;font-size:14px;color:var(--mut);font-style:normal;margin-top:8px}
.vis{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:70px;border-top:2px solid var(--ink);padding-top:22px}.vis h2{font-size:15px;color:var(--mut);letter-spacing:0}
.hrs{list-style:none;padding:0;margin:12px 0}.hrs li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)}.hrs span{text-transform:capitalize}
.vis iframe{width:100%;height:320px;border:0;filter:grayscale(1)}
footer{margin-top:60px;color:var(--mut);font-size:14px}
@media(max-width:900px){.wrap{grid-template-columns:1fr}.side{position:static;height:auto;border-right:0;border-bottom:1px solid var(--line);gap:24px}.vis,.pics{grid-template-columns:1fr}}`;
    return head(d, S.title, S.q || 'family=Hanken+Grotesk:wght@400;500;600;700', skin(css, S)) + `<body>${ribbon(d, S.id)}
<div class="wrap"><aside class="side"><div><a href="#top" style="text-decoration:none">${logoImg(d, 44)}</a><h1 style="margin-top:18px">${esc(d.name)}</h1><div class="cat">${esc(d.category || S.L.cat)} · ${esc(d.city)}</div></div>
<div><dl>${d.address ? `<div><dt>Endereço</dt><dd>${esc(d.address)}</dd></div>` : ''}${d.phone ? `<div><dt>Telefone</dt><dd><a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a></dd></div>` : ''}${d.hours[0] ? `<div><dt>Atendimento</dt><dd>${esc(d.hours[0])}</dd></div>` : ''}</dl><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></aside>
<main class="main"><p class="intro">${esc(d.hero)}. ${esc(d.about)}</p>
${sv.length ? `<section class="ix" id="servicos"><h2>${esc(S.L.menu)}</h2>${sv.map(([t, x]) => `<details><summary>${esc(t)}<i aria-hidden="true">+</i></summary><div class="bd">${x ? esc(x) + ' ' : ''}<a href="${esc(waLink(lead, d, S.L.ask + ' ' + t + '.'))}" target="_blank" rel="noopener">${esc(S.L.askShort)} ${esc(t.toLowerCase())}</a></div></details>`).join('')}</section>` : ''}
${p.length > 1 ? `<div class="pics"><div>${img(p[0], d.name, '', true)}</div><div>${img(p[1], d.name)}</div></div>` : p[0] ? `<div class="pics" style="grid-template-columns:1fr"><div>${img(p[0], d.name, '', true)}</div></div>` : ''}
${rv.map(r => `<blockquote class="quote">“${esc(r.text)}”<cite>${esc(r.author || 'Cliente')} · ${stars(r.rating)} no Google</cite></blockquote>`).join('')}
<section class="vis" id="onde"><div><h2>${esc(S.L.visit)}</h2><p>${esc(d.address || d.city)}</p>${hoursList(d)}${socialRow(d)}</div><div>${mapFrame(d)}</div></section>
<footer>© ${d.year} ${esc(d.name)}${ratingLine(d) ? ' · ' + esc(ratingLine(d)) : ''}</footer></main></div>` + tail(d);
  }

  /* =====================================================================
     LOCAL — mapa primeiro (negócio de bairro)
     A 1ª dobra é o mapa em tela cheia com um cartão de chegada: endereço, horário de hoje, ligar, rota e WhatsApp.
     Depois: fotos em faixa com setas, serviços em lista de etiquetas, avaliações e fechamento.
     ===================================================================== */
  function local(lead, S) {
    const d = data(lead, S.id), p = d.photos, sv = svcList(d), rv = d.reviews.slice(0, 3);
    const days = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    const css = `:root{--bg:#ffffff;--ink:#17201b;--mut:#5c6862;--acc:#0f7b4f;--soft:#eef3ef;--line:#dfe6e1}
body{background:var(--bg);color:var(--ink);font:17px/1.55 'Outfit',system-ui,sans-serif}
h1,h2,h3{font-family:'Outfit',system-ui,sans-serif;font-weight:700;letter-spacing:-.02em;line-height:1.05;margin:0}
.w{max-width:1180px;margin:auto;padding:0 20px}
.first{position:relative;height:min(92svh,820px);min-height:560px}.first iframe{position:absolute;inset:0;width:100%;height:100%;border:0;filter:saturate(.85)}
.card{position:absolute;left:clamp(14px,4vw,56px);bottom:clamp(14px,5vh,56px);width:min(440px,calc(100% - 28px));background:var(--bg);border-radius:20px;padding:26px;box-shadow:0 30px 70px -30px rgba(0,0,0,.45)}
.card .tp{display:flex;align-items:center;gap:12px;margin-bottom:14px}.card h1{font-size:clamp(28px,3vw,38px)}
.card .ad{display:flex;gap:10px;color:var(--mut);margin:12px 0}.card .ad svg{flex:none;margin-top:3px;color:var(--acc)}
.today{display:inline-flex;gap:8px;align-items:center;padding:6px 12px;border-radius:999px;background:var(--soft);font-size:15px;font-weight:500}
.acts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:18px}.acts a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:72px;border-radius:14px;background:var(--soft);text-decoration:none;font-weight:600;font-size:14px;transition:background .2s}.acts a:hover{background:var(--line)}.acts a.m{background:var(--acc);color:#fff}
.strip{padding:70px 0 30px}.strip .hd{display:flex;justify-content:space-between;align-items:end;margin-bottom:20px}.strip h2{font-size:clamp(30px,3.6vw,46px)}
.arr{display:flex;gap:8px}.arr button{width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:var(--bg);color:var(--ink);display:grid;place-items:center;cursor:pointer}
.tr{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:4px}.tr::-webkit-scrollbar{display:none}.tr figure{flex:0 0 min(78vw,380px);margin:0;scroll-snap-align:start}.tr img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:16px}
.tags{padding:40px 0}.tags h2{font-size:clamp(30px,3.6vw,46px);margin-bottom:20px}.tags ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:10px}.tags li{padding:12px 18px;border-radius:999px;border:1px solid var(--line);font-size:18px}
.rv{padding:60px 0}.rv .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}.rv .g>div{padding:24px;border-radius:16px;background:var(--soft)}.rv p{margin:10px 0}.rv small{color:var(--mut)}
.end{background:var(--ink);color:#fff;padding:70px 0}.end .w{display:grid;grid-template-columns:1.3fr 1fr;gap:40px;align-items:center}.end h2{font-size:clamp(32px,4vw,54px)}
.hrs{list-style:none;padding:0;margin:0}.hrs li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.18)}.hrs span{text-transform:capitalize;opacity:.75}
.bw{display:inline-flex;align-items:center;gap:10px;min-height:54px;padding:0 26px;border-radius:999px;background:var(--acc);color:#fff;text-decoration:none;font-weight:700;margin-top:22px}
footer{padding:20px 20px 110px;text-align:center;color:var(--mut);font-size:14px}
@media(max-width:820px){.first{height:auto;min-height:0;display:flex;flex-direction:column}.first iframe{position:static;height:48svh}.card{position:relative;z-index:2;left:auto;bottom:auto;width:auto;margin:-40px 14px 0;box-shadow:0 20px 50px -30px rgba(0,0,0,.4)}.end .w{grid-template-columns:1fr}}`;
    const js = `<script>(function(){var D=${JSON.stringify(days)},H=${JSON.stringify(d.hours)},t=document.querySelector('.today b');if(t){var n=D[new Date().getDay()],h=H.filter(function(x){return x.toLowerCase().indexOf(n)===0})[0];if(h)t.textContent='Hoje: '+h.slice(h.indexOf(':')+1).trim();else t.parentNode.style.display='none'}
var tr=document.querySelector('.tr');if(tr){document.querySelector('.arr .pv').onclick=function(){tr.scrollBy({left:-tr.clientWidth*.8,behavior:'smooth'})};document.querySelector('.arr .nx').onclick=function(){tr.scrollBy({left:tr.clientWidth*.8,behavior:'smooth'})}}})()</script>`;
    return head(d, S.title, S.q || 'family=Outfit:wght@400;500;600;700', skin(css, S)) + `<body>${ribbon(d, S.id)}
<header class="first">${mapFrame(d)}<div class="card"><div class="tp">${logoImg(d, 44)}<h1>${esc(d.name)}</h1></div><p style="margin:0">${esc(d.hero)}.</p>
<div class="ad">${ic('pin', 18)}<span>${esc(d.address || d.city)}</span></div>${d.hours.length ? `<span class="today">${ic('clock', 16)}<b>${esc(d.hours[0])}</b></span>` : ''}
<div class="acts">${d.phone ? `<a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${ic('phone')}Ligar</a>` : ''}<a href="${esc(d.mapsUrl)}" target="_blank" rel="noopener">${ic('pin')}Rota</a><a class="m" href="${esc(d.wa)}" target="_blank" rel="noopener">${ic('right')}WhatsApp</a></div></div></header>
${p.length ? `<section class="strip w"><div class="hd"><h2>${esc(S.L.house)}</h2>${p.length > 2 ? `<div class="arr"><button class="pv" aria-label="Anterior">${ic('left')}</button><button class="nx" aria-label="Próxima">${ic('right')}</button></div>` : ''}</div><div class="tr">${p.slice(0, 8).map(s => `<figure>${img(s, d.name)}</figure>`).join('')}</div></section>` : ''}
${sv.length ? `<section class="tags w" id="servicos"><h2>${esc(S.L.menu)}</h2><ul>${sv.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
${rv.length ? `<section class="rv w"><div class="g">${rv.map(r => `<div><div>${stars(r.rating)}</div><p>“${esc(r.text)}”</p><small>${esc(r.author || 'Cliente')}, no Google</small></div>`).join('')}</div></section>` : ''}
<section class="end" id="onde"><div class="w"><div><h2>${esc(d.sub)}</h2><a class="bw" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div><div>${hoursList(d)}${socialRow(d)}</div></div></section>
<footer>© ${d.year} ${esc(d.name)}${ratingLine(d) ? ' · ' + esc(ratingLine(d)) : ''}</footer>${js}` + tail(d);
  }

  /* ---------- catálogo por segmento (ids fixos) ---------- */
  const PIZZA_L = { menu: 'Cardápio', cat: 'Pizzaria', house: 'A casa', visit: 'Visite-nos', how: 'Como pedir', unit: 'categorias', ask: 'Olá! Quero saber das opções de', askShort: 'Pergunte as opções de' };
  const gf = (...f) => f.map(x => 'family=' + x).join('&');
  const L0 = { visit: 'Onde estamos', how: 'Como agendar', unit: 'serviços', ask: 'Olá! Quero saber sobre', askShort: 'Saber sobre', menu: 'Serviços' };
  const SEG_CATALOG = [
  { seg: ['advocacia'], from: 13, strategy: 'confiança e sobriedade; consulta em um toque',
    L: Object.assign({}, L0, { menu: 'Áreas de atuação', cat: 'Advocacia', house: 'O escritório', visit: 'Onde atendemos', how: 'Como falar conosco', unit: 'áreas', ask: 'Olá! Gostaria de falar sobre', askShort: 'Falar sobre', book: 'Agende uma consulta', pick: 'Assunto', send: 'Pedir consulta pelo WhatsApp', msg: 'Gostaria de agendar uma consulta.' }),
    ch: [['#13233d', '#eef0f4'], ['#f2efe8', '#13233d'], ['#6b2430', '#f6ece9'], ['#0d1420', '#e9e4d6']], periods: ['Manhã', 'Tarde'],
    set: [
      ['indice', { key: 'tribuna', name: 'Tribuna · Índice', blurb: 'Coluna fixa com contato e o índice das áreas de atuação que abre ao toque.', affinity: 9.1, palette: ['#f3f1ec', '#14171a', '#1d3557'], skin: { d: 'Schibsted Grotesk', q: gf('Schibsted+Grotesk:wght@400;500;600;700'), v: { '--bg': '#f3f1ec', '--acc': '#1d3557' } } }],
      ['revista', { key: 'gazeta', name: 'Gazeta · Editorial', blurb: 'O escritório apresentado como matéria de jornal de prestígio.', affinity: 8.6, palette: ['#f6f4ef', '#15171c', '#7a1f2b'], skin: { d: 'Newsreader', b: 'Public Sans', q: gf('Newsreader:opsz,wght@6..72,400..800', 'Public+Sans:wght@400;500;600;700'), v: { '--paper': '#f6f4ef', '--ink': '#15171c', '--red': '#7a1f2b' } } }],
      ['trattoria', { key: 'toga', name: 'Toga · Clássico', blurb: 'Simetria tradicional, foto em arco e selo com a nota real.', affinity: 8.4, palette: ['#13233d', '#f2efe8', '#7b2d26', '#a88a4a'], skin: { d: 'DM Serif Display', b: 'EB Garamond', q: gf('DM+Serif+Display', 'EB+Garamond:ital,wght@0,400;0,700;1,400'), v: { '--bottle': '#13233d', '--ivory': '#f2efe8', '--paper': '#faf8f3', '--tomato': '#7b2d26', '--gold': '#a88a4a', '--band': 'repeating-linear-gradient(90deg,var(--bottle) 0 2px,var(--ivory) 2px 10px)' } } }],
      ['camadas', { key: 'capitulos', name: 'Capítulos · Narrativo', blurb: 'O caminho até a consulta contado em capítulos, com a cor mudando a cada etapa.', affinity: 8.2, palette: ['#efece6', '#13233d', '#6b2430'], skin: { d: 'Libre Caslon Display', b: 'IBM Plex Sans', q: gf('Libre+Caslon+Display', 'IBM+Plex+Sans:wght@400;600;700'), v: { '--dough': '#efece6', '--crust': '#13233d', '--ink': '#13233d', '--cta': '#6b2430' } } }],
      ['brasa', { key: 'plenario', name: 'Plenário · Cinematográfico', blurb: 'Abertura escura em tela cheia, letras em caixa alta e encerramento em créditos.', affinity: 8.0, palette: ['#0e1116', '#c9a227', '#f2efe8'], skin: { d: 'Bodoni Moda', b: 'Manrope', q: gf('Bodoni+Moda:wght@700;900', 'Manrope:wght@500;600;700;800'), v: { '--coal': '#0e1116', '--smoke': '#161b22', '--ember': '#c9a227', '--crust': '#e4d3a8', '--flour': '#f2efe8', '--mut': '#a9a59b' } } }],
      ['agenda', { key: 'consulta', name: 'Consulta · Agendamento', blurb: 'Pedido de consulta logo na primeira tela: assunto, período e mensagem pronta.', affinity: 8.8, palette: ['#f4f3ef', '#1b1f27', '#1d3557'], skin: { d: 'Lora', b: 'Source Sans 3', q: gf('Lora:wght@500;600', 'Source+Sans+3:wght@400;500;700'), v: { '--bg': '#f4f3ef', '--ink': '#1b1f27', '--acc': '#1d3557', '--acc2': '#e3e6ec', '--card': '#ffffff', '--line': '#d9dce2', '--mut': '#5f6672' } } }]
    ] },
  { seg: ['salao_beleza', 'estetica', 'manicure'], from: 19, strategy: 'desejo pela imagem e agendamento fácil',
    L: Object.assign({}, L0, { cat: 'Salão de beleza', house: 'O salão', book: 'Agende seu horário', pick: 'O que você quer fazer?', msg: 'Quero agendar um horário.' }),
    ch: [['#e7c6c0', '#3b2326'], ['#3b2326', '#f7ece8'], ['#f7ece8', '#3b2326'], ['#a85d5a', '#fff6f3']],
    set: [
      ['agenda', { key: 'espelho', name: 'Espelho · Agendamento', blurb: 'Escolha o serviço e o período e o pedido de horário sai pronto.', affinity: 9.3, palette: ['#fbf3ef', '#3b2326', '#a85d5a'], skin: { d: 'Cormorant Garamond', b: 'Karla', v: { '--bg': '#fbf3ef', '--ink': '#3b2326', '--acc': '#a85d5a', '--acc2': '#f1dcd6', '--line': '#ecd8d1', '--mut': '#86686a' } } }],
      ['revista', { key: 'vogue', name: 'Ensaio · Revista de beleza', blurb: 'Capa de revista com o salão como estrela da edição.', affinity: 8.7, palette: ['#fdf9f7', '#1c1416', '#c2185b'], skin: { d: 'Bodoni Moda', b: 'Jost', q: gf('Bodoni+Moda:wght@400;700;900', 'Jost:wght@400;500;600;700'), v: { '--paper': '#fdf9f7', '--ink': '#1c1416', '--red': '#c2185b' } } }],
      ['fatia', { key: 'mecha', name: 'Mecha · Tipografia ousada', blurb: 'Nome gigante com fotos na linha, faixas em movimento e colagem.', affinity: 8.2, palette: ['#f3c6d3', '#2a1420', '#7b2cbf'], skin: { d: 'Syne', b: 'DM Sans', q: gf('Syne:wght@700;800', 'DM+Sans:wght@400;500;600;700'), v: { '--mus': '#f3c6d3', '--esp': '#2a1420', '--tom': '#7b2cbf', '--cream': '#fff5f8' } } }],
      ['camadas', { key: 'ritual', name: 'Ritual · Imersivo', blurb: 'Fotos em círculos que se encontram e capítulos em tons de pele.', affinity: 8.4, palette: ['#f7ece8', '#a85d5a', '#3b2326'], skin: { d: 'Instrument Serif', b: 'Figtree', q: gf('Instrument+Serif', 'Figtree:wght@400;600;700'), v: { '--dough': '#f7ece8', '--crust': '#a85d5a', '--ink': '#3b2326', '--cta': '#a85d5a' } } }],
      ['trattoria', { key: 'boudoir', name: 'Boudoir · Clássico', blurb: 'Elegância simétrica, arco, polaroides e selo da nota real.', affinity: 8.0, palette: ['#3b2326', '#f7ece8', '#b76e79', '#c9a46a'], skin: { d: 'Italiana', b: 'Libre Caslon Text', q: gf('Italiana', 'Libre+Caslon+Text:ital,wght@0,400;0,700;1,400'), v: { '--bottle': '#3b2326', '--ivory': '#f7ece8', '--paper': '#fffaf7', '--tomato': '#b76e79', '--gold': '#c9a46a', '--band': 'repeating-linear-gradient(135deg,var(--tomato) 0 10px,var(--paper) 10px 20px)' } } }],
      ['brasa', { key: 'passarela', name: 'Passarela · Cinematográfico', blurb: 'Abertura em tela cheia com fotos trocando e faixa que corre de lado.', affinity: 8.1, palette: ['#140c10', '#e8a1b0', '#f7ece8'], skin: { d: 'Unbounded', b: 'Manrope', q: gf('Unbounded:wght@700;800', 'Manrope:wght@500;600;700;800'), v: { '--coal': '#140c10', '--smoke': '#21141a', '--ember': '#e8a1b0', '--crust': '#f1c9a5', '--flour': '#f7ece8', '--mut': '#bba3aa' } } }]
    ] },
  { seg: ['barbearia'], from: 25, strategy: 'estilo e horário marcado sem fila',
    L: Object.assign({}, L0, { cat: 'Barbearia', house: 'A barbearia', book: 'Marque seu horário', pick: 'Serviço', send: 'Marcar pelo WhatsApp', msg: 'Quero marcar um horário.' }),
    ch: [['#1b1b1b', '#efe6d8'], ['#b22222', '#fff'], ['#efe6d8', '#1b1b1b'], ['#2a3d45', '#efe6d8']],
    set: [
      ['agenda', { key: 'cadeira', name: 'Cadeira · Agendamento', blurb: 'Horário marcado na primeira tela, com serviço e período.', affinity: 9.3, palette: ['#efe6d8', '#1b1b1b', '#b22222'], skin: { d: 'Oswald', b: 'Barlow', q: gf('Oswald:wght@500;600', 'Barlow:wght@400;500;700'), v: { '--bg': '#efe6d8', '--ink': '#1b1b1b', '--acc': '#b22222', '--acc2': '#e0d3bf', '--card': '#f8f2e8', '--line': '#d6c8b2', '--mut': '#6b6155' } } }],
      ['brasa', { key: 'navalha', name: 'Navalha · Cinematográfico', blurb: 'Abertura escura em tela cheia, letras condensadas e faixa de serviços.', affinity: 8.9, palette: ['#0b0b0b', '#ffffff', '#d9d9d9'], skin: { v: { '--coal': '#0b0b0b', '--smoke': '#161616', '--ember': '#ffffff', '--crust': '#d9d9d9', '--flour': '#f5f5f5', '--mut': '#a3a3a3' } } }],
      ['fatia', { key: 'degrade', name: 'Degradê · Tipografia ousada', blurb: 'Nome gigante, faixas em movimento e lista de serviços que mostra a foto.', affinity: 8.3, palette: ['#f5d000', '#111111'], skin: { d: 'Anton', b: 'Space Grotesk', q: gf('Anton', 'Space+Grotesk:wght@400;500;600;700'), v: { '--mus': '#f5d000', '--esp': '#111111', '--tom': '#111111', '--cream': '#fffbe0' } } }],
      ['trattoria', { key: 'classica', name: 'Clássica · Barbearia vintage', blurb: 'Tradição: listras de barbearia, arco, polaroides e selo da nota.', affinity: 8.6, palette: ['#1f2d33', '#efe6d8', '#b22222', '#b8935a'], skin: { d: 'Rye', b: 'Libre Caslon Text', q: gf('Rye', 'Libre+Caslon+Text:ital,wght@0,400;0,700;1,400'), v: { '--bottle': '#1f2d33', '--ivory': '#efe6d8', '--paper': '#f8f3ea', '--tomato': '#b22222', '--gold': '#b8935a', '--band': 'repeating-linear-gradient(-45deg,#b22222 0 14px,#f8f3ea 14px 28px,#1f4e8c 28px 42px,#f8f3ea 42px 56px)' } } }],
      ['local', { key: 'esquina', name: 'Esquina · Mapa primeiro', blurb: 'Abre no mapa com endereço, horário de hoje, ligar, rota e WhatsApp.', affinity: 8.0, palette: ['#ffffff', '#1b1b1b', '#b22222'], skin: { d: 'Archivo', q: gf('Archivo:wght@400;500;600;700'), v: { '--acc': '#b22222', '--soft': '#f3efe9', '--ink': '#1b1b1b' } } }],
      ['revista', { key: 'zine', name: 'Zine · Revista', blurb: 'Capa de revista de estilo masculino e a barbearia como matéria.', affinity: 7.9, palette: ['#f4f1ea', '#111', '#b22222'], skin: { d: 'Playfair Display', b: 'Work Sans', q: gf('Playfair+Display:wght@700;900', 'Work+Sans:wght@400;500;600;700'), v: { '--paper': '#f4f1ea', '--ink': '#111111', '--red': '#b22222' } } }]
    ] },
  { seg: ['oficina_mecanica'], from: 31, strategy: 'confiança técnica e orçamento rápido',
    L: Object.assign({}, L0, { cat: 'Oficina mecânica', house: 'A oficina', how: 'Como pedir orçamento', ask: 'Olá! Quero um orçamento de', askShort: 'Orçamento de', book: 'Agende um horário', pick: 'Serviço', msg: 'Quero agendar um horário para o meu carro.' }),
    ch: [['#1c1f22', '#f2f2f0'], ['#f2b705', '#1c1f22'], ['#e6e8e6', '#1c1f22'], ['#c0392b', '#fff']], periods: ['Manhã', 'Tarde'],
    set: [
      ['local', { key: 'box', name: 'Box · Mapa primeiro', blurb: 'Abre no mapa: endereço, horário de hoje, ligar, rota e WhatsApp.', affinity: 9.3, palette: ['#ffffff', '#1c1f22', '#f2b705'], skin: { d: 'Barlow', q: gf('Barlow:wght@400;500;600;700'), v: { '--acc': '#1c1f22', '--soft': '#f1f2ef', '--ink': '#1c1f22' } } }],
      ['agenda', { key: 'elevador', name: 'Elevador · Agendamento', blurb: 'Escolha o serviço e o período; a mensagem de agendamento sai pronta.', affinity: 9.0, palette: ['#f6f0e4', '#1f1a14', '#e8590c'], skin: { d: 'Barlow Condensed', b: 'Barlow', q: gf('Barlow+Condensed:wght@600;700', 'Barlow:wght@400;500;700'), v: { '--bg': '#f6f0e4', '--ink': '#1f1a14', '--acc': '#e8590c', '--acc2': '#fbe1cc', '--card': '#fffaf2', '--line': '#e6dac6', '--mut': '#6b6257' } } }],
      ['brasa', { key: 'torque', name: 'Torque · Cinematográfico', blurb: 'Abertura escura com fotos em movimento e faixa de serviços.', affinity: 8.4, palette: ['#0e0f10', '#f2b705', '#f2f2f0'], skin: { d: 'Saira Condensed', q: gf('Saira+Condensed:wght@800;900', 'Manrope:wght@500;600;700;800'), v: { '--coal': '#0e0f10', '--smoke': '#17191b', '--ember': '#f2b705', '--crust': '#f7d56b', '--flour': '#f2f2f0', '--mut': '#a3a7ab' } } }],
      ['fatia', { key: 'faixa', name: 'Faixa · Tipografia ousada', blurb: 'Nome enorme, faixas de serviços em movimento e colagem de fotos.', affinity: 8.0, palette: ['#f2b705', '#1c1f22', '#c0392b'], skin: { d: 'Archivo', b: 'Archivo', q: gf('Archivo:wght@400;600;800;900'), v: { '--mus': '#f2b705', '--esp': '#1c1f22', '--tom': '#c0392b', '--cream': '#fffbe9' } } }],
      ['indice', { key: 'laudo', name: 'Laudo · Índice', blurb: 'Coluna fixa com contato e a lista de serviços com pedido de orçamento.', affinity: 8.3, palette: ['#eef0ee', '#1c1f22', '#c0392b'], skin: { d: 'IBM Plex Sans', q: gf('IBM+Plex+Sans:wght@400;500;600;700'), v: { '--bg': '#eef0ee', '--acc': '#c0392b' } } }],
      ['camadas', { key: 'revisao', name: 'Revisão · Imersivo', blurb: 'Capítulos do atendimento, do serviço ao pedido, com cores que mudam.', affinity: 7.8, palette: ['#e6e8e6', '#1c1f22', '#f2b705'], skin: { d: 'Bebas Neue', b: 'Figtree', q: gf('Bebas+Neue', 'Figtree:wght@400;600;700'), v: { '--dough': '#e6e8e6', '--crust': '#1c1f22', '--ink': '#1c1f22', '--cta': '#c0392b' } } }]
    ] },
  { seg: ['pet_shop', 'veterinaria'], from: 37, strategy: 'carinho e praticidade para agendar',
    L: Object.assign({}, L0, { cat: 'Pet shop', house: 'O espaço', book: 'Agende um horário para o seu pet', pick: 'Serviço', msg: 'Quero agendar um horário para o meu pet.' }),
    ch: [['#ffd166', '#2b2d42'], ['#06a77d', '#fff'], ['#fff4e0', '#2b2d42'], ['#ef476f', '#fff']],
    set: [
      ['agenda', { key: 'patinha', name: 'Patinha · Agendamento', blurb: 'Agende banho, tosa ou consulta com o serviço e o período escolhidos.', affinity: 9.3, palette: ['#fff7ea', '#2b2d42', '#06a77d'], skin: { d: 'Fredoka', b: 'Nunito', q: gf('Fredoka:wght@500;600', 'Nunito:wght@400;600;700'), v: { '--bg': '#fff7ea', '--ink': '#2b2d42', '--acc': '#06a77d', '--acc2': '#ffe3a3', '--card': '#ffffff', '--line': '#f0dfc0', '--mut': '#6b6d80' } } }],
      ['fatia', { key: 'latido', name: 'Latido · Tipografia divertida', blurb: 'Nome gigante, faixas coloridas em movimento e colagem de fotos.', affinity: 8.6, palette: ['#c4b5fd', '#2e1065', '#ff6b5b'], skin: { d: 'Bricolage Grotesque', v: { '--mus': '#c4b5fd', '--esp': '#2e1065', '--tom': '#ff6b5b', '--cream': '#faf5ff' } } }],
      ['local', { key: 'bairro', name: 'Bairro · Mapa primeiro', blurb: 'Abre no mapa com endereço, horário de hoje e atalhos para ligar e chamar.', affinity: 8.7, palette: ['#ffffff', '#2b2d42', '#06a77d'], skin: { d: 'Nunito', q: gf('Nunito:wght@400;600;700;800'), v: { '--acc': '#06a77d', '--soft': '#eefaf5' } } }],
      ['camadas', { key: 'brincar', name: 'Brincar · Imersivo', blurb: 'Fotos em círculos que se juntam e capítulos em cores alegres.', affinity: 8.2, palette: ['#fff4e0', '#ffd166', '#06a77d'], skin: { d: 'Fredoka', b: 'Nunito', q: gf('Fredoka:wght@500;600', 'Nunito:wght@400;600;700'), v: { '--dough': '#fff4e0', '--crust': '#2b2d42', '--ink': '#2b2d42', '--cta': '#ef476f' } } }],
      ['trattoria', { key: 'canil', name: 'Afeto · Clássico ilustrado', blurb: 'Layout simétrico e acolhedor com arco, polaroides e selo da nota.', affinity: 7.8, palette: ['#5b3a29', '#ffffff', '#8a5a3c', '#c19a6b'], skin: { d: 'Fraunces', b: 'Nunito', q: gf('Fraunces:wght@600;800', 'Nunito:ital,wght@0,400;0,700;1,400'), v: { '--bottle': '#5b3a29', '--ivory': '#ffffff', '--paper': '#faf7f3', '--tomato': '#8a5a3c', '--gold': '#c19a6b', '--band': 'radial-gradient(circle at 50% 50%,var(--tomato) 0 5px,transparent 6px) 0 0/28px 28px,var(--paper)' } } }],
      ['revista', { key: 'pelagem', name: 'Pelagem · Revista', blurb: 'Capa de revista com o espaço e os pets como matéria principal.', affinity: 7.9, palette: ['#fffdf8', '#2b2d42', '#ef476f'], skin: { d: 'Fraunces', b: 'Nunito', q: gf('Fraunces:opsz,wght,SOFT,WONK@9..144,400..900,0..100,0..1', 'Nunito:wght@400;600;700'), v: { '--paper': '#fffdf8', '--ink': '#2b2d42', '--red': '#ef476f' } } }]
    ] },
  { seg: ['restaurante'], from: 43, strategy: 'apetite e pedido fácil',
    L: Object.assign({}, PIZZA_L, { cat: 'Restaurante', how: 'Como pedir' }),
    ch: [['#7f1d1d', '#fff1e6'], ['#365314', '#f7fee7'], ['#fef3c7', '#422006'], ['#1c1917', '#fafaf9']],
    set: [
      ['delivery', { key: 'balcao', name: 'Balcão · Pedido online', blurb: 'Jeito de app: categorias fixas, sacola e pedido pronto no WhatsApp.', affinity: 9.3, palette: ['#ffffff', '#1c1917', '#b45309', '#365314'], skin: { d: 'Plus Jakarta Sans', q: gf('Plus+Jakarta+Sans:wght@400;500;600;700'), v: { '--red': '#b45309', '--red2': '#92400e', '--basil': '#365314', '--soft': '#f7f4ef' } } }],
      ['brasa', { key: 'chama', name: 'Chama · Cinematográfico', blurb: 'Pratos em tela cheia, foto que cresce ao rolar e faixa do cardápio.', affinity: 8.9, palette: ['#0a0a0a', '#d62828', '#f7f3ee'], skin: { d: 'Oswald', q: gf('Oswald:wght@600;700', 'Manrope:wght@500;600;700;800'), v: { '--coal': '#0a0a0a', '--smoke': '#141414', '--ember': '#d62828', '--crust': '#f1c0b9', '--flour': '#f7f3ee' } } }],
      ['trattoria', { key: 'mesa', name: 'Mesa Posta · Clássico', blurb: 'Tradição: arco, cardápio em cartão, polaroides e selo da nota.', affinity: 8.5, palette: ['#3a2a1a', '#f6efe4', '#9a3412', '#b7894b'], skin: { d: 'Della Respira', b: 'Crimson Pro', q: gf('Della+Respira', 'Crimson+Pro:ital,wght@0,400;0,700;1,400'), v: { '--bottle': '#3a2a1a', '--ivory': '#f6efe4', '--paper': '#fcf8f1', '--tomato': '#9a3412', '--gold': '#b7894b', '--band': 'repeating-linear-gradient(90deg,var(--tomato) 0 22px,var(--paper) 22px 44px)' } } }],
      ['revista', { key: 'guia', name: 'Guia · Revista gastronômica', blurb: 'Capa de guia gastronômico e a casa contada como crítica.', affinity: 8.4, palette: ['#fffcf5', '#1c1917', '#b91c1c'], skin: { d: 'Fraunces', b: 'Instrument Sans', v: { '--paper': '#fffcf5', '--red': '#b91c1c' } } }],
      ['camadas', { key: 'sabores', name: 'Sabores · Imersivo', blurb: 'Pratos em círculos que se juntam e capítulos do cardápio ao pedido.', affinity: 8.2, palette: ['#f6ead3', '#7f1d1d', '#365314'], skin: { d: 'Young Serif', q: gf('Young+Serif', 'Figtree:wght@400;600;700'), v: { '--cta': '#b45309' } } }],
      ['local', { key: 'vizinho', name: 'Vizinho · Mapa primeiro', blurb: 'Abre no mapa: endereço, horário de hoje, rota, ligar e WhatsApp.', affinity: 8.1, palette: ['#ffffff', '#1c1917', '#b45309'], skin: { d: 'Sora', q: gf('Sora:wght@400;500;600;700'), v: { '--acc': '#b45309', '--soft': '#faf5ee' } } }]
    ] },
  { seg: ['contabilidade'], from: 49, strategy: 'clareza e tranquilidade; conversa inicial',
    L: Object.assign({}, L0, { cat: 'Contabilidade', house: 'O escritório', visit: 'Onde atendemos', how: 'Como começar', book: 'Marque uma conversa', pick: 'Assunto', send: 'Marcar pelo WhatsApp', msg: 'Quero marcar uma conversa.' }),
    ch: [['#0b3d2e', '#eef6f2'], ['#e8f0ec', '#0b3d2e'], ['#1e293b', '#f1f5f9'], ['#0f766e', '#ffffff']], periods: ['Manhã', 'Tarde'],
    set: [
      ['indice', { key: 'balanco', name: 'Balanço · Índice', blurb: 'Coluna fixa com contato e o índice dos serviços com pergunta direta.', affinity: 9.2, palette: ['#f5f6f8', '#13233d', '#b8933f'], skin: { d: 'Inter Tight', q: gf('Inter+Tight:wght@400;500;600;700'), v: { '--bg': '#f5f6f8', '--acc': '#1e3a5f', '--ink': '#13233d', '--line': '#d8dde6' } } }],
      ['agenda', { key: 'reuniao', name: 'Reunião · Agendamento', blurb: 'Marque uma conversa na primeira tela, com assunto e período.', affinity: 8.9, palette: ['#f6f7f5', '#0b3d2e', '#0f766e'], skin: { d: 'Spectral', b: 'Inter', q: gf('Spectral:wght@500;600', 'Inter:wght@400;500;700'), v: { '--bg': '#f6f7f5', '--ink': '#0b3d2e', '--acc': '#0f766e', '--acc2': '#dcebe5', '--card': '#ffffff', '--line': '#d7e0db', '--mut': '#55665e' } } }],
      ['revista', { key: 'relatorio', name: 'Relatório · Editorial', blurb: 'O escritório apresentado como relatório anual de revista de negócios.', affinity: 8.3, palette: ['#fbfbf8', '#0b1f17', '#0f766e'], skin: { d: 'Source Serif 4', b: 'Inter', q: gf('Source+Serif+4:opsz,wght@8..60,400..900', 'Inter:wght@400;500;600;700'), v: { '--paper': '#fbfbf8', '--ink': '#0b1f17', '--red': '#0f766e' } } }],
      ['local', { key: 'portaaberta', name: 'Porta Aberta · Mapa primeiro', blurb: 'Abre no mapa com endereço, horário de hoje e atalhos de contato.', affinity: 8.0, palette: ['#ffffff', '#0b3d2e', '#0f766e'], skin: { d: 'Manrope', q: gf('Manrope:wght@400;500;600;700'), v: { '--acc': '#0f766e', '--soft': '#eef5f2' } } }],
      ['fatia', { key: 'numeros', name: 'Em Dia · Tipografia ousada', blurb: 'Nome em letras enormes, faixas de serviços e colagem de fotos.', affinity: 7.7, palette: ['#f9d6ea', '#1b1f4b', '#d6246e'], skin: { d: 'Familjen Grotesk', b: 'Inter', q: gf('Familjen+Grotesk:wght@600;700', 'Inter:wght@400;500;600;700'), v: { '--mus': '#f9d6ea', '--esp': '#1b1f4b', '--tom': '#d6246e', '--cream': '#fff5fa' } } }],
      ['camadas', { key: 'etapas', name: 'Etapas · Narrativo', blurb: 'Capítulos do primeiro contato à conversa, com a cor mudando a cada etapa.', affinity: 7.9, palette: ['#eef3f0', '#0b3d2e', '#0f766e'], skin: { d: 'DM Serif Display', b: 'Inter', q: gf('DM+Serif+Display', 'Inter:wght@400;600;700'), v: { '--dough': '#eef3f0', '--crust': '#0b3d2e', '--ink': '#0b3d2e', '--cta': '#0f766e' } } }]
    ] },
  { seg: ['odontologia'], from: 55, strategy: 'segurança e sorriso; consulta simples de marcar',
    L: Object.assign({}, L0, { menu: 'Tratamentos', cat: 'Odontologia', house: 'O consultório', visit: 'Onde atendemos', unit: 'tratamentos', book: 'Agende sua consulta', pick: 'Tratamento', msg: 'Quero agendar uma consulta.' }),
    ch: [['#e0f2f1', '#073b4c'], ['#073b4c', '#e8fbfb'], ['#ffffff', '#073b4c'], ['#118ab2', '#ffffff']],
    set: [
      ['agenda', { key: 'sorriso', name: 'Sorriso · Agendamento', blurb: 'Consulta pedida na primeira tela, com tratamento e período.', affinity: 9.3, palette: ['#f3fbfb', '#073b4c', '#118ab2'], skin: { d: 'Outfit', b: 'Outfit', q: gf('Outfit:wght@400;500;600;700'), v: { '--bg': '#f3fbfb', '--ink': '#073b4c', '--acc': '#118ab2', '--acc2': '#d6f1f4', '--card': '#ffffff', '--line': '#d2e9ec', '--mut': '#4d6c77' } } }],
      ['indice', { key: 'prontuario', name: 'Prontuário · Índice', blurb: 'Coluna fixa com contato e os tratamentos em lista que abre.', affinity: 8.7, palette: ['#f5f8f8', '#073b4c', '#118ab2'], skin: { d: 'Figtree', q: gf('Figtree:wght@400;500;600;700'), v: { '--bg': '#f5f8f8', '--acc': '#118ab2', '--ink': '#073b4c' } } }],
      ['camadas', { key: 'cuidado', name: 'Cuidado · Imersivo', blurb: 'Fotos em círculos e capítulos claros até a consulta.', affinity: 8.3, palette: ['#e0f2f1', '#073b4c', '#118ab2'], skin: { d: 'Gloock', v: { '--dough': '#eef8f7', '--crust': '#073b4c', '--ink': '#073b4c', '--cta': '#118ab2' } } }],
      ['revista', { key: 'saude', name: 'Saúde · Revista', blurb: 'Capa de revista de saúde com o consultório como reportagem.', affinity: 8.0, palette: ['#ffffff', '#073b4c', '#ef476f'], skin: { d: 'Literata', b: 'Figtree', q: gf('Literata:opsz,wght@7..72,400..800', 'Figtree:wght@400;500;600;700'), v: { '--paper': '#fffdf6', '--ink': '#073b4c', '--red': '#ff7a59' } } }],
      ['local', { key: 'clinica', name: 'Clínica · Mapa primeiro', blurb: 'Abre no mapa com endereço, horário de hoje e atalhos para marcar.', affinity: 8.2, palette: ['#ffffff', '#073b4c', '#118ab2'], skin: { d: 'Lexend', q: gf('Lexend:wght@400;500;600;700'), v: { '--acc': '#118ab2', '--soft': '#eef8fa', '--ink': '#073b4c' } } }],
      ['brasa', { key: 'luz', name: 'Luz · Cinematográfico', blurb: 'Abertura em tela cheia com fotos trocando e faixa de tratamentos.', affinity: 7.6, palette: ['#06202a', '#5ad1e6', '#f0fbfc'], skin: { d: 'Big Shoulders Display', v: { '--coal': '#06202a', '--smoke': '#0b2f3b', '--ember': '#5ad1e6', '--crust': '#a8e8f1', '--flour': '#f0fbfc', '--mut': '#9fbcc4' } } }]
    ] },
  { seg: ['imobiliaria'], from: 61, strategy: 'desejo pelo imóvel e atendimento rápido',
    L: Object.assign({}, L0, { cat: 'Imobiliária', house: 'A imobiliária', how: 'Como falar conosco', book: 'Agende um atendimento', pick: 'Interesse', msg: 'Quero agendar um atendimento.' }),
    ch: [['#1f2a24', '#eef1ec'], ['#c9b79c', '#1f2a24'], ['#f5f1ea', '#1f2a24'], ['#5b6b4e', '#ffffff']], periods: ['Manhã', 'Tarde'],
    set: [
      ['brasa', { key: 'horizonte', name: 'Horizonte · Cinematográfico', blurb: 'Fotos em tela cheia, imagem que cresce ao rolar e faixa de serviços.', affinity: 9.0, palette: ['#0f1411', '#c9b79c', '#f5f1ea'], skin: { d: 'Cormorant SC', b: 'Manrope', q: gf('Cormorant+SC:wght@600;700', 'Manrope:wght@500;600;700;800'), v: { '--coal': '#0f1411', '--smoke': '#18201b', '--ember': '#c9b79c', '--crust': '#e6d9c3', '--flour': '#f5f1ea', '--mut': '#a7ab9f' } } }],
      ['revista', { key: 'morada', name: 'Morada · Revista de arquitetura', blurb: 'Capa de revista de casas e a imobiliária como matéria.', affinity: 8.8, palette: ['#f8f6f1', '#1f2a24', '#8c6d46'], skin: { d: 'Cormorant', b: 'Jost', q: gf('Cormorant:wght@500;700', 'Jost:wght@400;500;600;700'), v: { '--paper': '#f8f6f1', '--ink': '#1f2a24', '--red': '#8c6d46' } } }],
      ['indice', { key: 'escritura', name: 'Escritura · Índice', blurb: 'Coluna fixa com contato e os serviços em lista objetiva.', affinity: 8.4, palette: ['#f2f1ec', '#1f2a24', '#5b6b4e'], skin: { d: 'Hanken Grotesk', v: { '--bg': '#f2f1ec', '--acc': '#5b6b4e', '--ink': '#1f2a24' } } }],
      ['camadas', { key: 'chave', name: 'Chave · Imersivo', blurb: 'Fotos em círculos que se juntam e capítulos até o atendimento.', affinity: 8.2, palette: ['#f5f1ea', '#1f2a24', '#5b6b4e'], skin: { d: 'Marcellus', b: 'Figtree', q: gf('Marcellus', 'Figtree:wght@400;600;700'), v: { '--dough': '#f5f1ea', '--crust': '#1f2a24', '--ink': '#1f2a24', '--cta': '#5b6b4e' } } }],
      ['local', { key: 'endereco', name: 'Endereço · Mapa primeiro', blurb: 'Abre no mapa da região com atalhos para ligar, rota e WhatsApp.', affinity: 8.0, palette: ['#ffffff', '#1f2a24', '#5b6b4e'], skin: { d: 'Urbanist', q: gf('Urbanist:wght@400;500;600;700'), v: { '--acc': '#5b6b4e', '--soft': '#f1f3ee', '--ink': '#1f2a24' } } }],
      ['fatia', { key: 'planta', name: 'Planta · Tipografia ousada', blurb: 'Nome em letras enormes com fotos na linha e colagem assimétrica.', affinity: 7.8, palette: ['#e6dccb', '#1f2a24', '#8c6d46'], skin: { d: 'Bricolage Grotesque', v: { '--mus': '#e6dccb', '--esp': '#1f2a24', '--tom': '#8c6d46', '--cream': '#faf6ef' } } }]
    ] },
  { seg: ['academia'], from: 67, strategy: 'energia e primeiro contato sem atrito',
    L: Object.assign({}, L0, { menu: 'Modalidades', cat: 'Academia', house: 'A academia', how: 'Como começar', unit: 'modalidades', book: 'Agende uma visita', pick: 'Modalidade', msg: 'Quero conhecer a academia.' }),
    ch: [['#111111', '#d4ff3a'], ['#d4ff3a', '#111111'], ['#f2f2f2', '#111111'], ['#ff3d00', '#ffffff']],
    set: [
      ['brasa', { key: 'arrancada', name: 'Arrancada · Cinematográfico', blurb: 'Abertura escura com fotos em movimento e faixa das modalidades.', affinity: 9.2, palette: ['#0b0b0b', '#ff3d00', '#f2f2f2'], skin: { d: 'Big Shoulders Display', v: { '--coal': '#0b0b0b', '--smoke': '#151515', '--ember': '#ff3d00', '--crust': '#ffb199', '--flour': '#f2f2f2', '--mut': '#a3a3a3' } } }],
      ['fatia', { key: 'serie', name: 'Série · Tipografia ousada', blurb: 'Letras enormes, faixas em movimento e lista de modalidades com foto.', affinity: 8.9, palette: ['#d4ff3a', '#111111', '#ff3d00'], skin: { d: 'Anton', b: 'Space Grotesk', q: gf('Anton', 'Space+Grotesk:wght@400;500;600;700'), v: { '--mus': '#d4ff3a', '--esp': '#111111', '--tom': '#ff3d00', '--cream': '#f7ffe0' } } }],
      ['agenda', { key: 'treino', name: 'Treino · Agendamento', blurb: 'Escolha a modalidade e o período e marque a visita pelo WhatsApp.', affinity: 8.8, palette: ['#f4f4f2', '#111111', '#ff3d00'], skin: { d: 'Archivo Narrow', b: 'Archivo', q: gf('Archivo+Narrow:wght@600;700', 'Archivo:wght@400;500;700'), v: { '--bg': '#f4f4f2', '--ink': '#111111', '--acc': '#ff3d00', '--acc2': '#ececea', '--card': '#ffffff', '--line': '#dcdcd8', '--mut': '#5f5f5f' } } }],
      ['local', { key: 'quarteirao', name: 'Quarteirão · Mapa primeiro', blurb: 'Abre no mapa com horário de hoje, rota, ligar e WhatsApp.', affinity: 8.3, palette: ['#ffffff', '#111111', '#ff3d00'], skin: { d: 'Sora', q: gf('Sora:wght@400;500;600;700'), v: { '--acc': '#ff3d00', '--soft': '#f3f3f1', '--ink': '#111111' } } }],
      ['camadas', { key: 'evolucao', name: 'Evolução · Imersivo', blurb: 'Capítulos da primeira visita ao treino, com cores fortes por etapa.', affinity: 8.0, palette: ['#f2f2f2', '#111111', '#d4ff3a'], skin: { d: 'Bebas Neue', b: 'Figtree', q: gf('Bebas+Neue', 'Figtree:wght@400;600;700'), v: { '--dough': '#f2f2f2', '--crust': '#111111', '--ink': '#111111', '--cta': '#ff3d00' } } }],
      ['indice', { key: 'ficha', name: 'Ficha · Índice', blurb: 'Coluna fixa com contato e as modalidades em lista que abre.', affinity: 7.8, palette: ['#f0f0ee', '#111111', '#ff3d00'], skin: { d: 'Space Grotesk', q: gf('Space+Grotesk:wght@400;500;600;700'), v: { '--bg': '#f0f0ee', '--acc': '#ff3d00', '--ink': '#111111' } } }]
    ] }
  ];
  /* ---------- registro ----------
     ARCH: metadados de cada arquitetura (o que muda de verdade entre layouts).
     SEGS: para cada segmento, 6 arquiteturas DIFERENTES entre si, com pele própria (fontes, cores, rótulos).
     ids fixos: propostas antigas dependem deles. Pizzaria 7–12; demais a partir de 13, 6 por segmento. */
  const ARCH = {
    brasa: { fn: brasa, arch: 'cena de cinema com pin', motion: 'GSAP: SplitText no título, clip-path com pin, faixa horizontal com scrub; crossfade CSS', slots: ['hero', 'gallery', 'gallery', 'hero', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], perf: 'GSAP ~70 KB via CDN', sig: { hero: 'slideshow-tela-cheia', nav: 'menu-overlay', sections: ['cena-pin', 'faixa-horizontal', 'creditos'], photos: 'slides+pin+faixa', type: 'condensada-cartaz', motion: 'gsap-pin-scrub', commerce: 'cta-unico' } },
    trattoria: { fn: trattoria, arch: 'simetria clássica', motion: 'CSS: ornamentos desenhados, selo girando devagar', slots: ['hero', 'gallery', 'gallery', 'gallery', 'gallery', 'about'], perf: 'sem bibliotecas de animação', sig: { hero: 'arco-centro+selo', nav: 'centro-ornamentada', sections: ['faixa', 'carta', 'polaroides', 'historia', 'citacoes', 'visita'], photos: 'arco+polaroides', type: 'didone-vintage', motion: 'css-desenho', commerce: 'cardapio-cartao' } },
    delivery: { fn: delivery, arch: 'comércio com sacola', motion: 'microinterações, carrossel com setas', slots: ['hero', 'gallery', 'gallery', 'gallery', 'gallery'], perf: 'JS próprio ~3 KB', sig: { hero: 'compacto+carrossel', nav: 'barra-app+categorias', sections: ['categorias', 'itens', 'info', 'sacola'], photos: 'carrossel', type: 'sans-arredondada', motion: 'micro', commerce: 'sacola-whatsapp' } },
    revista: { fn: revista, arch: 'revista: capa, sumário, matéria, serviço', motion: 'GSAP: entrada do título, recorte das fotos com scrub', slots: ['hero', 'about', 'gallery', 'gallery', 'gallery'], perf: 'GSAP ~60 KB via CDN', sig: { hero: 'capa-revista', nav: 'sumario', sections: ['sumario', 'materia', 'ensaio', 'servico'], photos: 'capa+lateral-fixa+ensaio', type: 'serifa-editorial', motion: 'gsap-clip-scrub', commerce: 'chamadas-capa' } },
    fatia: { fn: fatia, arch: 'estúdio criativo tipográfico', motion: 'CSS marquee, foto que segue o cursor, entrada das palavras', slots: ['gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], perf: 'GSAP núcleo via CDN', sig: { hero: 'titulo-gigante-com-fotos', nav: 'linha-simples', sections: ['faixas', 'lista-gigante', 'colagem', 'fim'], photos: 'pilulas+colagem+cursor', type: 'grotesca-gigante', motion: 'marquee+cursor', commerce: 'botao-circular' } },
    camadas: { fn: camadas, arch: 'história em capítulos com mídia fixa', motion: 'GSAP: círculos com pin e scrub; cor e foto por capítulo', slots: ['hero', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], perf: 'GSAP ~60 KB via CDN', sig: { hero: 'circulos-orbita', nav: 'pontos-capitulos', sections: ['sobre', 'capitulos', 'pedido'], photos: 'orbita+midia-fixa', type: 'serifa-display', motion: 'gsap-pin-cor', commerce: 'capitulo-final' } },
    agenda: { fn: agenda, arch: 'reserva de horário na 1ª dobra', motion: 'microinterações (escolhas e botão)', slots: ['hero', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], perf: 'JS próprio ~1 KB, sem CDN', sig: { hero: 'titulo+cartao-agenda', nav: 'barra-simples', sections: ['agenda', 'servicos-foto', 'avaliacoes', 'info'], photos: 'capa+servicos', type: 'serifa-suave+sans', motion: 'micro', commerce: 'agenda-whatsapp' } },
    indice: { fn: indice, arch: 'grade suíça com coluna fixa e índice', motion: 'abrir/fechar nativo', slots: ['hero', 'gallery'], perf: 'sem JS', sig: { hero: 'coluna-fixa+apresentacao', nav: 'coluna-lateral', sections: ['apresentacao', 'indice', 'fotos', 'citacoes', 'visita'], photos: 'dupla', type: 'grotesca-unica', motion: 'nenhum', commerce: 'perguntar-por-servico' } },
    local: { fn: local, arch: 'mapa primeiro com cartão de chegada', motion: 'faixa de fotos com setas', slots: ['gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], perf: 'JS próprio ~1 KB', sig: { hero: 'mapa-tela-cheia+cartao', nav: 'nenhuma', sections: ['fotos', 'etiquetas', 'avaliacoes', 'fechamento'], photos: 'faixa-setas', type: 'geometrica-unica', motion: 'setas', commerce: 'ligar-rota-whatsapp' } }
  };
  const CH_WARM = [['#a3311f', '#fff3e8'], ['#2f5a3e', '#f1f5ec'], ['#efe1c4', '#3a2414'], ['#2a1a12', '#f7ebd8']];
  const SEGS = [
    { seg: ['pizzaria'], from: 7, L: PIZZA_L, ch: CH_WARM, set: [
      ['brasa', { key: 'brasa', name: 'Brasa · Cinematográfico', blurb: 'Capa em movimento, foto que cresce até a tela inteira e faixa presa ao scroll.', affinity: 9.0, palette: ['#120d0a', '#ff7a2f', '#e9b872', '#f4ece0'] }],
      ['trattoria', { key: 'trattoria', name: 'Trattoria · Vintage italiano', blurb: 'Clássico e artesanal: foto em arco, selo da nota, cardápio em cartão e polaroides.', affinity: 8.6, palette: ['#173a2a', '#f3ecdc', '#a8281f', '#b48a2c'] }],
      ['delivery', { key: 'delivery', name: 'Forno Express · Delivery', blurb: 'Jeito de app de pedidos: categorias, sacola e pedido pronto no WhatsApp.', affinity: 9.2, palette: ['#ffffff', '#24201d', '#d62f1f', '#1f7a3a'] }],
      ['revista', { key: 'capa', name: 'Capa · Revista', blurb: 'Primeira dobra como capa de revista e a casa contada como matéria.', affinity: 8.3, palette: ['#fdfcf9', '#191714', '#e0241b'] }],
      ['fatia', { key: 'fatia', name: 'Fatia · Tipografia ousada', blurb: 'Letras enormes com fotos dentro do título, faixas em movimento e colagem.', affinity: 8.1, palette: ['#f5c84b', '#2b1b12', '#d93a2b'] }],
      ['camadas', { key: 'camadas', name: 'Camadas · Imersivo', blurb: 'Fotos em círculos que se juntam ao rolar e capítulos que mudam a cor da página.', affinity: 8.4, palette: ['#f6ead3', '#a3311f', '#2f5a3e'] }]
    ] }
  ].concat(typeof SEG_CATALOG !== 'undefined' ? SEG_CATALOG : []);
  const LIC_ALL = LIC;
  SEGS.forEach(G => G.set.forEach(([arch, meta], k) => {
    const A = ARCH[arch], id = G.from + k;
    const S = Object.assign({ id, arch, L: G.L, ch: G.ch || CH_WARM, title: meta.name.split(' · ')[0], periods: G.periods }, meta.skin || {});
    T.register(Object.assign({ id, segments: G.seg, responsive: 'mobile-first; 1 coluna abaixo de ~860px', license: LIC_ALL, arch: A.arch, motion: A.motion, slots: A.slots, perf: A.perf, type: meta.skin && meta.skin.d ? meta.skin.d + ' + ' + (meta.skin.b || meta.skin.d) : FONTS[arch].join(' + '), strategy: meta.strategy || G.strategy || '', sig: Object.assign({}, A.sig, { art: meta.key }) }, meta, { render: lead => A.fn(lead, S) }));
  }));
}
if (typeof module !== 'undefined' && module.exports) module.exports = install;
else if (typeof TPL !== 'undefined') install(TPL);
})();
