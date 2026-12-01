'use strict';
/* ===== Smart Image Engine =====
   ImageSearchService  → providers (Pexels/Pixabay com chave opcional; Openverse e Wikimedia sem chave)
   ImageRankingService → rank()      relevância por palavra-chave, exclusões, resolução e proporção
   ImageValidator      → processImage() / checkReal()  baixa, decodifica, recorta e confere cada imagem
   ImageCache          → biblioteca interna em cia_kv ("imglib:…") + arquivos em cia_media (/m/…)
   ImageSlotMapper     → buildManifest() distribui imagens por seção e por modelo, sem repetir
   SiteImageManifest   → lead.imgs (salvo junto da prévia; não muda ao recarregar)
   Reserva final       → art(): ilustração SVG gerada no servidor, sempre válida.
   Sem IA generativa: tudo é regra determinística + cache. */
const crypto = require('crypto');
const { BY_ID, COMMON_EX, classify, servicesOf, norm } = require('./segments.js');
let sharp = null; try { sharp = require('sharp'); } catch (e) {}

const VER = 7;                       // versão do manifesto (mudou a regra → prévias antigas se atualizam sozinhas)
const UA = 'PortalProspectPRO/2.0 (+https://portalcentralia.com.br)';
const T = ms => AbortSignal.timeout(ms);

/* ---------- ImageSearchService ---------- */
// Fila por fornecedor: respeita a cota gratuita (uma chamada por vez, com intervalo)
const gates = {};
function gated(host, gapMs, fn) {
  const prev = gates[host] || Promise.resolve();
  const run = prev.then(fn, fn);
  gates[host] = run.then(() => new Promise(r => setTimeout(r, gapMs)), () => new Promise(r => setTimeout(r, gapMs)));
  return run;
}
const GAP = { 'api.openverse.org': 4000, 'pixabay.com': 700, 'api.pexels.com': 400, 'commons.wikimedia.org': 500 };
const cooldown = {};
async function getJson(url, headers = {}, ms = 12000) {
  const host = new URL(url).host;
  if ((cooldown[host] || 0) > Date.now()) throw Object.assign(new Error('cota esgotada, aguardando'), { status: 429 });
  return gated(host, GAP[host] || 500, () => getJson0(url, headers, ms, host));
}
async function getJson0(url, headers, ms, host) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: T(ms) });
  if (r.status === 429) cooldown[host] = Date.now() + 10 * 60000;
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
  return r.json();
}
const PROVIDERS = {
  pexels: { on: () => !!process.env.PEXELS_API_KEY, async search(q, wide) {
    const j = await getJson(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=30&orientation=${wide ? 'landscape' : 'landscape'}`, { Authorization: process.env.PEXELS_API_KEY });
    return (j.photos || []).map(p => ({ url: p.src?.large2x || p.src?.original, w: p.width, h: p.height, title: p.alt || '', tags: [], author: p.photographer, authorUrl: p.photographer_url, license: 'Licença Pexels', licenseUrl: 'https://www.pexels.com/license/', source: 'Pexels', sourceUrl: p.url }));
  } },
  pixabay: { on: () => !!process.env.PIXABAY_API_KEY, async search(q) {
    const j = await getJson(`https://pixabay.com/api/?key=${process.env.PIXABAY_API_KEY}&q=${encodeURIComponent(q)}&image_type=photo&orientation=horizontal&safesearch=true&min_width=1200&per_page=30`);
    return (j.hits || []).map(h => ({ url: h.largeImageURL, w: h.imageWidth, h: h.imageHeight, title: '', tags: String(h.tags || '').split(',').map(s => s.trim()), author: h.user, authorUrl: `https://pixabay.com/users/${h.user}-${h.user_id}/`, license: 'Licença Pixabay', licenseUrl: 'https://pixabay.com/service/license-summary/', source: 'Pixabay', sourceUrl: h.pageURL }));
  } },
  // StockSnap (CC0, fotos de banco profissionais) via Openverse: não precisa de chave
  stocksnap: { on: () => process.env.OPENVERSE_OFF !== '1', async search(q) {
    const j = await getJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&source=stocksnap&page_size=20&mature=false`);
    return (j.results || []).map(x => ({ url: x.url, w: x.width, h: x.height, title: x.title || '', tags: (x.tags || []).map(t => t.name), author: x.creator || 'StockSnap', authorUrl: x.creator_url || '', license: 'CC0', licenseUrl: x.license_url || 'https://creativecommons.org/publicdomain/zero/1.0/', source: 'StockSnap', sourceUrl: x.foreign_landing_url || '' }));
  } },
  // Acervos documentais (Openverse geral e Wikimedia): só com DOC_SOURCES=1, pois podem trazer placas e marcas de terceiros
  openverse: { on: () => process.env.DOC_SOURCES === '1', async search(q, wide) {
    const j = await getJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=by,by-sa,cc0,pdm&page_size=20&mature=false${wide ? '&aspect_ratio=wide' : ''}`);
    return (j.results || []).map(x => ({ url: x.url, w: x.width, h: x.height, title: x.title || '', tags: (x.tags || []).map(t => t.name), author: x.creator || '', authorUrl: x.creator_url || '', license: `CC ${String(x.license || '').toUpperCase()} ${x.license_version || ''}`.replace('CC PDM', 'Domínio público').replace('CC CC0', 'CC0').trim(), licenseUrl: x.license_url || '', source: `Openverse/${x.provider || x.source || ''}`, sourceUrl: x.foreign_landing_url || '' }));
  } },
  wikimedia: { on: () => process.env.DOC_SOURCES === '1', async search(q) {
    const j = await getJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl&iiurlwidth=1600`);
    const strip = s => String(s || '').replace(/<[^>]+>/g, '').trim();
    return Object.values(j.query?.pages || {}).map(p => ({ p, i: p.imageinfo?.[0] })).filter(({ i }) => i && i.mime === 'image/jpeg').map(({ p, i }) => ({ url: i.thumburl || i.url, w: i.width, h: i.height, title: String(p.title || '').replace(/^File:|\.\w+$/g, ''), tags: [], author: strip(i.extmetadata?.Artist?.value), authorUrl: '', license: strip(i.extmetadata?.LicenseShortName?.value), licenseUrl: i.extmetadata?.LicenseUrl?.value || '', source: 'Wikimedia Commons', sourceUrl: i.descriptionurl || '' }));
  } }
};
// Somente nos testes automáticos: imagens locais servidas pelo próprio servidor
PROVIDERS.fixtures = { on: () => !!process.env.TEST_FIXTURES, async search(q) {
  const fs = require('fs'); const files = fs.readdirSync(process.env.TEST_FIXTURES).filter(f => /\.jpg$/.test(f));
  let h = 0; for (const ch of q) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Array.from({ length: 8 }, (_, i) => files[(h + i * 7) % files.length]).map((f, i) => ({ url: `${process.env.TEST_FIXTURE_BASE}/__fx/${f}`, w: 1800, h: 1100, title: q + ' photo ' + i, tags: q.split(' '), author: 'Teste', license: 'CC0', source: 'Fixture' }));
} };
const ORDER = process.env.TEST_FIXTURES ? ['fixtures'] : ['pexels', 'pixabay', 'stocksnap', 'openverse', 'wikimedia'];
const activeProviders = () => ORDER.filter(k => PROVIDERS[k].on());

/* ---------- ImageRankingService ---------- */
const SLOT = { hero: { wide: true, minW: 1200, ratio: [16, 9], w: 1600 }, about: { wide: false, minW: 900, ratio: [4, 3], w: 1200 }, gallery: { wide: false, minW: 900, ratio: [4, 3], w: 1200 } };
function rank(cands, q, seg, slot) {
  const qw = norm(q).split(' ').filter(w => w.length > 2);
  const segw = new Set(norm([...seg.kw.hero, ...seg.kw.about, ...seg.kw.gallery, ...seg.pt, ...seg.syn].join(' ')).split(' ').filter(w => w.length > 3));
  const ex = [...COMMON_EX, ...seg.ex].map(norm);
  const spec = SLOT[slot];
  return cands.map(c => {
    const txt = ' ' + norm([c.title, ...(c.tags || [])].join(' ')) + ' ';
    if (!/^https:\/\//.test(c.url || '') && !process.env.TEST_FIXTURES) return null;
    if (ex.some(e => e && txt.includes(' ' + e + ' '))) return null;               // critério de exclusão
    if (c.w && c.w < spec.minW) return null;
    if (c.w && c.h && spec.wide && c.w / c.h < 1.3) return null;                      // capa precisa ser larga
    if (c.w && c.h && c.w / c.h < 1.05) return null;                                  // nada vertical
    if (c.w && c.h && c.w / c.h > 2.4) return null;                                   // nem panorâmica extrema
    let s = 0;
    const hit = qw.filter(w => txt.includes(' ' + w)).length;
    if (txt.trim() && hit < Math.min(2, qw.length)) return null;                  // todas as ideias da busca precisam aparecer (evita "suspension bridge")
    s += hit * 3;
    for (const w of segw) if (txt.includes(' ' + w)) s += 1;
    if (!txt.trim()) s += 1;                                                          // sem metadados: neutro (Pexels já é por busca)
    if (c.w >= 2000) s += 1;
    if (/pexels|pixabay/i.test(c.source)) s += 2;
    return { ...c, score: s };
  }).filter(Boolean).filter(c => c.score >= (qw.length > 1 ? 3 : 2)).sort((a, b) => b.score - a.score);
}

/* ---------- ImageValidator + processamento (sharp) ---------- */
async function dhash(buf) {
  if (!sharp) return '';
  const px = await sharp(buf).grayscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer();
  let bits = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += px[y * 9 + x] > px[y * 9 + x + 1] ? '1' : '0';
  return BigInt('0b' + bits).toString(16).padStart(16, '0');
}
const hamming = (a, b) => { if (!a || !b) return 99; let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };

async function processImage(deps, c, slot) {
  const f = await deps.safeFetch(c.url, { accept: 'image/*', max: 9e6 });
  if (f.cut || !/^image\/(jpeg|png|webp)$/.test(f.type) || f.buf.length < 25000) throw new Error('arquivo inválido');
  const spec = SLOT[slot];
  const put = async (buf, type) => { const id = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 24); await deps.store.mediaPut(id, type, buf); return `/m/${id}.${type === 'image/jpeg' ? 'jpg' : type.split('/')[1]}`; };
  if (!sharp) {
    return { src: await put(f.buf, f.type), srcset: '', hash: crypto.createHash('md5').update(f.buf).digest('hex').slice(0, 16) };
  }
  const img = sharp(f.buf, { failOn: 'error' }).rotate();
  const meta = await img.metadata();
  if (!meta.width || meta.width < spec.minW * 0.9 || meta.width / meta.height < 1.05) throw new Error('dimensão');
  const st = await sharp(f.buf).stats();
  if (st.channels.slice(0, 3).every(ch => ch.stdev < 18)) throw new Error('imagem sem conteúdo');     // lisa/branca
  if (meta.channels >= 3 && Math.abs(st.channels[0].mean - st.channels[1].mean) < 2 && Math.abs(st.channels[1].mean - st.channels[2].mean) < 2) throw new Error('preto e branco');
  const [rw, rh] = spec.ratio;
  const big = await sharp(f.buf).rotate().resize(spec.w, Math.round(spec.w * rh / rw), { fit: 'cover', position: sharp.strategy.attention }).webp({ quality: 80 }).toBuffer();
  const small = await sharp(f.buf).rotate().resize(800, Math.round(800 * rh / rw), { fit: 'cover', position: sharp.strategy.attention }).webp({ quality: 76 }).toBuffer();
  const s1 = await put(big, 'image/webp'), s0 = await put(small, 'image/webp');
  return { src: s1, srcset: `${s0} 800w, ${s1} ${spec.w}w`, hash: await dhash(big) };
}

/* ---------- ImageCache: biblioteca interna por segmento/seção ---------- */
const inflight = new Map();
const LIBVER = 5;                    // versão da biblioteca (separada do manifesto: mudar o manifesto não apaga as fotos já baixadas)
const libKey = (seg, pool) => `imglib:v${LIBVER}:${seg}:${pool}`;
async function ensurePool(deps, seg, pool, queries, slot, need) {
  const key = libKey(seg.id, pool);
  const have = (await deps.store.kvGet(key).catch(() => null)) || { items: [], tried: [], at: 0 };
  const provSig = activeProviders().join(',');
  if (have.items.length >= need || (have.done && have.prov === provSig && Date.now() - have.at < 7 * 864e5)) return have.items;
  if (inflight.has(key)) return inflight.get(key);
  const job = (async () => {
    let failed = false;
    const items = have.items.slice(), seen = new Set(items.map(i => i.orig)), tried = new Set(have.tried || []);
    outer: for (const prov of activeProviders()) for (const q of queries) {
      if (items.length >= need) break outer;
      const tk = prov + ':' + q; if (tried.has(tk)) continue;
      let cands = [];
      try { cands = rank(await PROVIDERS[prov].search(q, SLOT[slot].wide), q, seg, slot); tried.add(tk); deps.log('imagens', prov, seg.id, pool, JSON.stringify(q), cands.length); }
      catch (e) { failed = true; deps.log('imagens falha', prov, q, e.message); if (e.status === 429 || e.status === 401 || e.status === 403) continue outer; continue; }
      for (let i = 0; i < cands.length && items.length < need; i += 4) {
        const batch = cands.slice(i, i + 4).filter(c => !seen.has(c.url));
        const got = await Promise.all(batch.map(async c => { seen.add(c.url); try { return { c, r: await processImage(deps, c, slot) }; } catch (e) { return null; } }));
        for (const g of got.filter(Boolean)) {
          if (items.length >= need) break;
          if (items.some(it => it.src === g.r.src || hamming(it.hash, g.r.hash) <= 6)) continue;   // duplicada ou quase igual
          items.push({ src: g.r.src, srcset: g.r.srcset, hash: g.r.hash, orig: g.c.url, q, title: g.c.title.slice(0, 120), author: String(g.c.author || '').slice(0, 80), authorUrl: g.c.authorUrl, license: g.c.license, licenseUrl: g.c.licenseUrl, source: g.c.source, sourceUrl: g.c.sourceUrl });
        }
      }
    }
    const out = { items, tried: [...tried], at: Date.now(), done: !failed, prov: provSig };
    await deps.store.kvSet(key, out).catch(() => {});
    return items;
  })().finally(() => inflight.delete(key));
  inflight.set(key, job);
  return job;
}

/* ---------- Reserva final: ilustração SVG do segmento (sempre carrega) ---------- */
const ICONS = {
  legal: '<path d="M32 10v44M18 54h28M14 22h36M14 22l-8 16h16zM50 22l-8 16h16z"/>', health: '<path d="M26 10h12v16h16v12H38v16H26V38H10V26h16z"/>',
  beauty: '<circle cx="22" cy="44" r="7"/><circle cx="42" cy="44" r="7"/><path d="M26 39L44 12M38 39L20 12"/>', barber: '<path d="M22 8h20v48H22zM22 18l20 10M22 30l20 10M22 42l20 10"/>',
  food: '<path d="M14 30h36a18 18 0 0 1-36 0zM10 30h44M24 22c0-4 4-4 4-8M34 22c0-4 4-4 4-8"/>', fitness: '<path d="M8 26v12M14 22v20M50 22v20M56 26v12M14 32h36"/>',
  auto: '<path d="M10 40l6-14h32l6 14v8H10zM16 48v4M48 48v4"/><circle cx="20" cy="40" r="3"/><circle cx="44" cy="40" r="3"/>', pet: '<circle cx="20" cy="22" r="5"/><circle cx="44" cy="22" r="5"/><circle cx="12" cy="34" r="4"/><circle cx="52" cy="34" r="4"/><path d="M32 30c10 0 16 14 10 18s-14-2-20 0-10-8 10-18z"/>',
  realestate: '<path d="M8 30L32 10l24 20M14 26v28h36V26M26 54V38h12v16"/>', lodging: '<path d="M8 46V18M8 36h48v10M56 46V30a6 6 0 0 0-6-6H28v12"/><circle cx="18" cy="28" r="5"/>',
  edu: '<path d="M4 24l28-12 28 12-28 12zM14 29v13c10 8 26 8 36 0V29"/>', build: '<path d="M10 54h44M14 54V30l18-14 18 14v24M26 54V40h12v14"/>',
  retail: '<path d="M14 22h36l-3 32H17zM24 22a8 8 0 0 1 16 0"/>', default: '<path d="M12 50l14-16 10 10 8-8 8 14zM12 14h40v40H12z"/><circle cx="24" cy="24" r="4"/>'
};
function art(segId, n, color) {
  const seg = BY_ID[segId] || BY_ID.generico, c = /^#[0-9a-f]{6}$/i.test(color || '') ? color : '#1f3a6b';
  const ic = ICONS[seg.group] || ICONS.default, k = (Number(n) || 0) % 4;
  const angles = [135, 160, 110, 200][k];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" gradientTransform="rotate(${angles} .5 .5)"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#0d1424"/></linearGradient><pattern id="p" width="140" height="140" patternUnits="userSpaceOnUse" patternTransform="rotate(${k * 12})"><g fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2" transform="translate(38 38)">${ic}</g></pattern><radialGradient id="r" cx="${[.75, .25, .6, .4][k]}" cy="${[.2, .3, .8, .5][k]}" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="900" fill="url(#g)"/><rect width="1600" height="900" fill="url(#p)"/><rect width="1600" height="900" fill="url(#r)"/><g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(1090 260) scale(5.5)">${ic}</g></svg>`;
}
const artUrl = (seg, n, color) => `/art/${seg}/${n}.svg${color ? '?c=' + encodeURIComponent(color.replace('#', '')) : ''}`;

/* ---------- Fotos reais da empresa (validadas antes de usar) ---------- */
const isImgUrl = u => /^\/(m|api\/photo|api\/img)\b/.test(u || '');
async function checkReal(deps, src) {
  try {
    if (/^\/m\/([a-f0-9]{24})\./.test(src)) return !!(await deps.store.mediaGet(src.slice(3, 27)));
    const r = await fetch(`http://127.0.0.1:${deps.port}${src}`, { signal: T(9000) });
    const ok = r.ok && /^image\//.test(r.headers.get('content-type') || '');
    await r.arrayBuffer().catch(() => {});
    return ok;
  } catch (e) { return false; }
}

// Fotos reais do lead, na ordem de prioridade: enviadas por você, Instagram, Google — conferidas uma a uma
async function realPhotos(deps, lead, max = 14) {
  const cand = [...new Set([...(lead.extraPhotos || []).map(u => /^\//.test(u) ? u : '/api/img?u=' + encodeURIComponent(u)), ...((lead.brand || {}).igPhotos || []).map(x => x.src), ...((lead.details || {}).photos || [])].filter(isImgUrl))].slice(0, max);
  return (await Promise.all(cand.map(async s => (await checkReal(deps, s)) ? s : null))).filter(Boolean);
}

/* ---------- ImageSlotMapper + SiteImageManifest ---------- */
// Quais seções cada modelo usa (mesma ordem em que o template lê as fotos)
const MODEL_SLOTS = { 1: ['hero', 'about', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], 2: ['hero', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'], 3: ['hero', 'gallery', 'gallery', 'about'],
  4: ['hero', 'about', 'gallery', 'gallery', 'gallery'], 5: ['hero', 'gallery', 'gallery', 'gallery', 'gallery'], 6: ['hero', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery'] };
const seeded = (seed) => { let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296); };
function shuffle(arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

async function buildManifest(deps, lead, { budgetMs = 45000 } = {}) {
  const t0 = Date.now();
  const cls = classify(lead), seg = BY_ID[cls.id];
  const color = /^#[0-9a-f]{6}$/i.test(lead.brand?.color || '') ? lead.brand.color : '';
  // 1) fotos reais (enviadas por você, Google, site) — conferidas uma a uma
  const realOk = await realPhotos(deps, lead);
  // 2) biblioteca interna por seção (cria na primeira vez, depois só reaproveita)
  const svcs = servicesOf(seg, lead).slice(0, 4);
  const pools = { hero: [seg.kw.hero, 'hero', 8], about: [seg.kw.about, 'about', 5], gallery: [seg.kw.gallery, 'gallery', 20] };
  for (const s of svcs) pools['svc:' + s.key] = [[s.q], 'gallery', 3];
  const lib = {}, budget = new Promise(r => setTimeout(r, Math.max(1000, budgetMs - (Date.now() - t0)), 'timeout'));
  let partial = false;
  await Promise.all(Object.entries(pools).map(async ([name, [qs, slot, need]]) => {
    const res = await Promise.race([ensurePool(deps, seg, name, qs, slot, need).catch(() => []), budget]);
    if (res === 'timeout') { partial = true; lib[name] = ((await deps.store.kvGet(libKey(seg.id, name)).catch(() => null)) || {}).items || []; }
    else lib[name] = res;
  }));
  for (const name of Object.keys(pools)) { const k = await deps.store.kvGet(libKey(seg.id, name)).catch(() => null); if (!k || !k.done) partial = true; }
  // 3) distribuição sem repetir dentro do site e, sempre que possível, entre os 3 modelos
  const rnd = seeded((lead.slug || lead.name || '') + ':' + (lead.imgSeed || 0));
  const queues = Object.fromEntries(Object.entries(lib).map(([k, v]) => [k, shuffle(v, rnd)]));
  const usedGlobal = new Set(), credits = [], creditIdx = new Map();
  const credit = it => { if (!creditIdx.has(it.src)) { creditIdx.set(it.src, credits.length); credits.push({ t: it.title, a: it.author, au: it.authorUrl, l: it.license, lu: it.licenseUrl, s: it.source, su: it.sourceUrl }); } return creditIdx.get(it.src); };
  const svcNames = Object.keys(queues).filter(k => k.startsWith('svc:'));
  const take = (pools, usedSite) => {
    for (const allowRepeat of [false, true]) for (const p of pools) {
      const it = (queues[p] || []).find(x => !usedSite.has(x.src) && (allowRepeat || !usedGlobal.has(x.src)));
      if (it) { usedSite.add(it.src); usedGlobal.add(it.src); return { ...it, pool: p }; }
    }
    return null;
  };
  const models = {};
  let artN = 0;
  // modelos: os do segmento (registro de layouts) + os que já foram enviados ao cliente
  let TPLr = null; try { TPLr = require('./templates.js'); } catch (e) {}
  const modelIds = TPLr ? [...new Set([...TPLr.modelsOf(lead), ...TPLr.applicable(lead)])].sort((a, b) => a - b) : [1, 2, 3, 4, 5, 6]; // ordem fixa: 1–6 saem como antes
  const slotsOf = m => (TPLr && TPLr.LAYOUTS[m] && TPLr.LAYOUTS[m].slots) || MODEL_SLOTS[m] || MODEL_SLOTS[1];
  for (const m of modelIds) {
    const used = new Set(), list = [];
    // Foto real: a capa de cada modelo usa uma foto diferente da empresa, quando houver
    const realOrder = realOk.length ? [...realOk.slice(m - 1), ...realOk.slice(0, m - 1)] : [];
    let svcTurn = 0;
    slotsOf(m).forEach((slot, i) => {
      let e = null;
      const r = realOrder.find(s => !used.has(s));
      if (r && (slot === 'hero' || slot === 'gallery' || realOk.length > 3)) { used.add(r); const ig = ((lead.brand || {}).igPhotos || []).find(x => x.src === r); e = { src: r, real: 1, ...(ig ? { ig: 1, cap: ig.caption || '' } : {}) }; }
      if (!e) {
        let order = slot === 'hero' ? ['hero', 'gallery'] : slot === 'about' ? ['about', 'gallery', 'hero'] : ['gallery', 'about'];
        if (slot === 'gallery' && svcNames.length && svcTurn < svcNames.length * 2) order = [svcNames[(svcTurn++ + m) % svcNames.length], ...order];
        const it = take(order, used);
        if (it) e = { src: it.src, srcset: it.srcset, ill: 1, c: credit(it), cap: it.pool.startsWith('svc:') ? it.q : '' };
      }
      // reservas: outra foto do mesmo segmento que não está na página e, por último, a ilustração
      const alt = e && e.ill ? (queues[slot === 'hero' ? 'hero' : 'gallery'] || []).filter(x => x.src !== e.src && !used.has(x.src)).slice(0, 2).map(x => x.src) : [];
      const fin = artUrl(seg.id, artN++, color);
      if (!e) { if (slot === 'hero' || slot === 'about') e = { src: fin, art: 1 }; else return; }
      e.fb = [...alt, ...(e.src === fin ? [] : [fin])];
      e.slot = slot; list.push(e);
    });
    models[m] = list;
  }
  return { v: VER, seg: seg.id, segName: seg.name, segAuto: !cls.manual, real: realOk.length, at: Date.now(), partial, ms: Date.now() - t0, m: models, credits };
}
// Manifestos v6 (propostas já enviadas) continuam valendo: só refaz se faltar algum layout pedido (need) ou se ficou parcial
const manifestStale = (imgs, need) => !imgs || imgs.v < 6 || (imgs.partial && Date.now() - (imgs.at || 0) > 10 * 60000) || (Array.isArray(need) && need.some(m => !(imgs.m || {})[m]));

module.exports = { buildManifest, realPhotos, manifestStale, art, artUrl, activeProviders, VER, hasSharp: () => !!sharp, _rank: rank, PROVIDERS };
