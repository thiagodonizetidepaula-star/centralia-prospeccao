/* ===== Modelos "Dark Agency" e "Editorial claro" (arquivos de site por lead) =====
   Gerados sem IA, a partir dos dados reais do lead (TPL.h.data). Entram em lead.siteFiles pelo botão
   "Gerar 2 modelos grátis" da ficha. Fotos marcadas com data-foto="n" e logo com data-logo: o servidor troca
   pelas imagens reais do lead ao publicar. Nada inventado: sem dado → a seção some (rules/copy.md).
   Referência do Pinterest: só o título/descrição públicos do pin ajustam cor e tema (palavras-chave). */
(function () {
  const T = typeof TPL !== 'undefined' ? TPL : null;
  if (!T) return;
  const { esc } = T.h;
  const okHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
  const slugOf = s => String(s || 'site').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site';

  const RULES = [
    [/dark|escuro|preto|black|noir|neon|tech|tecnolog/i, { theme: 'dark' }],
    [/light|claro|branco|clean|minimal|minimalista|white/i, { theme: 'light' }],
    [/luxo|luxury|premium|elegan|gold|dourad/i, { accent: '#c9a24b' }],
    [/natur|verde|green|eco|organic/i, { accent: '#3f8f5f' }],
    [/rosa|pink|feminin|beauty|beleza/i, { accent: '#c9788e' }],
    [/azul|blue|corporat|business/i, { accent: '#438cf1' }],
    [/laranja|orange|vibrant|colorful|colorido/i, { accent: '#f08a24' }],
    [/bold|impact|forte|urban|street/i, { sharp: true }]
  ];
  function styleOf(meta) {
    const text = [meta && meta.title, meta && meta.description].filter(Boolean).join(' ');
    const out = {};
    RULES.forEach(([re, patch]) => { if (re.test(text)) Object.assign(out, patch); });
    return out;
  }

  const SVG_PH = n => 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="${['#d8c4a4', '#e9edf2', '#d9d4c3', '#dfe7f3'][(n - 1) % 4]}"/><circle cx="400" cy="300" r="90" fill="#8a97aa" opacity=".45"/></svg>`);
  const photo = (d, n, cls, alt) => `<img class="${cls}" data-foto="${n}" src="${esc(d.photos[n - 1] || SVG_PH(n))}" alt="${esc(alt)}" loading="${n === 1 ? 'eager' : 'lazy'}">`;
  const IC = ['<path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/>', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/>', '<path d="M12 2l3 6 6 1-4.5 4.5L18 20l-6-3-6 3 1.5-6.5L3 9l6-1z"/>'];
  const icon = (i, c) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[i % 4]}</svg>`;
  const BASE = '*{box-sizing:border-box;margin:0}html{scroll-behavior:smooth}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--tx);line-height:1.55;-webkit-font-smoothing:antialiased}a{color:inherit;text-decoration:none}img{max-width:100%;display:block}.w{width:min(1200px,90%);margin-inline:auto}a:focus-visible{outline:2px solid var(--ac);outline-offset:3px}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}';
  const shell = (d, css, body) => `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="prospecta-empresa" content="${esc(d.name)}"><title>${esc(d.name)}${d.category ? ' | ' + esc(d.category) : ''}</title><meta name="description" content="${esc(d.about.slice(0, 150))}"><style>${css}</style></head><body>${body}</body></html>`;
  const brandMark = d => d.logo ? `<img data-logo src="${esc(d.logo)}" alt="${esc(d.name)}" style="height:38px;width:auto">` : esc(d.name);
  const contactLinks = d => [d.wa && d.wa !== '#contato' ? [d.waLabel, d.wa] : null, d.phone ? [d.phone, 'tel:' + d.phone.replace(/\D/g, '')] : null, d.mapsUrl ? ['Como chegar', d.mapsUrl] : null].filter(Boolean);
  const sec = d => d.services.slice(0, 4).map(s => s[0]).filter(Boolean);

  function dark(d, st, accent) {
    const ac = accent || '#e4bb00', bl = '#438cf1', r = st.sharp ? '4px' : '8px', svc = sec(d);
    const links = contactLinks(d);
    const caps = svc.map((s, i) => `<article class="cap"><div class="cap__top">${photo(d, i + 2, '', s)}</div><span class="cap__ic" style="background:${ac}">${icon(i, '#0c1420')}</span><div class="cap__b"><h3>${esc(s)}</h3></div><a class="cap__go" href="${esc(d.wa)}" aria-label="Falar sobre ${esc(s)}">→</a></article>`).join('');
    const css = BASE + `:root{--bg:#0c1420;--tx:#f4f6fa;--mu:#b0b9c9;--sf:#102238;--sf2:#09264d;--bd:#20334c;--ac:${ac};--bl:${bl};--r:${r}}` +
      'header{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:22px 0}.logo{font-weight:700;font-size:21px}.btn{display:inline-flex;align-items:center;min-height:46px;padding:0 22px;background:var(--bl);color:#fff;border-radius:var(--r);font-weight:600;font-size:14px;letter-spacing:.03em;text-transform:uppercase}' +
      '.hero{background:radial-gradient(ellipse at 76% 48%,rgba(35,104,216,.42),rgba(7,35,75,.24) 28%,transparent 58%),linear-gradient(120deg,#07162c,#030a15 65%,#07162c)}.hero .w{display:grid;grid-template-columns:1.1fr .9fr;gap:32px;align-items:center;min-height:540px;padding-bottom:40px}' +
      '.eyebrow{color:var(--mu);font-size:13px}h1{font-size:clamp(32px,4.4vw,58px);line-height:1.08;letter-spacing:-.03em;margin:14px 0 18px}.lead{color:var(--mu);max-width:50ch;margin-bottom:26px}.hero__img{justify-self:center;width:min(420px,100%);aspect-ratio:1;object-fit:cover;border-radius:50%;box-shadow:0 0 90px rgba(35,104,216,.45)}' +
      '.band{background:#000;padding:30px 0;text-align:center}.band ul{display:flex;flex-wrap:wrap;gap:12px 36px;justify-content:center;list-style:none;color:var(--mu);font-weight:600}' +
      '.about{padding:80px 0;background:linear-gradient(135deg,#111f30,#0c1420 65%)}h2{font-size:clamp(28px,3.6vw,42px);line-height:1.15;letter-spacing:-.02em}.bento{display:grid;gap:20px;margin-top:36px;grid-template-columns:1fr 1fr}.card{background:var(--sf);border-radius:20px;padding:30px}.card.blue{background:var(--sf2)}.card h3{font-size:24px;margin-bottom:10px}.card p{color:var(--mu)}' +
      '.svc{padding:80px 0;background:linear-gradient(180deg,#0c1420,#000)}.caps{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:20px;margin-top:40px}.cap{position:relative;background:var(--sf2);border-radius:999px 999px 120px 120px;display:flex;flex-direction:column;min-height:420px;transition:transform .3s}.cap:hover{transform:translateY(-4px)}.cap__top{border-radius:999px 999px 0 0;height:190px;overflow:hidden}.cap__top img{width:100%;height:100%;object-fit:cover}.cap__ic{position:absolute;top:190px;left:50%;transform:translate(-50%,-50%);width:58px;height:58px;border-radius:50%;display:grid;place-items:center}.cap__b{padding:50px 26px 70px;text-align:center}.cap__b h3{font-size:19px}.cap__go{position:absolute;bottom:-14px;left:50%;transform:translateX(-50%);width:46px;height:46px;border-radius:50%;background:var(--bl);display:grid;place-items:center;font-size:20px}' +
      'footer{padding:34px 0;border-top:1px solid var(--bd);color:var(--mu);font-size:14px}footer .w{display:flex;flex-wrap:wrap;gap:18px 40px;justify-content:space-between}footer ul{display:flex;flex-wrap:wrap;gap:14px 22px;list-style:none}footer a:hover{color:#fff}@media(max-width:820px){.hero .w{grid-template-columns:1fr}.bento{grid-template-columns:1fr}}';
    const body = `<header class="w"><a class="logo" href="#">${brandMark(d)}</a><a class="btn" href="${esc(d.wa)}">${esc(d.waLabel === 'Ligar' ? 'Ligar agora' : 'Falar no WhatsApp')}</a></header>` +
      `<section class="hero"><div class="w"><div><p class="eyebrow">${esc(d.category || d.name)}${d.city ? ' · ' + esc(d.city) : ''}</p><h1>${esc(d.hero)}</h1><p class="lead">${esc(d.sub)}</p><a class="btn" href="${esc(d.wa)}">${esc(d.cta)}</a></div>${photo(d, 1, 'hero__img', d.name)}</div></section>` +
      (svc.length ? `<section class="band"><div class="w"><ul>${svc.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div></section>` : '') +
      `<section class="about" id="sobre"><div class="w"><h2>${esc(d.name)}</h2><div class="bento"><div class="card"><h3>Sobre</h3><p>${esc(d.about)}</p></div><div class="card blue"><h3>Onde estamos</h3><p>${esc(d.address || d.city)}</p></div></div></div></section>` +
      (svc.length ? `<section class="svc" id="servicos"><div class="w"><h2>Serviços</h2><div class="caps">${caps}</div></div></section>` : '') +
      `<footer id="contato"><div class="w"><span>© ${d.year} ${esc(d.name)}${d.address ? ' · ' + esc(d.address) : ''}</span><ul>${links.map(([t, h]) => `<li><a href="${esc(h)}">${esc(t)}</a></li>`).join('')}</ul></div></footer>`;
    return shell(d, css, body);
  }

  function editorial(d, st, accent) {
    const ac = accent || '#1f5f4a', r = st.sharp ? '4px' : '16px', svc = sec(d), links = contactLinks(d);
    const css = BASE + `:root{--bg:#f7f4ee;--tx:#1d2420;--mu:#5d6862;--ac:${ac};--r:${r}}` +
      'header{display:flex;justify-content:space-between;align-items:center;padding:24px 0;border-bottom:1px solid #ddd6c8}.logo{font-family:Georgia,serif;font-size:24px;font-weight:700}.btn{display:inline-flex;align-items:center;min-height:46px;padding:0 24px;background:var(--ac);color:#fff;border-radius:999px;font-weight:600}' +
      '.hero{padding:80px 0 60px;display:grid;grid-template-columns:1.2fr .8fr;gap:40px;align-items:center}.eyebrow{text-transform:uppercase;letter-spacing:.14em;font-size:12px;color:var(--ac);font-weight:700}h1{font-family:Georgia,serif;font-size:clamp(34px,4.8vw,64px);line-height:1.06;letter-spacing:-.02em;margin:16px 0 22px}.lead{color:var(--mu);max-width:50ch;margin-bottom:28px}.hero__img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:var(--r)}' +
      '.about{padding:50px 0;border-top:1px solid #ddd6c8;display:grid;grid-template-columns:1fr 1fr;gap:40px}.about h2,.list h2{font-family:Georgia,serif;font-size:clamp(26px,3.4vw,40px)}.about p{color:var(--mu)}.list{padding:60px 0;border-top:1px solid #ddd6c8}.list ul{list-style:none;padding:0;margin-top:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}.list li{display:flex;gap:18px;background:#fff;border:1px solid #e3dccd;border-radius:var(--r);padding:24px}.list span{font-family:Georgia,serif;font-size:28px;color:var(--ac)}.list h3{font-size:18px}' +
      'footer{padding:30px 0;border-top:1px solid #ddd6c8;color:var(--mu);font-size:14px;display:flex;flex-wrap:wrap;gap:14px 28px;justify-content:space-between}footer a{font-weight:600}@media(max-width:820px){.hero,.about{grid-template-columns:1fr}.hero{padding:44px 0}}';
    const body = `<div class="w"><header><a class="logo" href="#">${brandMark(d)}</a><a class="btn" href="${esc(d.wa)}">${esc(d.cta)}</a></header>` +
      `<section class="hero"><div><p class="eyebrow">${esc(d.category || '')}${d.city ? ' · ' + esc(d.city) : ''}</p><h1>${esc(d.hero)}</h1><p class="lead">${esc(d.sub)}</p><a class="btn" href="${esc(d.wa)}">${esc(d.cta)}</a></div>${photo(d, 1, 'hero__img', d.name)}</section>` +
      `<section class="about" id="sobre"><h2>${esc(d.name)}</h2><div><p>${esc(d.about)}</p>${d.address ? `<p style="margin-top:8px">${esc(d.address)}</p>` : ''}</div></section>` +
      (svc.length ? `<section class="list" id="servicos"><h2>Serviços</h2><ul>${svc.map((s, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><h3>${esc(s)}</h3></li>`).join('')}</ul></section>` : '') +
      `<footer id="contato"><span>© ${d.year} ${esc(d.name)}</span><span>${links.map(([t, h]) => `<a href="${esc(h)}">${esc(t)}</a>`).join(' · ')}</span></footer></div>`;
    return shell(d, css, body);
  }

  // build(lead, meta) → [{name,label,html}]. Cor: da marca do lead (se definida) ou ajustada pela referência.
  function build(lead, meta) {
    const d = T.h.data(lead), st = styleOf(meta);
    const brand = okHex(d.g && d.g.color) ? d.g.color : '';
    const accent = st.accent || brand || '';
    const base = slugOf(lead.name);
    return [
      { name: base + '-dark-agency.html', label: 'Dark Agency', html: dark(d, st, accent || '') },
      { name: base + '-editorial-claro.html', label: 'Editorial claro', html: editorial(d, st, accent || '') }
    ];
  }

  // referência do Pinterest: aceita só https de pinterest.* ou pin.it
  function pinUrl(raw) {
    try {
      const u = new URL(String(raw || '').trim());
      const ok = /^(?:[a-z]{2,3}\.|www\.)?pinterest\.(?:com|com\.br|pt|es|fr|de|it|co\.uk)$/i.test(u.hostname) || u.hostname === 'pin.it';
      return u.protocol === 'https:' && ok && !u.username && !u.password ? u.origin + u.pathname : '';
    } catch (e) { return ''; }
  }
  window.ModelosAgencia = { build, pinUrl, styleOf };
})();
