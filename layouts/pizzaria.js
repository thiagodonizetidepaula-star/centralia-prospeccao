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
  function brasa(lead) {
    const d = data(lead, 7), p = d.photos, menu = menuOf(lead, d);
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
.hero::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 70% 110%,rgba(255,122,47,.38),transparent 55%),linear-gradient(180deg,rgba(18,13,10,.55),transparent 35%,rgba(18,13,10,.92))}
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
@media(max-width:760px){.top .ped{display:none}.say{font-size:22px}}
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
    const links = [menu.length ? ['#cardapio', 'Cardápio'] : null, ['#onde', 'Onde estamos'], [d.wa, d.cta]].filter(Boolean);
    return withHead(head(d, 'Brasa', 'family=Big+Shoulders+Display:wght@800;900&family=Manrope:wght@500;600;700;800', css), gsapHead(['ScrollTrigger', 'SplitText'])) + `<body>${ribbon(d, 7)}
<header class="top"><a class="nm" href="#top">${logoImg(d, 30)}<span>${esc(d.name)}</span></a><div class="r"><a class="ped" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a><button class="mbtn" aria-expanded="false" aria-controls="ov">${ic('menu')}<span>Menu</span></button></div></header>
<nav class="ov" id="ov" aria-label="Menu"><button class="mbtn x" aria-label="Fechar menu">${ic('x', 26)}</button>${links.map(([h, t]) => `<a href="${esc(h)}"${/^http/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a>`).join('')}</nav>
<header class="hero">${slides.map((s, i) => `<div class="sl">${img(s, d.name, '', i === 0)}</div>`).join('')}
<div class="cap"><h1>${esc(d.name)}</h1><p>${esc(d.hero)}. ${esc(d.sub)}</p><div class="acts"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></div></header>
${frame ? `<section class="scene"><div class="frame">${img(frame, d.name)}</div><p class="say">${esc(d.about)}</p></section>` : ''}
${strip.length ? `<section class="strip" id="cardapio"><h2>${menu.length ? 'Cardápio' : esc(d.city)}</h2><div class="track">${strip.map((s, i) => `<figure class="shot">${img(s, menu[i] ? menu[i].cat : d.name)}${menu[i] ? `<figcaption>${esc(menu[i].cat)}</figcaption>` : ''}</figure>`).join('')}</div></section>` : ''}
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
  function trattoria(lead) {
    const d = data(lead, 8), p = d.photos, menu = menuOf(lead, d), rv = d.reviews.slice(0, 2);
    const orn = `<svg class="orn" viewBox="0 0 240 24" aria-hidden="true"><path pathLength="1" d="M2 12h86M152 12h86M100 12c6-10 14-10 20 0s14 10 20 0M120 4v16"/></svg>`;
    const seal = ratingLine(d) ? `<a class="seal" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener" aria-label="${esc(ratingLine(d))}"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="c" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"/></defs><text><textPath href="#c">avaliações no Google · ${d.count} avaliações · nota ${fmtRating(d.rating)} ·</textPath></text></svg><b>${fmtRating(d.rating)}</b></a>` : '';
    const css = `:root{--bottle:#173a2a;--ivory:#f3ecdc;--paper:#fbf6ea;--tomato:#a8281f;--gold:#b48a2c;--ink:#2a231b;--mut:#6d6253}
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
.cloth{height:46px;background:repeating-conic-gradient(var(--tomato) 0 25%,var(--paper) 0 50%) 0 0/46px 46px;opacity:.9}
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
    return head(d, 'Trattoria', 'family=Abril+Fatface&family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400', css) + `<body>${ribbon(d, 8)}
<header class="mast w"><div style="display:flex;justify-content:center">${logoImg(d, 56)}</div><h1>${esc(d.name)}</h1><div class="k">${esc(d.category || 'Pizzaria')} em ${esc(d.city)}</div>${orn}
<nav class="links" aria-label="Seções">${menu.length ? '<a href="#carta">Cardápio</a>' : ''}<a href="#casa">A casa</a><a href="#visita">Visite-nos</a><a href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></nav></header>
<section class="w hero"><div class="side">${esc(d.hero)}.<br><a class="cta" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div><div>${p[0] ? `<div class="arch">${img(p[0], d.name, '', true)}</div>` : ''}</div><div class="side">${seal}</div></section>
<div class="cloth" aria-hidden="true"></div>
${menu.length ? `<section class="w"><div class="carta" id="carta"><h2>Cardápio</h2>${orn}${hasItems ? menu.map(c => `<div class="cat"><h3>${esc(c.cat)}</h3>${c.items.map(i => `<div><div class="it"><b>${esc(i.n)}</b><i></i><span>${price(i.p)}</span></div>${i.d ? `<small>${esc(i.d)}</small>` : ''}</div>`).join('')}</div>`).join('') : `<ul class="cats">${menu.map(c => `<li>${esc(c.cat)}</li>`).join('')}</ul>`}</div></section>` : ''}
${p.length > 1 ? `<div class="pol">${p.slice(1, 5).map(s => `<figure>${img(s, d.name)}</figure>`).join('')}</div>` : ''}
<section class="story" id="casa">${orn}<p>${esc(d.about)}</p></section>
${rv.length ? `<section class="quotes">${rv.map(r => `<div class="q"><div class="st">${stars(r.rating)}</div><blockquote>“${esc(r.text)}”</blockquote><cite>${esc(r.author || 'Cliente')}, no Google</cite></div>`).join('')}</section>` : ''}
<section class="w visit" id="visita"><div><h2>Visite-nos</h2><p>${esc(d.address)}${d.phone ? `<br><a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a>` : ''}</p>${hoursList(d)}${socialRow(d)}</div><div>${mapFrame(d)}</div></section>
<footer>${orn}${esc(d.name)} · ${d.year}</footer>${js}` + tail(d);
  }

  /* =====================================================================
     9 · FORNO EXPRESS — Modern Commerce (delivery)
     Cabeçalho de app, carrossel com setas, categorias fixas com destaque da seção atual, itens com "Adicionar",
     sacola que monta a mensagem do pedido no WhatsApp. Sem GSAP: só microinterações.
     ===================================================================== */
  function delivery(lead) {
    const d = data(lead, 9), p = d.photos, menu = menuOf(lead, d), wa = digits(lead);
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
    return head(d, 'Forno Express', 'family=Rubik:wght@400;500;600;700', css) + `<body>${ribbon(d, 9)}
<header class="bar"><div class="w"><a class="nm" href="#top">${logoImg(d, 34)}<span>${esc(d.name)}</span></a><button class="cartb" data-n="0" aria-label="Sacola">${ic('bag', 18)}<span>Sacola</span><span class="n">0</span></button></div></header>
<section class="w hero"><div><h1>${esc(d.name)}</h1><p>${esc(d.hero)}. ${esc(d.sub)}</p><div class="acts"><a class="b p" href="#cardapio">${menu.length ? 'Ver cardápio' : esc(d.cta)}</a>${d.phone ? `<a class="b o" href="tel:${esc(d.phone.replace(/\D/g, ''))}">${ic('phone', 18)}Ligar</a>` : ''}</div><div class="facts">${facts}</div></div>
${p.length ? `<div class="car" aria-roledescription="carrossel"><div class="vp">${p.slice(0, 5).map((s, i) => `<div class="sl">${img(s, d.name, '', i === 0)}</div>`).join('')}</div>${p.length > 1 ? `<div class="dots">${p.slice(0, 5).map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div><div class="nav"><button class="pv" aria-label="Foto anterior">${ic('left')}</button><button class="nx" aria-label="Próxima foto">${ic('right')}</button></div>` : ''}</div>` : ''}</section>
${menu.length ? `<nav class="chips" aria-label="Categorias"><div class="w">${menu.map(c => `<a href="#c-${slug(c.cat)}">${esc(c.cat)}</a>`).join('')}</div></nav>
<main class="w" id="cardapio">${menu.map((c, ci) => `<section class="sec" id="c-${slug(c.cat)}"><h2>${esc(c.cat)}</h2>${c.items.length ? `<div class="items">${c.items.map((it, ii) => `<div class="item"><div><h3>${esc(it.n)}</h3>${it.d ? `<p>${esc(it.d)}</p>` : ''}${price(it.p) ? `<b>${price(it.p)}</b>` : ''}</div><button class="add" data-add="${ci}-${ii}" aria-label="Adicionar ${esc(it.n)}">${ic('plus')}</button></div>`).join('')}</div>` : `<div class="catcta"><span>Pergunte as opções de ${esc(c.cat.toLowerCase())}</span><a class="b p" href="${esc(waLink(lead, d, 'Olá! Quais são as opções de ' + c.cat + '?'))}" target="_blank" rel="noopener">Perguntar</a></div>`}</section>`).join('')}</main>` : ''}
<section class="w info" id="onde">${d.hours.length ? `<div><h3>${ic('clock', 18)}Horários</h3>${hoursList(d)}</div>` : ''}<div><h3>${ic('pin', 18)}Endereço</h3><p style="margin:0">${esc(d.address || d.city)}</p>${d.phone ? `<p><a href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a></p>` : ''}${socialRow(d)}</div><div class="mapw">${mapFrame(d)}</div></section>
<div class="cart" role="region" aria-label="Seu pedido"><ul></ul><div style="display:flex;justify-content:space-between;margin-bottom:10px"><span>Total aproximado</span><b class="tot"></b></div><button class="b send">Enviar pedido pelo WhatsApp</button></div>
<footer>© ${d.year} ${esc(d.name)}</footer>${js}` + tail(d);
  }

  /* =====================================================================
     10 · CAPA — Magazine Editorial
     A primeira dobra é a capa de uma revista (masthead gigante sobre a foto, chamadas só com dados reais),
     depois um "sumário" e a matéria em colunas com revelação das fotos por recorte ligada ao scroll.
     ===================================================================== */
  function revista(lead) {
    const d = data(lead, 10), p = d.photos, menu = menuOf(lead, d), rv = d.reviews[0];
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
    const toc = [menu.length ? ['#materia', 'O cardápio', menu.length + ' categorias'] : null, ['#materia', 'A casa', d.city], rv ? ['#voz', 'Quem já provou', 'Avaliação no Google'] : null, ['#servico', 'Serviço', 'Endereço e horários']].filter(Boolean);
    const js = `<script>(function(){if(!window.gsap||!document.documentElement.classList.contains('gs'))return;gsap.registerPlugin(ScrollTrigger);
gsap.from('.mh h1',{yPercent:30,opacity:0,duration:1.2,ease:'power4.out'});gsap.from('.lines>*',{x:-30,opacity:0,duration:.8,stagger:.12,delay:.4,ease:'power3.out'});
gsap.utils.toArray('.essay .clip').forEach(function(el){gsap.to(el,{clipPath:'inset(0 0% 0 0)',ease:'none',scrollTrigger:{trigger:el,start:'top 85%',end:'top 35%',scrub:true}})});
addEventListener('load',function(){ScrollTrigger.refresh()})})()</script>`;
    const paras = String(d.about).split(/(?<=\.)\s+/);
    return withHead(head(d, 'Capa', 'family=Fraunces:opsz,wght,SOFT,WONK@9..144,400..900,0..100,0..1&family=Instrument+Sans:wght@400;500;600;700', css), gsapHead(['ScrollTrigger'])) + `<body>${ribbon(d, 10)}
<header class="cover"><div class="ph">${p[0] ? img(p[0], d.name, '', true) : ''}</div><div class="mh"><h1>${esc(d.name)}</h1><div class="iss"><span>${esc(d.category || 'Pizzaria')}</span><span>${esc(ed)}</span></div></div>
<div class="lines"><div class="big">${esc(d.hero)}</div>${lines.map(l => `<p>${esc(l)}</p>`).join('')}<a href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></header>
<nav class="toc" aria-label="Nesta página"><h2>Nesta página</h2><ol>${toc.map(([h, t, s]) => `<li><a href="${h}"><span>${esc(t)}</span><small>${esc(s)}</small></a></li>`).join('')}</ol></nav>
<article class="spread" id="materia"><div class="ph">${p[1] ? img(p[1], d.name) : ''}</div><div><div class="kick">${esc(d.city)}</div><h2>${esc(d.name)}</h2><p class="stand">${esc(paras[0] || d.about)}</p><div class="body">${paras.slice(1).map(x => `<p>${esc(x)}</p>`).join('') || `<p>${esc(d.sub)}</p>`}${menu.length ? `<p><b>No cardápio:</b> ${menu.map(c => esc(c.cat)).join(', ')}.</p>` : ''}</div>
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
  function fatia(lead) {
    const d = data(lead, 11), p = d.photos, menu = menuOf(lead, d);
    const words = String(d.name).split(/\s+/).filter(Boolean);
    const cats = menu.map(c => c.cat);
    const css = `:root{--mus:#f5c84b;--esp:#2b1b12;--tom:#d93a2b;--cream:#fff7e6}
body{background:var(--mus);color:var(--esp);font:17px/1.55 'Space Grotesk',system-ui,sans-serif}
.nav{display:flex;justify-content:space-between;align-items:center;padding:18px clamp(16px,3vw,36px)}.nav a{text-decoration:none}.nav .nm{display:flex;gap:10px;align-items:center;font-weight:700}
.nav .r{display:flex;gap:18px;font-weight:600}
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
@media(max-width:820px){.nav .r .hl{display:none}.end{grid-template-columns:1fr}.col{height:120vw}.peek{display:none}}
@media(prefers-reduced-motion:reduce){.mq div,.circ svg{animation:none}}`;
    const cphotos = p.slice(0, 3), rest = p.slice(3, 6);
    const lineA = words.slice(0, Math.ceil(words.length / 2)), lineB = words.slice(Math.ceil(words.length / 2));
    const js = `<script>(function(){var pk=document.querySelector('.peek');if(pk&&matchMedia('(pointer:fine)').matches){var im=pk.querySelector('img'),x=0,y=0,tx=0,ty=0,raf;function loop(){x+=(tx-x)*.18;y+=(ty-y)*.18;pk.style.left=x+'px';pk.style.top=y+'px';raf=requestAnimationFrame(loop)}
document.querySelectorAll('.list a[data-img]').forEach(function(a){a.addEventListener('pointerenter',function(){im.src=a.dataset.img;pk.classList.add('on');if(!raf)loop()});a.addEventListener('pointerleave',function(){pk.classList.remove('on')})});addEventListener('pointermove',function(e){tx=e.clientX;ty=e.clientY},{passive:true})}
if(!window.gsap||!document.documentElement.classList.contains('gs'))return;gsap.from('.big .wd,.big .pill',{yPercent:120,rotate:6,opacity:0,duration:1,stagger:.08,ease:'power4.out'});gsap.from('.circ',{scale:0,rotate:-90,duration:.9,delay:.6,ease:'back.out(1.6)'})})()</script>`;
    const pill = (s) => s ? `<span class="pill">${img(s, d.name, '', true)}</span>` : '';
    const listItems = (cats.length ? cats : []).slice(0, 6);
    return withHead(head(d, 'Fatia', 'family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Space+Grotesk:wght@400;500;600;700', css), gsapHead([])) + `<body>${ribbon(d, 11)}
<nav class="nav"><a class="nm" href="#top">${logoImg(d, 30)}<span>${esc(d.name)}</span></a><div class="r">${listItems.length ? '<a class="hl" href="#cardapio">Cardápio</a>' : ''}<a href="#onde">Onde estamos</a></div></nav>
<header><h1 class="big"><span class="ln">${lineA.map(w => `<span class="wd">${esc(w)}</span>`).join('')}${pill(cphotos[0])}</span>${lineB.length ? `<span class="ln">${pill(cphotos[1])}${lineB.map(w => `<span class="wd">${esc(w)}</span>`).join('')}</span>` : ''}</h1></header>
<div class="lead"><p>${esc(d.hero)}. ${esc(d.sub)}</p><a class="circ" href="${esc(d.wa)}" target="_blank" rel="noopener"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><path id="cc" d="M50,50 m-40,0 a40,40 0 1,1 80,0 a40,40 0 1,1 -80,0"/></defs><text><textPath href="#cc">${esc(d.cta)} · ${esc(d.cta)} ·</textPath></text></svg><span>${esc(d.cta.split(' ')[0])}</span></a></div>
${cats.length ? `<div class="mq" aria-hidden="true"><div>${cats.concat(cats).map(c => `<span>${esc(c)}</span>`).join('')}</div><div>${cats.concat(cats).map(c => `<span>${esc(c)}</span>`).join('')}</div></div><div class="mq b" aria-hidden="true"><div>${[d.city, d.category || 'Pizzaria'].concat([d.city, d.category || 'Pizzaria']).map(c => `<span>${esc(c)}</span>`).join('')}</div><div>${[d.city, d.category || 'Pizzaria'].concat([d.city, d.category || 'Pizzaria']).map(c => `<span>${esc(c)}</span>`).join('')}</div></div>` : ''}
${listItems.length ? `<section class="list" id="cardapio">${listItems.map((c, i) => `<a href="${esc(waLink(lead, d, 'Olá! Quero saber das opções de ' + c + '.'))}" target="_blank" rel="noopener"${p[i % Math.max(1, p.length)] ? ` data-img="${esc(p[i % p.length])}"` : ''}><span>${esc(c)}</span><small>Perguntar no WhatsApp</small></a>`).join('')}</section><div class="peek" aria-hidden="true"><img alt=""></div>` : ''}
${rest.length ? `<section class="col">${rest.map(s => `<figure>${img(s, d.name)}</figure>`).join('')}</section>` : ''}
<section class="end" id="onde"><h2>${esc(d.city)}</h2><div class="info"><p style="margin:0">${esc(d.address || '')}${d.phone ? `<br>${esc(d.phone)}` : ''}</p>${hoursList(d)}${ratingLine(d) ? `<p>${stars(d.rating)} ${esc(ratingLine(d))}</p>` : ''}${socialRow(d)}</div></section>
<footer><span>${esc(d.name)}</span><span>${d.year}</span></footer>${js}` + tail(d);
  }

  /* =====================================================================
     12 · CAMADAS — Interactive Storytelling / Immersive
     Capa com fotos em círculos que se juntam numa composição ao rolar (profundidade), depois capítulos:
     coluna de imagens fixa à esquerda que troca conforme o capítulo e a cor de fundo que muda a cada etapa.
     ===================================================================== */
  function camadas(lead) {
    const d = data(lead, 12), p = d.photos, menu = menuOf(lead, d);
    const orbit = p.slice(1, 5), media = p.slice(5, 9).length ? p.slice(5, 9) : p.slice(0, 4);
    const chapters = [
      menu.length ? { id: 'cardapio', bg: '#a3311f', fg: '#fff3e8', t: 'Cardápio', html: `<ul class="cl">${menu.map(c => `<li>${esc(c.cat)}${c.items.length ? `<small>${c.items.slice(0, 4).map(i => esc(i.n)).join(', ')}</small>` : ''}</li>`).join('')}</ul>` } : null,
      { id: 'onde', bg: '#2f5a3e', fg: '#f1f5ec', t: 'Onde estamos', html: `<p class="lg">${esc(d.address || d.city)}</p><a class="lk" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener">Abrir no mapa</a>` },
      d.hours.length ? { id: 'quando', bg: '#efe1c4', fg: '#3a2414', t: 'Quando', html: hoursList(d) } : null,
      { id: 'pedido', bg: '#2a1a12', fg: '#f7ebd8', t: 'Como pedir', html: `<p class="lg">${esc(d.sub)}</p><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a>${d.phone ? `<p style="margin-top:16px"><a class="lk" href="tel:${esc(d.phone.replace(/\D/g, ''))}">${esc(d.phone)}</a></p>` : ''}${socialRow(d)}` }
    ].filter(Boolean);
    const css = `:root{--dough:#f6ead3;--crust:#7a451f;--ink:#2b1a10}
body{background:var(--dough);color:var(--ink);font:18px/1.65 'Figtree',system-ui,sans-serif;transition:background-color .7s ease,color .7s ease}
h1,h2{font-family:'Gloock',Georgia,serif;font-weight:400;line-height:.95;margin:0}
.nav{position:fixed;top:16px;left:16px;right:16px;z-index:40;display:flex;justify-content:space-between;align-items:center;pointer-events:none}
.nav>*{pointer-events:auto}.nav .nm{display:flex;align-items:center;gap:10px;background:var(--dough);color:var(--ink);padding:8px 14px 8px 8px;border-radius:999px;text-decoration:none;font-weight:700;box-shadow:0 6px 20px -12px rgba(0,0,0,.5)}
.dotsn{display:flex;gap:8px;background:var(--dough);padding:10px 12px;border-radius:999px}.dotsn a{width:10px;height:10px;border-radius:50%;background:var(--crust);opacity:.3;transition:opacity .3s,transform .3s}.dotsn a.on{opacity:1;transform:scale(1.3)}
.intro{position:relative;height:100svh;min-height:640px;display:grid;place-items:center;overflow:hidden;text-align:center}
.core{position:relative;width:min(64vmin,560px);aspect-ratio:1;border-radius:50%;overflow:hidden;box-shadow:0 40px 90px -40px rgba(43,26,16,.7)}.core img{width:100%;height:100%;object-fit:cover}
.orb{position:absolute;border-radius:50%;overflow:hidden;width:min(20vmin,180px);aspect-ratio:1;box-shadow:0 20px 50px -24px rgba(43,26,16,.7)}.orb img{width:100%;height:100%;object-fit:cover}
.o1{left:8%;top:14%}.o2{right:9%;top:10%;width:min(15vmin,130px)}.o3{left:13%;bottom:10%;width:min(14vmin,120px)}.o4{right:12%;bottom:14%}
.ttl{position:absolute;z-index:3;left:0;right:0;bottom:7vh;padding:0 20px}.ttl h1{font-size:${fit(d,8.5,170)};text-shadow:0 2px 30px rgba(246,234,211,.9)}.ttl p{margin:10px auto 0;max-width:34em}
.story{display:grid;grid-template-columns:1fr 1fr;gap:0}
.media{position:sticky;top:0;height:100svh;overflow:hidden}.media figure{position:absolute;inset:0;margin:0;opacity:0;transition:opacity .9s ease,transform 1.4s cubic-bezier(.22,.61,.36,1);transform:scale(1.06)}.media figure.on{opacity:1;transform:none}.media img{width:100%;height:100%;object-fit:cover}
.chs{padding:0 clamp(20px,5vw,80px)}.ch{min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:80px 0}
.ch h2{font-size:clamp(46px,6vw,92px);margin-bottom:26px}.lg{font-size:clamp(22px,2.2vw,30px);line-height:1.35;margin:0 0 18px}
.cl{list-style:none;padding:0;margin:0}.cl li{font:400 clamp(26px,3vw,40px)/1.2 'Gloock';padding:10px 0;border-bottom:1px solid currentColor}.cl small{display:block;font:400 15px 'Figtree';opacity:.75;margin-top:4px}
.hrs{list-style:none;padding:0;margin:0;font-size:20px}.hrs li{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid currentColor}.hrs span{text-transform:capitalize}
.lk{color:inherit;font-weight:600}.btn{display:inline-flex;align-items:center;min-height:56px;padding:0 30px;border-radius:999px;background:#e8642c;color:#fff;font-weight:700;text-decoration:none;margin-top:8px;transition:transform .25s cubic-bezier(.23,1,.32,1)}.btn:active{transform:scale(.97)}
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
    return withHead(head(d, 'Camadas', 'family=Gloock&family=Figtree:wght@400;600;700', css), gsapHead(['ScrollTrigger'])) + `<body>${ribbon(d, 12)}
<nav class="nav" aria-label="Capítulos"><a class="nm" href="#top">${logoImg(d, 30)}<span>${esc(d.name)}</span></a><div class="dotsn">${chapters.map(c => `<a href="#${c.id}" aria-label="${esc(c.t)}"></a>`).join('')}</div></nav>
<header class="intro">${p[0] ? `<div class="core">${img(p[0], d.name, '', true)}</div>` : ''}${orbit.map((s, i) => `<div class="orb o${i + 1}">${img(s, d.name)}</div>`).join('')}<div class="ttl"><h1>${esc(d.name)}</h1><p>${esc(d.hero)}.</p></div></header>
<section class="about"><p>${esc(d.about)}</p></section>
<section class="story"><div class="media" aria-hidden="true">${media.map((s, i) => `<figure class="${i ? '' : 'on'}">${img(s, '')}</figure>`).join('')}</div><div class="chs">${chapters.map(c => `<article class="ch" id="${c.id}"><h2>${esc(c.t)}</h2>${c.html}</article>`).join('')}</div></section>
<footer>© ${d.year} ${esc(d.name)}</footer>${js}${belowRibbon('.nav')}` + tail(d);
  }

  /* ---------- registro ---------- */
  const common = { segments: BASE_SEG, responsive: 'mobile-first; 1 coluna < 820–860px', license: LIC };
  T.register(Object.assign({ id: 7, key: 'brasa', name: 'Brasa · Cinematográfico', blurb: 'Capa em movimento, foto que cresce até a tela inteira e faixa presa ao scroll.', arch: 'cena de cinema com pin', type: 'Big Shoulders Display + Manrope', palette: ['#120d0a', '#1d1611', '#ff7a2f', '#e9b872', '#f4ece0'], motion: 'GSAP: SplitText no título, clip-path com pin, faixa horizontal com scrub; crossfade CSS', slots: ['hero', 'gallery', 'gallery', 'hero', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], strategy: 'desejo pela imagem + um botão de pedido sempre visível', perf: 'GSAP ~70 KB via CDN, imagens WebP 800/1600', affinity: 9.0, sig: { hero: 'slideshow-tela-cheia', nav: 'menu-overlay', sections: ['cena-pin', 'faixa-horizontal', 'creditos'], photos: 'slides+pin+faixa', type: 'condensada-cartaz', motion: 'gsap-pin-scrub', art: 'cinema-brasa', commerce: 'cta-unico' }, render: brasa }, common));
  T.register(Object.assign({ id: 8, key: 'trattoria', name: 'Trattoria · Vintage italiano', blurb: 'Clássico e artesanal: foto em arco, selo da nota, cardápio em cartão e polaroides.', arch: 'simetria clássica', type: 'Abril Fatface + Libre Caslon', palette: ['#173a2a', '#f3ecdc', '#fbf6ea', '#a8281f', '#b48a2c'], motion: 'CSS: ornamentos desenhados, selo girando devagar', slots: ['hero', 'gallery', 'gallery', 'gallery', 'gallery', 'about'], strategy: 'tradição e confiança; cardápio legível', perf: 'sem bibliotecas de animação', affinity: 8.6, sig: { hero: 'arco-centro+selo', nav: 'centro-ornamentada', sections: ['xadrez', 'carta', 'polaroides', 'historia', 'citacoes', 'visita'], photos: 'arco+polaroides', type: 'didone-vintage+caslon', motion: 'css-desenho', art: 'trattoria-vintage', commerce: 'cardapio-cartao' }, render: trattoria }, common));
  T.register(Object.assign({ id: 9, key: 'delivery', name: 'Forno Express · Delivery', blurb: 'Jeito de app de pedidos: categorias, sacola e pedido pronto no WhatsApp.', arch: 'comércio com sacola', type: 'Rubik', palette: ['#ffffff', '#24201d', '#d62f1f', '#1f7a3a', '#f6f3ef'], motion: 'microinterações (botões, sacola), carrossel com setas', slots: ['hero', 'gallery', 'gallery', 'gallery', 'gallery'], strategy: 'pedido em 3 toques; mensagem montada', perf: 'JS próprio ~3 KB, sem CDN de animação', affinity: 9.2, sig: { hero: 'compacto+carrossel', nav: 'barra-app+categorias', sections: ['categorias', 'itens', 'info', 'sacola'], photos: 'carrossel', type: 'sans-arredondada', motion: 'micro', art: 'app-delivery', commerce: 'sacola-whatsapp' }, render: delivery }, common));
  T.register(Object.assign({ id: 10, key: 'capa', name: 'Capa · Revista', blurb: 'Primeira dobra como capa de revista e a casa contada como matéria.', arch: 'revista: capa, sumário, matéria, serviço', type: 'Fraunces + Instrument Sans', palette: ['#fdfcf9', '#191714', '#e0241b', '#6b655d', '#d8d2c8'], motion: 'GSAP: entrada do título, revelação das fotos por recorte com scrub', slots: ['hero', 'about', 'gallery', 'gallery', 'gallery'], strategy: 'credibilidade editorial + dados reais em chamadas', perf: 'GSAP ~60 KB via CDN', affinity: 8.3, sig: { hero: 'capa-revista', nav: 'sumario', sections: ['sumario', 'materia', 'ensaio', 'servico'], photos: 'capa+lateral-fixa+ensaio', type: 'fraunces-wonk', motion: 'gsap-clip-scrub', art: 'revista-gastronomia', commerce: 'chamadas-capa' }, render: revista }, common));
  T.register(Object.assign({ id: 11, key: 'fatia', name: 'Fatia · Tipografia ousada', blurb: 'Letras enormes com fotos dentro do título, faixas em movimento e colagem.', arch: 'estúdio criativo tipográfico', type: 'Bricolage Grotesque + Space Grotesk', palette: ['#f5c84b', '#2b1b12', '#d93a2b', '#fff7e6'], motion: 'CSS marquee, foto que segue o cursor, entrada das palavras (GSAP opcional)', slots: ['gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], strategy: 'marca memorável; categorias levam ao WhatsApp', perf: 'GSAP núcleo ~70 KB via CDN', affinity: 8.1, sig: { hero: 'titulo-gigante-com-fotos', nav: 'linha-simples', sections: ['faixas', 'lista-gigante', 'colagem', 'fim'], photos: 'pilulas+colagem+cursor', type: 'bricolage-gigante', motion: 'marquee+cursor', art: 'estudio-ousado', commerce: 'botao-circular' }, render: fatia }, common));
  T.register(Object.assign({ id: 12, key: 'camadas', name: 'Camadas · Imersivo', blurb: 'Fotos em círculos que se juntam ao rolar e capítulos que mudam a cor da página.', arch: 'história em capítulos com mídia fixa', type: 'Gloock + Figtree', palette: ['#f6ead3', '#a3311f', '#2f5a3e', '#efe1c4', '#2a1a12'], motion: 'GSAP: composição de círculos com pin e scrub; troca de cor e de foto por capítulo', slots: ['hero', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], strategy: 'conduz até o pedido no último capítulo', perf: 'GSAP ~60 KB via CDN', affinity: 8.4, sig: { hero: 'circulos-orbita', nav: 'pontos-capitulos', sections: ['sobre', 'capitulos', 'pedido'], photos: 'orbita+midia-fixa', type: 'gloock+figtree', motion: 'gsap-pin-cor', art: 'imersivo-ingredientes', commerce: 'capitulo-pedido' }, render: camadas }, common));
}
if (typeof module !== 'undefined' && module.exports) module.exports = install;
else if (typeof TPL !== 'undefined') install(TPL);
})();
