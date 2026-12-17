'use strict';
/* Portal Prospect PRO · Central IA
   Servidor único: painel, API do Google Places (chave no servidor), auditoria,
   armazenamento dos leads e prévias, e as prévias por subdomínio (empresa.dominio). */
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const TPL = require('./templates.js');
const IMG = require('./images.js');
const SEG = require('./segments.js');
const META = require('./meta.js');
const CFP = require('./cloudflare-pages.js');
const dns = require('dns').promises;
const net = require('net');

const PORT = process.env.PORT || 3000;
const GKEY = process.env.GOOGLE_PLACES_API_KEY || '';
const PASS = process.env.APP_PASSWORD || '';
const PEXELS = process.env.PEXELS_API_KEY || '';
const SECRET = process.env.APP_SECRET || crypto.createHash('sha256').update('cia:' + PASS + ':' + GKEY).digest('hex');
const DOMAIN = String(process.env.PREVIEW_DOMAIN || '').toLowerCase().replace(/^\.+|\.+$/g, '');
const APP_HTML = path.join(__dirname, 'public', 'app.html');
const LANDING = path.join(__dirname, 'public', 'landing.html');

/* ---------------- Armazenamento (Postgres ou arquivo temporário) ---------------- */
let pool = null;
const dbUrl = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || ''; // SUPABASE_DB_URL tem prioridade; sem ela, volta ao banco antigo
if (dbUrl) {
  const { Pool } = require('pg');
  const needSsl = /render\.com|supabase|neon\.tech|amazonaws/.test(dbUrl) || process.env.PGSSL === '1';
  pool = new Pool({ connectionString: dbUrl, ssl: needSsl ? { rejectUnauthorized: false } : false, max: 4 });
}
const FILE = path.join(process.env.DATA_DIR || '/tmp', 'centralia-data.json');
const MEDIA_DIR = path.join(process.env.DATA_DIR || '/tmp', 'centralia-media');
let mem = { kv: {}, previews: {} };
try { mem = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
const flush = () => { try { fs.writeFileSync(FILE, JSON.stringify(mem)); } catch (e) {} };

async function initDb() {
  if (!pool) return;
  await pool.query(`create table if not exists cia_kv(k text primary key, v jsonb not null, updated_at timestamptz default now());
    create table if not exists cia_previews(slug text primary key, lead jsonb not null, seller jsonb not null default '{}',
      created_at timestamptz default now(), updated_at timestamptz default now(), views int default 0, last_view timestamptz, picks jsonb default '[]');
    alter table cia_previews add column if not exists declined_at timestamptz;
    alter table cia_previews add column if not exists hosting jsonb;
    create table if not exists cia_media(id text primary key, type text not null, data bytea not null, created_at timestamptz default now());`);
}
// Cópia única do banco atual para outro Postgres (MIGRATE_TO). Roda no início, não apaga nada na origem.
async function migrateTo(url) {
  const { Pool } = require('pg');
  const dst = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false }, max: 2 });
  const tables = [
    ['cia_kv', ['k', 'v', 'updated_at'], 'k'],
    ['cia_previews', ['slug', 'lead', 'seller', 'created_at', 'updated_at', 'views', 'last_view', 'picks', 'declined_at', 'hosting'], 'slug'],
    ['cia_media', ['id', 'type', 'data', 'created_at'], 'id'],
  ];
  const JSONB = new Set(['v', 'lead', 'seller', 'picks', 'hosting']);
  try {
    for (const [t, cols, key] of tables) {
      const keys = (await pool.query(`select ${key} from ${t}`)).rows.map(r => r[key]);
      let n = 0;
      for (let i = 0; i < keys.length; i += 20) {
        const rows = (await pool.query(`select ${cols.join(',')} from ${t} where ${key} = any($1)`, [keys.slice(i, i + 20)])).rows;
        for (const r of rows) {
          const vals = cols.map(c => JSONB.has(c) && r[c] !== null ? JSON.stringify(r[c]) : r[c]);
          await dst.query(`insert into ${t}(${cols.join(',')}) values(${cols.map((_, j) => '$' + (j + 1)).join(',')})
            on conflict(${key}) do update set ${cols.filter(c => c !== key).map(c => `${c}=excluded.${c}`).join(',')}`, vals);
          n++;
        }
      }
      const got = (await dst.query(`select count(*)::int c from ${t}`)).rows[0].c;
      console.log('migracao', t, 'origem', keys.length, 'copiadas', n, 'no destino', got);
    }
    console.log('migracao concluida');
  } catch (e) { console.log('migracao ERRO', e.code || '', String(e.message).replace(/postgres(ql)?:\/\/[^\s]+/g, '[url]')); }
  finally { await dst.end().catch(() => {}); }
}
// Miniaturas das fotos de um lead, salvas em cia_kv ('thumbs:<slug>'), para revisar as fotos sem baixar os originais (THUMBS_SLUG)
async function saveThumbs(slug) {
  try {
    let sharp; try { sharp = require('sharp'); } catch (e) { return console.log('thumbs: sem sharp'); }
    const row = await store.prevGet(slug); if (!row) return console.log('thumbs: prévia não encontrada', slug);
    const lead = row.lead || {}, b = lead.brand || {};
    const srcs = [b.logo, ...(lead.extraPhotos || []), ...(b.igPhotos || []).map(x => x.src), ...((lead.details || {}).photos || [])].filter(u => /^\/m\/[a-f0-9]{24}\./.test(String(u || '')));
    const out = {};
    for (const u of [...new Set(srcs)]) {
      const id = u.slice(3, 27), m = await store.mediaGet(id); if (!m) continue;
      const buf = await sharp(m.buf).resize(220, 220, { fit: 'inside' }).jpeg({ quality: 62 }).toBuffer();
      out[id] = buf.toString('base64');
    }
    await store.kvSet('thumbs:' + slug, out);
    // folha de contato: todas numa imagem só, na ordem (0 = logo), para revisão rápida
    const ids = Object.keys(out), C = 118, cols = 4, rows = Math.ceil(ids.length / cols), comp = [];
    for (let i = 0; i < ids.length; i++) {
      const tile = await sharp(Buffer.from(out[ids[i]], 'base64')).resize(C - 6, C - 22, { fit: 'contain', background: '#fff' }).toBuffer();
      const x = (i % cols) * C, y = Math.floor(i / cols) * C;
      comp.push({ input: tile, left: x + 3, top: y + 19 }, { input: Buffer.from(`<svg width="${C}" height="18"><text x="4" y="14" font-size="14" font-family="sans-serif" fill="#000">${i} ${ids[i].slice(0, 6)}</text></svg>`), left: x, top: y });
    }
    const sheet = await sharp({ create: { width: cols * C, height: rows * C, channels: 3, background: '#e5e5e5' } }).composite(comp).jpeg({ quality: 42 }).toBuffer();
    await store.kvSet('thumbs-sheet:' + slug, { b64: sheet.toString('base64') });
    console.log('folha de contato', slug, sheet.length);
    console.log('thumbs salvas', slug, Object.keys(out).length);
  } catch (e) { console.log('thumbs ERRO', e.message); }
}
const store = {
  async kvGet(k) { if (pool) { const r = await pool.query('select v from cia_kv where k=$1', [k]); return r.rows[0]?.v ?? null; } return mem.kv[k] ?? null; },
  async kvSet(k, v) { if (pool) { await pool.query('insert into cia_kv(k,v,updated_at) values($1,$2,now()) on conflict(k) do update set v=excluded.v, updated_at=now()', [k, v]); return; } mem.kv[k] = v; flush(); },
  async prevGet(slug) { if (pool) { const r = await pool.query('select * from cia_previews where slug=$1', [slug]); return r.rows[0] || null; } return mem.previews[slug] || null; },
  async prevSet(slug, lead, seller) {
    if (pool) { await pool.query(`insert into cia_previews(slug,lead,seller) values($1,$2,$3) on conflict(slug) do update set lead=excluded.lead, seller=excluded.seller, updated_at=now()`, [slug, lead, seller]); return; }
    const o = mem.previews[slug] || { slug, created_at: new Date().toISOString(), views: 0, picks: [] };
    Object.assign(o, { lead, seller, updated_at: new Date().toISOString() }); mem.previews[slug] = o; flush();
  },
  async cfReserve(slug,lead,seller,hosting) {
    if(!pool)throw Error('A hospedagem automática exige banco persistente.');
    const r=await pool.query('insert into cia_previews(slug,lead,seller,hosting) values($1,$2,$3,$4) on conflict(slug) do nothing returning slug',[slug,lead,seller,hosting]);
    return r.rowCount===1;
  },
  async cfUpdate(slug,hosting) {
    if(!pool)throw Error('Banco persistente necessário.');
    await pool.query('update cia_previews set hosting=$2,updated_at=now() where slug=$1 and hosting is not null',[slug,hosting]);
  },
  async cfList() {
    if(!pool)return [];
    return (await pool.query("select slug, lead->>'name' as name, declined_at, hosting->>'state' as state, hosting->>'url' as url, hosting->>'error' as error from cia_previews where hosting is not null order by created_at desc limit 200")).rows;
  },
  async prevSetLead(slug, lead) {
    if (pool) { await pool.query('update cia_previews set lead=$2 where slug=$1', [slug, lead]); return; }
    const o = mem.previews[slug]; if (o) { o.lead = lead; flush(); }
  },
  async prevView(slug) {
    if (pool) { await pool.query('update cia_previews set views=views+1, last_view=now() where slug=$1', [slug]); return; }
    const o = mem.previews[slug]; if (o) { o.views = (o.views || 0) + 1; o.last_view = new Date().toISOString(); flush(); }
  },
  async prevPick(slug, n) {
    const item = { n, at: new Date().toISOString() };
    if (pool) { await pool.query(`update cia_previews set picks = coalesce(picks,'[]'::jsonb) || $2::jsonb where slug=$1`, [slug, JSON.stringify([item])]); return; }
    const o = mem.previews[slug]; if (o) { (o.picks = o.picks || []).push(item); flush(); }
  },
  async prevDecline(slug) {
    if (pool) { await pool.query('update cia_previews set declined_at=now() where slug=$1', [slug]); return; }
    const o = mem.previews[slug]; if (o) { o.declined_at = new Date().toISOString(); flush(); }
  },
  async mediaPut(id, type, buf) {
    if (pool) { await pool.query('insert into cia_media(id,type,data) values($1,$2,$3) on conflict(id) do nothing', [id, type, buf]); return; }
    try { fs.mkdirSync(MEDIA_DIR, { recursive: true }); fs.writeFileSync(path.join(MEDIA_DIR, id), buf); fs.writeFileSync(path.join(MEDIA_DIR, id + '.t'), type); } catch (e) {}
  },
  async mediaGet(id) {
    if (pool) { const r = await pool.query('select type, data from cia_media where id=$1', [id]); return r.rows[0] ? { type: r.rows[0].type, buf: r.rows[0].data } : null; }
    const m = (mem.media || {})[id]; if (m) return { type: m.type, buf: Buffer.from(m.data, 'base64') };
    try { return { type: fs.readFileSync(path.join(MEDIA_DIR, id + '.t'), 'utf8'), buf: fs.readFileSync(path.join(MEDIA_DIR, id)) }; } catch (e) { return null; }
  },
  async prevStats() {
    if (pool) { const r = await pool.query("select slug, views, last_view, picks, declined_at, updated_at, hosting->>'state' as hosting_state, hosting->>'url' as hosting_url from cia_previews"); return r.rows; }
    return Object.values(mem.previews).map(({ slug, views, last_view, picks, declined_at, updated_at }) => ({ slug, views, last_view, picks, declined_at, updated_at }));
  }
};

/* ---------------- Utilidades HTTP ---------------- */
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };
function send(res, status, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...SEC, ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
const json = (res, status, obj) => send(res, status, obj);
function readBody(req, limit = 6e6) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('Conteúdo muito grande')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(new Error('JSON inválido')); } });
    req.on('error', reject);
  });
}
const b64 = s => Buffer.from(s).toString('base64url');
function sign(exp) { return b64(String(exp)) + '.' + crypto.createHmac('sha256', SECRET).update(String(exp)).digest('base64url'); }
function authed(req) {
  if (!PASS) return true;
  const t = String(req.headers.authorization || '').replace(/^Bearer /, '');
  const [p, mac] = t.split('.');
  if (!p || !mac) return false;
  const exp = Buffer.from(p, 'base64url').toString();
  const good = crypto.createHmac('sha256', SECRET).update(exp).digest('base64url');
  return mac.length === good.length && crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good)) && Number(exp) > Date.now();
}
const slugOk = s => /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(s);
const tries = new Map();

/* ---------------- Google Places (API New) ---------------- */
const SEARCH_MASK = ['id','displayName','formattedAddress','location','nationalPhoneNumber','internationalPhoneNumber','websiteUri','rating','userRatingCount','primaryTypeDisplayName','types','businessStatus','googleMapsUri'].map(f => 'places.' + f).concat('nextPageToken').join(',');
async function gfetch(url, opt = {}) {
  if (!GKEY) throw Object.assign(new Error('A chave GOOGLE_PLACES_API_KEY não está configurada no servidor.'), { status: 503 });
  const r = await fetch(url, { ...opt, headers: { 'X-Goog-Api-Key': GKEY, ...(opt.headers || {}) }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) { let m = ''; try { m = (await r.json()).error?.message || ''; } catch (e) {} throw Object.assign(new Error(m || 'Google respondeu ' + r.status), { status: 502 }); }
  return r;
}
/* Optional web discovery: explicit opt-in, never a claim that no website exists. */
const WEB_KEY = process.env.WEB_DISCOVERY_ENABLED === '1' ? process.env.BRAVE_SEARCH_API_KEY || '' : '';
// Count attempted requests before contacting Brave. A database failure blocks paid API usage.
const WEB_LIMIT = 900;
const webMonth = () => new Date().toISOString().slice(0,7);
const webQuotaKey = month => 'brave:quota:v1:' + month;
async function reserveWebRequest() {
  if (!WEB_KEY || !pool) return false;
  try {
    const r = await pool.query(
      "insert into cia_kv(k,v,updated_at) values($1,to_jsonb(1),now()) on conflict(k) do update set v=to_jsonb((cia_kv.v::text)::integer+1),updated_at=now() where (cia_kv.v::text)::integer < $2 returning v",
      [webQuotaKey(webMonth()), WEB_LIMIT]
    );
    return r.rows.length === 1;
  } catch (_) { return false; }
}
async function webQuotaStatus() {
  const month=webMonth();
  if (!pool) return {enabled:false,month,limit:WEB_LIMIT,used:null,remaining:null,reason:'Banco persistente necessário'};
  try {
    const r=await pool.query('select v from cia_kv where k=$1',[webQuotaKey(month)]);
    const used=Number(r.rows[0]?.v ?? 0);
    if (!Number.isSafeInteger(used) || used<0) throw new Error('invalid counter');
    return {enabled:!!WEB_KEY,month,limit:WEB_LIMIT,used,remaining:Math.max(0,WEB_LIMIT-used),blocked:used>=WEB_LIMIT};
  } catch (_) { return {enabled:false,month,limit:WEB_LIMIT,used:null,remaining:null,reason:'Contador indisponível; pesquisa bloqueada'}; }
}
const PRESENCE = require('./presence.js');
async function webSearch(place) {
  if (!WEB_KEY) return {status:'disabled'};
  if (!await reserveWebRequest()) return {status:'quota_or_db'};
  try {
    const u = new URL('https://api.search.brave.com/res/v1/web/search');
    u.searchParams.set('q', [place.name, place.address].join(' ').slice(0,400));
    u.searchParams.set('country','BR'); u.searchParams.set('search_lang','pt'); u.searchParams.set('count','10');
    const r = await fetch(u, {headers:{'Accept':'application/json','X-Subscription-Token':WEB_KEY},signal:AbortSignal.timeout(5000)});
    if (!r.ok) return {status:'http_'+r.status};
    const j=await r.json();
    if(!j.web || !Array.isArray(j.web.results)) return {status:'no_web_results'};
    return {status:'ok',results:j.web.results};
  }catch(_){return {status:'unavailable'};}
}
// Buscas no Google Places do mês (Text Search Enterprise: 1.000 grátis por mês, depois cobrado).
const GQ_FREE = 1000, gqKey = () => 'gplaces:' + new Date().toISOString().slice(0,7);
async function gqBump() { if (pool) { try { const r = await pool.query("insert into cia_kv(k,v,updated_at) values($1,to_jsonb(1),now()) on conflict(k) do update set v=to_jsonb((cia_kv.v::text)::integer+1),updated_at=now() returning v", [gqKey()]); return Number(r.rows[0].v); } catch (_) { return null; } } mem.kv[gqKey()] = (mem.kv[gqKey()] || 0) + 1; return mem.kv[gqKey()]; }
async function gqStatus() { const used = Number(await store.kvGet(gqKey()).catch(() => 0)) || 0; return { used, free: GQ_FREE, month: gqKey().slice(9) }; }
async function search(q, pageToken) {
  const body = { textQuery: q, languageCode: 'pt-BR', regionCode: 'BR', pageSize: 20 };
  if (pageToken) body.pageToken = pageToken;
  const r = await gfetch('https://places.googleapis.com/v1/places:searchText', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-FieldMask': SEARCH_MASK }, body: JSON.stringify(body) });
  const j = await r.json(); const gqUsed = r.ok ? await gqBump() : null;
  const places = (j.places || []).map(p => ({
      id: p.id, name: p.displayName?.text || 'Sem nome', address: p.formattedAddress || '',
      lat: p.location?.latitude, lng: p.location?.longitude,
      nationalPhone: p.nationalPhoneNumber || '', intlPhone: p.internationalPhoneNumber || '',
      website: p.websiteUri || '', rating: p.rating || 0, count: p.userRatingCount || 0,
      category: p.primaryTypeDisplayName?.text || '', types: p.types || [], status: p.businessStatus || '', maps: p.googleMapsUri || ''
    }));
  // A busca em si só consulta o Google Places e responde na hora. A verificação
  // cruzada (Brave/sondagem de site/Instagram) é cara (segundos por empresa) e
  // roda à parte, sob demanda, via /api/presence — ver verifyPresence() abaixo.
  return {next:j.nextPageToken || '',places,webQuota:await webQuotaStatus(),gq:{used:gqUsed,free:GQ_FREE}};
}
async function verifyPresence(items) {
  const conn=await metaConn().catch(()=>null);
  const deps={web:webSearch,probe:PRESENCE.probe,meta:conn?.igId&&conn?.pageToken ? h=>META.discoverProfile(conn,h) : null};
  const queue=items.filter(p=>p&&p.id&&(!p.status||p.status==='OPERATIONAL'));
  let i=0;const counts={};const out={};
  // Este lote roda em segundo plano (chamado pelo painel depois de já mostrar a lista),
  // então um teto curto é aceitável: o que não der tempo fica "a verificar".
  const deadline=Date.now()+25000;
  const worker=async()=>{while(i<queue.length&&Date.now()<deadline){
    const p=queue[i++];
    try{
      const ck='pres:'+p.id+':'+(p.website||''),hit=await store.kvGet(ck).catch(()=>null);
      if(hit&&hit.status&&Date.now()-(hit.at||0)<30*864e5){out[p.id]=hit;counts.cache=(counts.cache||0)+1;continue;}
      const v=await PRESENCE.cross(p,deps);
      const candidate=v.candidate; delete v.candidate;
      out[p.id]={...v,siteCandidate:candidate?{url:candidate}:null};
      if(v.status!=='unknown'&&v.availability!=='unknown')store.kvSet(ck,out[p.id]).catch(()=>{});
      counts[v.web]=(counts[v.web]||0)+1;counts['meta_'+v.meta]=(counts['meta_'+v.meta]||0)+1;
    }catch(_){out[p.id]={status:'unknown',url:p.website||'',source:'Verificação interrompida',at:Date.now()};}
  }};
  await Promise.all([worker(),worker(),worker(),worker()]);
  for(const p of queue) if(!out[p.id]) out[p.id]={status:'unknown',url:p.website||'',source:'Limite de tempo da verificação',at:Date.now()};
  console.log('presence summary',JSON.stringify(counts));
  return {results:out,webQuota:await webQuotaStatus()};
}
async function detailsNew(id, lang) {
  const r = await gfetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}${lang ? '?languageCode=' + lang : ''}`, { headers: { 'X-Goog-FieldMask': 'photos,reviews,regularOpeningHours,editorialSummary,generativeSummary,paymentOptions,parkingOptions,accessibilityOptions,delivery,dineIn,takeout,reservable,outdoorSeating,goodForChildren,allowsDogs,servesBreakfast,servesVegetarianFood,priceRange' } });
  const p = await r.json();
  console.log('place campos', id.slice(0,12), Object.keys(p).join(','));
  if (!p.photos) { try { const r2 = await gfetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, { headers: { 'X-Goog-FieldMask': 'photos,reviews,rating,userRatingCount' } }); const p2 = await r2.json(); console.log('place so-fotos', id.slice(0,12), Object.keys(p2).join(','), JSON.stringify(p2).slice(0,200)); if (p2.photos) p.photos = p2.photos; if (p2.reviews) p.reviews = p2.reviews; } catch (e) { console.log('place so-fotos erro', e.message); } }
  return {
    highlights: highlightsOf(p),
    photos: (p.photos || []).slice(0, 10).map(ph => '/api/photo?n=' + encodeURIComponent(ph.name)),
    reviews: (p.reviews || []).map(rv => ({ author: rv.authorAttribution?.displayName || '', rating: rv.rating || 0, text: rv.text?.text || rv.originalText?.text || '', time: rv.relativePublishTimeDescription || '' })),
    hours: p.regularOpeningHours?.weekdayDescriptions || [],
    summary: p.editorialSummary?.text || p.generativeSummary?.overview?.text || ''
  };
}
function highlightsOf(p) {
  const h = [], po = p.paymentOptions || {}, pk = p.parkingOptions || {}, ac = p.accessibilityOptions || {};
  if (p.delivery) h.push('Delivery'); if (p.takeout) h.push('Retirada no local'); if (p.reservable) h.push('Aceita reservas');
  if (po.acceptsCreditCards || po.acceptsDebitCards) h.push('Aceita cartão'); if (po.acceptsNfc) h.push('Pagamento por aproximação');
  if (pk.freeParkingLot || pk.freeStreetParking || pk.paidParkingLot) h.push('Estacionamento'); if (ac.wheelchairAccessibleEntrance) h.push('Acessível para cadeirantes');
  if (p.outdoorSeating) h.push('Área externa'); if (p.goodForChildren) h.push('Ideal para crianças'); if (p.allowsDogs) h.push('Pet friendly');
  if (p.servesBreakfast) h.push('Café da manhã'); if (p.servesVegetarianFood) h.push('Opções vegetarianas');
  return h.slice(0, 6);
}
async function detailsLegacy(id) {
  const u = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(id)}&fields=photos,reviews,opening_hours,editorial_summary&language=pt-BR&reviews_no_translations=true&key=${encodeURIComponent(GKEY)}`;
  const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => ({}));
  if (j.status && j.status !== 'OK') { console.log('legacy details', j.status, j.error_message || ''); return null; }
  const p = j.result || {};
  return {
    photos: (p.photos || []).slice(0, 10).map(ph => '/api/photo?r=' + encodeURIComponent(ph.photo_reference)),
    reviews: (p.reviews || []).map(rv => ({ author: rv.author_name || '', rating: rv.rating || 0, text: rv.text || '', time: rv.relative_time_description || '' })),
    hours: p.opening_hours?.weekday_text || [],
    summary: p.editorial_summary?.overview || ''
  };
}
async function details(id) {
  if (!/^[A-Za-z0-9_-]{5,300}$/.test(id)) throw Object.assign(new Error('Identificador inválido'), { status: 400 });
  let d = await detailsNew(id, 'pt-BR');
  console.log('place', id.slice(0, 12), 'new/pt', 'fotos', d.photos.length, 'avaliacoes', d.reviews.length, 'horarios', d.hours.length);
  if (!d.photos.length && !d.reviews.length) {
    try { const d2 = await detailsNew(id, ''); console.log('place', id.slice(0, 12), 'new', 'fotos', d2.photos.length, 'avaliacoes', d2.reviews.length); if (d2.photos.length || d2.reviews.length) d = { ...d2, hours: d.hours.length ? d.hours : d2.hours }; } catch (e) { console.log('new sem idioma', e.message); }
  }
  if (!d.photos.length && !d.reviews.length) {
    try { const d3 = await detailsLegacy(id); if (d3) { console.log('place', id.slice(0, 12), 'legacy', 'fotos', d3.photos.length, 'avaliacoes', d3.reviews.length); if (d3.photos.length || d3.reviews.length) d = { ...d, photos: d3.photos, reviews: d3.reviews, hours: d.hours.length ? d.hours : d3.hours, summary: d.summary || d3.summary }; } } catch (e) { console.log('legacy erro', e.message); }
  }
  return d;
}
const photoCache = new Map();
async function photo(name, w) {
  const k = name + '@' + w;
  if (photoCache.has(k)) { const v = photoCache.get(k); photoCache.delete(k); photoCache.set(k, v); return v; }
  const r = await gfetch(`https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}`);
  const v = { type: r.headers.get('content-type') || 'image/jpeg', buf: Buffer.from(await r.arrayBuffer()) };
  photoCache.set(k, v); if (photoCache.size > 120) photoCache.delete(photoCache.keys().next().value);
  return v;
}
async function photoLegacy(ref, w) {
  const k = 'r:' + ref + '@' + w;
  if (photoCache.has(k)) return photoCache.get(k);
  const r = await fetch(`https://maps.googleapis.com/maps/api/place/photo?maxwidth=${w}&photo_reference=${encodeURIComponent(ref)}&key=${encodeURIComponent(GKEY)}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw Object.assign(new Error('Foto indisponível'), { status: 502 });
  const v = { type: r.headers.get('content-type') || 'image/jpeg', buf: Buffer.from(await r.arrayBuffer()) };
  photoCache.set(k, v); if (photoCache.size > 120) photoCache.delete(photoCache.keys().next().value);
  return v;
}
async function audit(url) {
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  const u = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  u.searchParams.set('url', url); u.searchParams.set('strategy', 'mobile'); u.searchParams.set('locale', 'pt_BR');
  ['PERFORMANCE', 'SEO', 'ACCESSIBILITY', 'BEST_PRACTICES'].forEach(c => u.searchParams.append('category', c));
  let r = await fetch(u + (GKEY ? '&key=' + encodeURIComponent(GKEY) : ''), { signal: AbortSignal.timeout(60000) });
  if ((r.status === 403 || r.status === 429) && GKEY) r = await fetch(u, { signal: AbortSignal.timeout(60000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = j?.error?.message || '';
    if (/FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|DNS|NO_FCP|unable to|ERR_/i.test(m)) return { error: 'Site não abriu no teste do Google', https: /^https:/i.test(url) };
    throw Object.assign(new Error(m.slice(0, 180) || 'Falha no teste do Google'), { status: 502 });
  }
  const c = j.lighthouseResult?.categories || {};
  const pc = k => c[k] ? Math.round((c[k].score || 0) * 100) : null;
  const final = j.lighthouseResult?.finalUrl || j.lighthouseResult?.finalDisplayedUrl || url;
  return { perf: pc('performance'), seo: pc('seo'), acc: pc('accessibility'), bp: pc('best-practices'), https: /^https:/i.test(final) };
}

/* ---------------- Site e redes da empresa (leitura pública) ---------------- */
function privateIp(ip) {
  if (net.isIPv6(ip)) return /^(::1|fc|fd|fe80|::ffff:(10|127|192\.168|172\.(1[6-9]|2\d|3[01]))\.)/i.test(ip) || ip === '::';
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}
// ---- Fotos de banco gratuitas: Pixabay (chave opcional) > Pexels (chave opcional) > Openverse (sem chave)
// As imagens escolhidas são baixadas e guardadas no banco (/m/...), sem depender do site de origem.
const PIXABAY = process.env.PIXABAY_API_KEY || '';
const stockSources = () => [PIXABAY && 'Pixabay', PEXELS && 'Pexels', 'Openverse', 'Wikimedia'].filter(Boolean);
async function stockCandidates(q) {
  const T = AbortSignal.timeout(12000);
  if (PIXABAY) try {
    const j = await (await fetch(`https://pixabay.com/api/?key=${PIXABAY}&q=${encodeURIComponent(q)}&image_type=photo&orientation=horizontal&safesearch=true&min_width=1200&per_page=30`, { signal: T })).json();
    const l = (j.hits || []).map(h => h.largeImageURL).filter(Boolean); if (l.length >= 4) return l;
  } catch (e) { console.error('stock pixabay', e.message); }
  if (PEXELS) try {
    const j = await (await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=30&orientation=landscape`, { headers: { Authorization: PEXELS }, signal: T })).json();
    const l = (j.photos || []).map(ph => ph.src?.large2x || ph.src?.large).filter(Boolean); if (l.length >= 4) return l;
  } catch (e) { console.error('stock pexels', e.message); }
  let list = [];
  try {
    const r = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=40&aspect_ratio=wide&license_type=commercial&mature=false`, { headers: { 'User-Agent': 'PortalProspectPRO/1.0 (+https://portalcentralia.com.br)', Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => ({}));
    list = (j.results || []).filter(x => (!x.width || (x.width >= 900 && x.width > (x.height || 0))) && /\.jpe?g(\?|$)/i.test(x.url || '')).map(x => x.url);
    console.log('stock openverse', r.status, q, (j.results || []).length, '->', list.length);
  } catch (e) { console.error('stock openverse', e.message); }
  if (list.length >= 4) return list;
  try {
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1600`, { headers: { 'User-Agent': 'PortalProspectPRO/1.0 (+https://portalcentralia.com.br)' }, signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => ({}));
    const w = Object.values(j.query?.pages || {}).map(p => p.imageinfo?.[0]).filter(i => i && i.mime === 'image/jpeg' && i.width >= 1000 && i.width > i.height).map(i => i.thumburl || i.url);
    console.log('stock wikimedia', r.status, q, '->', w.length);
    list = list.concat(w);
  } catch (e) { console.error('stock wikimedia', e.message); }
  return list;
}
async function stockPhotos(q) {
  const key = 'stock:' + q.toLowerCase();
  const hit = await store.kvGet(key).catch(() => null);
  if (hit?.photos?.length >= 4 && Date.now() - (hit.at || 0) < 30 * 864e5) return hit.photos;
  const cand = (await stockCandidates(q)).sort(() => Math.random() - .5);
  const got = await Promise.all(cand.slice(0, 14).map(async src => {
    try {
      const f = await safeFetch(src, { accept: 'image/*', max: 5e6 });
      if (f.cut || !/^image\/(jpeg|png|webp)$/.test(f.type) || f.buf.length < 30000) return null;
      const id = crypto.createHash('sha256').update(f.buf).digest('hex').slice(0, 24);
      await store.mediaPut(id, f.type, f.buf);
      return `/m/${id}.${f.type === 'image/jpeg' ? 'jpg' : f.type.split('/')[1]}`;
    } catch (e) { return null; }
  }));
  const out = got.filter(Boolean).slice(0, 10);
  console.log('stock salvas', q, out.length, 'de', Math.min(14, cand.length));
  if (out.length) await store.kvSet(key, { photos: out, at: Date.now() }).catch(() => {});
  return out;
}

async function safeFetch(url, { accept = 'text/html', max = 1.5e6, ua } = {}) {
  let u = new URL(url);
  for (let hop = 0; hop < 4; hop++) {
    if (!/^https?:$/.test(u.protocol)) throw new Error('URL inválida');
    const { address } = await dns.lookup(u.hostname);
    if (privateIp(address) && process.env.ALLOW_PRIVATE_FETCH !== '1') throw new Error('Endereço bloqueado');
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(9000), headers: { 'User-Agent': ua || 'Mozilla/5.0 (compatible; PortalProspectPRO/2.0; +https://portalcentralia.com.br)', 'Accept': accept, 'Accept-Language': 'pt-BR,pt;q=0.9' } });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location'), u); continue; }
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: 502 });
    const len = Number(r.headers.get('content-length') || 0); if (len > max) throw new Error('Arquivo grande demais');
    const chunks = []; let size = 0, cut = false;
    for await (const c of r.body) { size += c.length; if (size > max) { cut = true; break; } chunks.push(c); }
    return { url: u.href, type: (r.headers.get('content-type') || '').split(';')[0].trim(), buf: Buffer.concat(chunks), cut };
  }
  throw new Error('Redirecionamentos demais');
}
const decode = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/\s+/g, ' ').trim();
function meta(html, key) { const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, 'i'); const m = html.match(re); if (!m) return ''; const c = m[0].match(/content=["']([^"']*)["']/i); return c ? decode(c[1]) : ''; }
function absol(base, u) { try { return new URL(decode(u), base).href; } catch (e) { return ''; } }
async function enrich(url) {
  const isSocial = /instagram\.com|facebook\.com|fb\.com/i.test(url);
  const page = await safeFetch(url, { ua: isSocial ? 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)' : '' });
  const html = page.buf.toString('utf8'), base = page.url, out = { source: base, kind: isSocial ? (/instagram/i.test(base) ? 'instagram' : 'facebook') : 'site' };
  out.title = meta(html, 'og:title') || decode((html.match(/<title[^>]*>([^<]*)/i) || [])[1]);
  let desc = meta(html, 'og:description') || meta(html, 'description');
  if (isSocial) desc = desc.replace(/^[\d.,\skmKMil]+(Followers|seguidores)[^-–]*[-–]\s*/i, '').replace(/^See Instagram photos and videos from .*?\)\s*/i, '').replace(/Veja fotos e vídeos do Instagram de .*?\)\s*/i, '');
  out.about = desc.slice(0, 280);
  const ogi = meta(html, 'og:image'); if (ogi) out.image = absol(base, ogi);
  if (isSocial) { out.logo = out.image; const f = (meta(html, 'og:description') || '').match(/([\d.,]+\s*[kKmM]?)\s*(Followers|seguidores)/i); if (f) out.followers = f[1].trim(); }
  if (!isSocial) {
    const icons = [...html.matchAll(/<link[^>]+rel=["'][^"']*(apple-touch-icon|icon)[^"']*["'][^>]*>/gi)].map(m => { const h = m[0].match(/href=["']([^"']+)["']/i); const sz = (m[0].match(/sizes=["'](\d+)/i) || [])[1]; return h ? { u: absol(base, h[1]), s: Number(sz || (m[1] === 'apple-touch-icon' ? 180 : 32)) } : null; }).filter(Boolean).sort((a, b) => b.s - a.s);
    const logoImg = [...html.matchAll(/<img[^>]+>/gi)].map(m => m[0]).find(t => /logo|marca|brand/i.test(t));
    const ld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(m => { try { return JSON.parse(m[1]); } catch (e) { return null; } }).filter(Boolean).flatMap(x => Array.isArray(x) ? x : (x['@graph'] || [x]));
    const org = ld.find(x => x && (x.logo || x.sameAs));
    const ldLogo = org && (typeof org.logo === 'string' ? org.logo : org.logo?.url);
    out.logo = ldLogo ? absol(base, ldLogo) : logoImg ? absol(base, (logoImg.match(/src=["']([^"']+)["']/i) || [])[1] || '') : (icons[0] && icons[0].s >= 120 ? icons[0].u : '');
    const links = [...html.matchAll(/href=["']([^"']+)["']/gi)].map(m => decode(m[1])).concat(org?.sameAs ? [].concat(org.sameAs) : []);
    const find = re => (links.find(l => re.test(l)) || '').split('?')[0];
    out.socials = { instagram: find(/instagram\.com\/(?!p\/|reel|explore)[A-Za-z0-9_.]+/i), facebook: find(/facebook\.com\/(?!sharer|share|dialog|plugins)[A-Za-z0-9_.-]+/i), tiktok: find(/tiktok\.com\/@[A-Za-z0-9_.]+/i), youtube: find(/youtube\.com\/(@|channel\/|c\/)[A-Za-z0-9_.-]+/i) };
    const yt = html.match(/(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/|youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/);
    if (yt) out.video = yt[1];
    // lista de serviços: itens logo após um título de serviços
    const sec = html.match(/<h[1-4][^>]*>[^<]{0,40}(servi[cç]os|tratamentos|procedimentos|especialidades|card[aá]pio|o que fazemos|nossos produtos)[^<]{0,40}<\/h[1-4]>([\s\S]{0,6000})/i);
    if (sec) {
      const items = [...sec[2].matchAll(/<(?:h[3-5]|li|strong)[^>]*>([\s\S]*?)<\/(?:h[3-5]|li|strong)>/gi)].map(m => decode(m[1].replace(/<[^>]+>/g, ' '))).filter(t => t.length >= 3 && t.length <= 42 && !/http|@|©|\d{4,}/.test(t));
      const uniq = [...new Set(items)].slice(0, 6); if (uniq.length >= 3) out.services = uniq;
    }
  }
  return out;
}

/* ---------------- Instagram oficial (Meta) ---------------- */
const metaRedirect = req => (process.env.META_REDIRECT_BASE || `https://${String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0]}`) + '/api/meta/callback';
async function metaConn() { const box = await store.kvGet('meta:conn').catch(() => null); return box ? META.open(box) : null; }
function metaPublic(c) {
  if (!c) return { configured: META.configured(), connected: false };
  return { configured: META.configured(), connected: !!(c.igId && c.pageToken), user: c.user?.name || '', page: c.pageName, ig: c.igUser, granted: c.granted, declined: c.declined, pages: (c.pages || []).map(p => ({ name: p.name, ig: p.ig?.username || '' })), at: c.at, userExp: c.userExp };
}
async function storeIgMedia(url) {
  const f = await safeFetch(url, { accept: 'image/*', max: 8e6 });
  if (f.cut || !/^image\/(jpeg|png|webp)$/.test(f.type) || f.buf.length < 3000) throw new Error('mídia inválida');
  const id = crypto.createHash('sha256').update(f.buf).digest('hex').slice(0, 24);
  await store.mediaPut(id, f.type, f.buf);
  return `/m/${id}.${f.type === 'image/jpeg' ? 'jpg' : f.type.split('/')[1]}`;
}
// Consulta o perfil pelo Business Discovery e guarda logo e fotos no servidor (os links do Instagram expiram)
async function instagramImport(handle, force) {
  const ck = 'ig:' + handle, hit = await store.kvGet(ck).catch(() => null);
  if (hit && !force && Date.now() - hit.at < 7 * 864e5) return hit;
  const conn = await metaConn();
  const prof = await META.discover(conn, handle);
  const out = { at: Date.now(), username: prof.username, name: prof.name, bio: prof.bio, website: prof.website, followers: prof.followers, mediaCount: prof.mediaCount, logo: '', photos: [], reels: [], videos: [] };
  if (prof.avatar) out.logo = await storeIgMedia(prof.avatar).catch(() => '');
  const pics = prof.items.filter(i => i.img && (i.type === 'image' || i.type === 'album')).slice(0, 10);
  const got = await Promise.all(pics.map(async i => { try { return { src: await storeIgMedia(i.img), caption: i.caption.split('\n')[0].slice(0, 140), permalink: i.permalink }; } catch (e) { return null; } }));
  out.photos = got.filter(Boolean);
  out.reels = prof.items.filter(i => i.type === 'reel' || i.type === 'video').slice(0, 3).map(i => ({ permalink: i.permalink, caption: i.caption.split('\n')[0].slice(0, 140) }));
  out.captions = prof.items.map(i => i.caption).filter(Boolean).slice(0, 12);
  await store.kvSet(ck, out).catch(() => {});
  console.log('instagram importado', handle, 'fotos', out.photos.length, 'reels', out.reels.length);
  return out;
}
function legalPage(title, body) {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Prospecta PRO</title><style>body{font:16px/1.65 system-ui,sans-serif;margin:0;background:#f6f7fb;color:#1b2333}main{max-width:760px;margin:auto;padding:40px 22px 80px}h1{font-size:28px;line-height:1.2}h2{font-size:19px;margin-top:30px}small{color:#64748b}a{color:#4338ca}</style></head><body><main>${body}</main></body></html>`;
}
const CONTACT = process.env.CONTACT_EMAIL || 'crissila.suporte@gmail.com';
const PRIVACY = () => legalPage('Política de Privacidade', `<h1>Política de Privacidade — Prospecta PRO</h1><small>Última atualização: ${new Date().toISOString().slice(0, 10)}</small>
<p>O Prospecta PRO é uma ferramenta interna da Central IA (portalcentralia.com.br) usada para preparar prévias de sites profissionais para empresas.</p>
<h2>Quais dados usamos</h2><p>Usamos apenas informações públicas de perfis <b>profissionais</b> do Instagram (nome, biografia, site, foto do perfil, publicações e legendas), obtidas pela API oficial da Meta (Business Discovery), além de dados públicos de empresas no Google. Não acessamos mensagens, não publicamos conteúdo e não administramos contas de terceiros.</p>
<h2>Para que usamos</h2><p>Exclusivamente para montar a prévia do site da própria empresa consultada, que é enviada a ela como proposta.</p>
<h2>Conta conectada</h2><p>A pessoa que conecta o Facebook ao Prospecta PRO autoriza permissões apenas de leitura (instagram_basic, instagram_manage_insights, pages_show_list, pages_read_engagement, business_management). A permissão instagram_manage_insights é exigida pela Meta para a consulta de perfis profissionais (Business Discovery); não usamos métricas de terceiros. Os tokens ficam cifrados no servidor e nunca são exibidos no navegador.</p>
<h2>Armazenamento e retenção</h2><p>Fotos e textos usados numa prévia ficam guardados enquanto a prévia existir. Consultas em cache expiram em 7 dias. Os dados não são vendidos nem compartilhados com terceiros.</p>
<h2>Seus direitos e exclusão</h2><p>Qualquer empresa pode pedir a remoção dos seus dados e da prévia. Veja <a href="/exclusao-de-dados">Instruções de exclusão de dados</a> ou escreva para <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`);
const DELETION = code => legalPage('Exclusão de dados', `<h1>Exclusão de dados — Prospecta PRO</h1>${code ? `<p><b>Pedido recebido.</b> Código de confirmação: <code>${String(code).replace(/[^a-z0-9]/gi, '')}</code>. Os dados ligados a esta conta foram removidos do Prospecta PRO.</p>` : ''}
<h2>Se você conectou seu Facebook ao Prospecta PRO</h2><ol><li>Abra o Facebook › Configurações e privacidade › Configurações › Integrações comerciais (ou Apps e sites).</li><li>Remova o app <b>Prospecta PRO</b>. A Meta nos avisa automaticamente e apagamos os tokens e dados guardados dessa conexão.</li></ol>
<h2>Se a sua empresa recebeu uma prévia de site</h2><p>Envie um e-mail para <a href="mailto:${CONTACT}">${CONTACT}</a> com o link da prévia ou o @ do Instagram. Apagamos a prévia, as fotos e os textos guardados em até 7 dias e confirmamos por e-mail.</p>`);

/* ---------------- Prévias ---------------- */
function previewLink(host, slug) { return DOMAIN ? `https://${slug}.${DOMAIN}/` : `https://${host}/p/${slug}/`; }
const imgDeps = { safeFetch: (...a) => safeFetch(...a), store, port: PORT, log: (...a) => console.log(...a) };
const imgJobs = new Map();
function imagesFor(lead, budgetMs) {
  const k = lead.slug || lead.name;
  if (!imgJobs.has(k)) imgJobs.set(k, IMG.buildManifest(imgDeps, lead, { budgetMs }).finally(() => imgJobs.delete(k)));
  return imgJobs.get(k);
}
// Site próprio (arquivo feito fora do motor): imagens marcadas com data-foto="N" recebem a N-ésima foto real
// do lead (você > Instagram > Google) e data-logo recebe o logo da marca. Sem foto real, fica a imagem do arquivo.
function fillRealImages(html, photos, logo) {
  let used = 0;
  const out = html.replace(/<img\b[^>]*>/gi, tag => {
    let src = '';
    const n = (tag.match(/\sdata-foto="(\d{1,2})"/i) || [])[1];
    if (n && photos[+n - 1]) src = photos[+n - 1];
    else if (/\sdata-logo\b/i.test(tag) && logo) src = logo;
    if (!src) return tag;
    used++;
    return /\ssrc="[^"]*"/i.test(tag) ? tag.replace(/\ssrc="[^"]*"/i, ` src="${src}"`) : tag.replace(/^<img/i, `<img src="${src}"`);
  });
  return { html: out, used };
}
// Barra "Ver os outros modelos" nos modelos abertos a partir da página de escolha (só quando há mais de um).
// Fica no canto inferior esquerdo, longe do botão de WhatsApp dos sites, e some ao imprimir.
function backBar(html, base, n, total) {
  const bar = `<a id="pp-back" href="${base}" style="position:fixed;left:14px;bottom:14px;z-index:2147483647;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px 0 12px;border-radius:999px;background:rgba(14,16,19,.88);color:#fff;font:600 14px/1 system-ui,-apple-system,Segoe UI,sans-serif;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.25);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Ver os outros modelos <span style="opacity:.6;font-weight:500">${n}/${total}</span></a><style>@media print{#pp-back{display:none}}</style><script>try{if(self!==top)document.getElementById('pp-back').remove()}catch(e){}</script>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, bar + '</body>') : html + bar;
}
async function servePreview(req, res, slug, rest, host) {
  const p = await store.prevGet(slug);
  if (!p) return send(res, 404, notFound(), 'text/html; charset=utf-8');
  if(p.hosting?.provider==='cloudflare-pages'){
    if(p.hosting.state==='active'&&p.hosting.url){res.writeHead(302,{Location:p.hosting.url,'Cache-Control':'no-store'});return res.end();}
    return send(res,410,notFound(),'text/html; charset=utf-8');
  }
  const lead = { ...p.lead, slug };
  const path0 = new URL(req.url, 'http://x').pathname, base = path0.slice(0, path0.length - (rest || '').length).replace(/\/?$/, '/');
  const trackView = () => { if (!/[?&]preview=1/.test(req.url) && !/bot|crawl|spider|preview|facebookexternalhit|whatsapp/i.test(req.headers['user-agent'] || '')) store.prevView(slug).catch(() => {}); };
  // Lead com arquivo(s) de site próprio (feito com o Claude fora do motor de templates): serve direto quando é
  // só um; com mais de um, mostra uma página de escolha entre eles (customChooser) — sem modelos nem manifesto
  // de imagens do Google. lead.siteHtml (singular) é o formato antigo, mantido para prévias já publicadas assim.
  const files = Array.isArray(lead.siteFiles) && lead.siteFiles.length ? lead.siteFiles
    : (lead.siteHtml ? [{ name: lead.siteFileName, label: '', html: lead.siteHtml }] : null);
  if (files) {
    if (files.length === 1) {
      if (rest && rest !== '/') return send(res, 404, notFound(), 'text/html; charset=utf-8');
      trackView();
      return send(res, 200, files[0].html, 'text/html; charset=utf-8', { 'Cache-Control': 'public, max-age=60', 'X-Frame-Options': 'SAMEORIGIN' });
    }
    const n0 = (rest.match(/^\/?(\d{1,2})\/?$/) || [])[1], n = n0 && +n0 >= 1 && +n0 <= files.length ? +n0 : undefined;
    if (n) return send(res, 200, backBar(files[n - 1].html, base, n, files.length), 'text/html; charset=utf-8', { 'Cache-Control': 'public, max-age=60', 'X-Frame-Options': 'SAMEORIGIN' });
    if (!rest || rest === '/') { trackView(); return send(res, 200, TPL.customChooser(lead, files, p.seller || {}), 'text/html; charset=utf-8', { 'Cache-Control': 'public, max-age=60', 'X-Frame-Options': 'SAMEORIGIN' }); }
    return send(res, 404, notFound(), 'text/html; charset=utf-8');
  }
  if (IMG.manifestStale(lead.imgs, [...new Set([...TPL.modelsOf(lead), ...TPL.applicable(lead)])])) {
    // Prévias antigas ou incompletas ganham o manifesto de imagens na primeira visita (sem mudar mais depois)
    try { lead.imgs = await imagesFor(lead, 12000); delete lead.stockPhotos; await store.prevSetLead(slug, { ...p.lead, imgs: lead.imgs }); } catch (e) { console.error('manifesto', slug, e.message); }
  }
  const n0 = (rest.match(/^\/?(\d{1,3})\/?$/) || [])[1], n = n0 && TPL.has(+n0) && (+n0 <= 6 || TPL.applicable(lead).includes(+n0) || TPL.modelsOf(lead).includes(+n0)) ? n0 : undefined; // layout de outro segmento não abre
  let html;
  if (n) { html = TPL.render(lead, +n); const ms = TPL.modelsOf(lead), i = ms.indexOf(+n); if (ms.length > 1 && i >= 0) html = backBar(html, base, i + 1, ms.length); }
  else if (!rest || rest === '/') { html = TPL.chooser(lead, p.seller || {}); if (!/[?&]preview=1/.test(req.url) && !/bot|crawl|spider|preview|facebookexternalhit|whatsapp/i.test(req.headers['user-agent'] || '')) store.prevView(slug).catch(() => {}); }
  else return send(res, 404, notFound(), 'text/html; charset=utf-8');
  html = html.replace(/content="\/api\/photo/g, `content="https://${host}/api/photo`);
  send(res, 200, html, 'text/html; charset=utf-8', { 'Cache-Control': 'public, max-age=60', 'X-Frame-Options': 'SAMEORIGIN' });
}
const notFound = () => `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prévia não encontrada</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui;background:#f4f6fa;color:#152039;text-align:center;padding:24px}</style></head><body><div><h1>Prévia não encontrada</h1><p>Confira o link recebido ou fale com quem te enviou.</p></div></body></html>`;

/* ---------------- Hospedagem Cloudflare Pages ---------------- */
const CF_ORIGIN=(()=>{try{const u=new URL(process.env.CF_PUBLIC_ORIGIN||process.env.RENDER_EXTERNAL_URL||'https://centralia-prospect-pro.onrender.com');return u.protocol==='https:'?u.origin:'';}catch(_){return '';}})();
const cfReady=()=>!!pool&&!!PASS&&!!CF_ORIGIN;
const cfQuotaKey=()=> 'cf:quota:'+new Date().toISOString().slice(0,7);
async function cfConfig(){
  const s=await store.kvGet('cf:settings')||{};let credentials=null;
  try{
    if(process.env.CLOUDFLARE_ACCOUNT_ID&&process.env.CLOUDFLARE_API_TOKEN)credentials={account:process.env.CLOUDFLARE_ACCOUNT_ID,token:process.env.CLOUDFLARE_API_TOKEN};
    else if(s.sealed)credentials=CFP.unseal(SECRET,s.sealed);
    if(credentials&&!CFP.valid(credentials.account,credentials.token))credentials=null;
  }catch(_){credentials=null;}
  return {s,credentials,enabled:cfReady()&&!!credentials&&s.enabled===true&&s.testPassed===true,autoRemove:s.autoRemove!==false};
}
async function cfStatus(verify=false){
  const c=await cfConfig(),r={ready:cfReady(),configured:!!c.credentials,enabled:c.enabled,testPassed:c.s.testPassed===true,smoke:c.s.smoke||null,autoRemove:c.autoRemove,limit:CFP.LIMIT,monthLimit:CFP.MONTH_LIMIT,monthUsed:(await store.kvGet(cfQuotaKey()))?.count||0,projects:await store.cfList()};
  if(verify&&c.credentials){try{r.total=await CFP.client(c.credentials).count();r.verified=true;}catch(_){r.verified=false;}}
  return r;
}
let cfQueue=Promise.resolve();
function cfSerial(fn){const p=cfQueue.then(fn,fn);cfQueue=p.catch(()=>{});return p;}
function cfFail(message,status=409){const e=Error(message);e.status=status;throw e;}
async function cfIsSold(row){
  if(!row)return false;
  const crm=await store.kvGet('state');
  return row.lead?.status==='fechado'||(crm?.leads||[]).some(l=>(l.slug===row.slug||(row.lead?.id&&l.id===row.lead.id))&&l.status==='fechado');
}
async function cfPublish(slug,lead,seller){
  return cfSerial(async()=>{
    const prior=await store.prevGet(slug);
    if(prior)cfFail('Esse identificador já está em uso. Nenhum link foi substituído.');
    const c=await cfConfig();if(!c.enabled)cfFail('Ative a hospedagem automática nas Configurações.');
    const api=CFP.client(c.credentials);
    if(await api.count()>=CFP.LIMIT)cfFail('Limite preventivo de 90 projetos atingido. Remova apenas prévias não utilizadas.',429);
    const key=cfQuotaKey(),quota=await store.kvGet(key)||{count:0};
    if(quota.count>=CFP.MONTH_LIMIT)cfFail('Limite preventivo mensal de publicações atingido.',429);
    const token=crypto.randomBytes(32).toString('hex'),name=CFP.nameOf(lead.name),built=CFP.build(lead,seller,TPL,backBar,CF_ORIGIN,token);
    let h={provider:'cloudflare-pages',state:'publishing',name,eventToken:token,models:built.models,createdAt:new Date().toISOString()};
    if(!await store.cfReserve(slug,lead,seller,h))cfFail('Já existe uma publicação com esse identificador.');
    let owned=null;
    try{
      await store.kvSet(key,{count:quota.count+1});
      owned=await api.create(name);h={...h,owned};await store.cfUpdate(slug,h);
      const d=await api.deploy(owned,built.files,token);
      h={...h,state:'active',url:d.url,deploymentId:d.deploymentId,publishedAt:new Date().toISOString()};
      await store.cfUpdate(slug,h);
      return {url:h.url,slug,imgs:lead.imgs||null,hosting:'cloudflare',models:built.models};
    }catch(e){
      let cleaned=false;if(owned){try{await api.remove(owned);cleaned=true;}catch(_){}}
      h={...h,state:cleaned?'failed_removed':'failed',error:String(e.message).slice(0,240)};
      await store.cfUpdate(slug,h);cfFail('Publicação não concluída. '+h.error,503);
    }
  });
}
async function cfRemove(row,manual=false){
  if(row?.hosting?.provider!=='cloudflare-pages')cfFail('Prévia antiga ou não gerenciada. Exclusão bloqueada.');
  let h=row.hosting;
  if(['removed','failed_removed'].includes(h.state))return {ok:true,removed:true};
  if(h.state==='publishing')cfFail('Publicação em andamento. Exclusão bloqueada.');
  if(await cfIsSold(row))cfFail('Proposta fechada: site preservado.');
  if(!manual&&!row.declined_at)cfFail('Não há recusa confirmada.');
  if(!h.owned?.id)cfFail('A identidade do projeto remoto não está confirmada. Nenhum projeto foi excluído.');
  const c=await cfConfig();if(!c.credentials)cfFail('Cloudflare desconectado. Exclusão pendente.');
  h={...h,state:'delete_pending',deleteRequestedAt:new Date().toISOString()};await store.cfUpdate(row.slug,h);
  try{
    await CFP.client(c.credentials).remove(h.owned);
    await store.cfUpdate(row.slug,{...h,state:'removed',removedAt:new Date().toISOString(),error:null});
    return {ok:true,removed:true};
  }catch(e){
    await store.cfUpdate(row.slug,{...h,error:String(e.message).slice(0,240)});
    return {ok:true,removed:false,pending:true};
  }
}
async function cfEvent(req,res){
  const b=await readBody(req,4096);
  if(!slugOk(String(b.slug||'')))return json(res,400,{error:'Proposta inválida.'});
  const row=await store.prevGet(b.slug),h=row?.hosting,origin=String(req.headers.origin||'');
  if(h?.provider!=='cloudflare-pages'||!h.url||origin!==new URL(h.url).origin||!CFP.sameToken(b.token,h.eventToken))return json(res,403,{error:'Proposta não autorizada.'});
  const respond=(status,obj)=>send(res,status,obj,'application/json; charset=utf-8',{'Access-Control-Allow-Origin':origin,'Vary':'Origin'});
  if(b.type==='view'){
    if(h.state==='active'&&!/bot|crawl|spider|preview|ProspectaVerifier/i.test(req.headers['user-agent']||''))await store.prevView(b.slug);
    return respond(200,{ok:true});
  }
  if(b.type==='pick'){
    if(h.state!=='active'||row.declined_at)return respond(409,{error:'Proposta indisponível.'});
    if(!h.models?.includes(Number(b.n)))return respond(400,{error:'Modelo inválido.'});
    await store.prevPick(b.slug,Number(b.n));return respond(200,{ok:true});
  }
  if(b.type!=='decline')return respond(400,{error:'Evento inválido.'});
  try{
    const result=await cfSerial(async()=>{
      const fresh=await store.prevGet(b.slug);
      if(await cfIsSold(fresh))cfFail('Proposta fechada: site preservado.');
      if(fresh.hosting.state==='removed')return {ok:true,removed:true};
      if(!['active','delete_pending'].includes(fresh.hosting.state))cfFail('Proposta indisponível.');
      await store.prevDecline(b.slug);
      const c=await cfConfig();
      if(!c.autoRemove)return {ok:true,removed:false};
      try{return await cfRemove(await store.prevGet(b.slug));}
      catch(e){await store.cfUpdate(b.slug,{...fresh.hosting,state:'delete_pending',error:String(e.message).slice(0,240)});return {ok:true,removed:false,pending:true};}
    });
    return respond(200,result);
  }catch(e){return respond(e.status||500,{error:e.message||'Falha ao registrar a recusa.'});}
}
async function cfAdmin(req,res,p){
  if(!cfReady())return json(res,503,{error:'A integração exige senha ativa, HTTPS e banco persistente.'});
  if(p==='/api/cf/status'&&req.method==='GET')return json(res,200,await cfStatus(new URL(req.url,'http://x').searchParams.get('verify')==='1'));
  if(p==='/api/cf/connect'&&req.method==='POST'){
    const b=await readBody(req,4096),account=String(b.account||'').trim(),token=String(b.token||'').trim();
    if(!CFP.valid(account,token))return json(res,400,{error:'Informe o Account ID e um token API Pages válido.'});
    return json(res,200,await cfSerial(async()=>{
      const c=await cfConfig();
      if(c.credentials&&c.credentials.account!==account&&(await store.cfList()).some(x=>!['removed','failed_removed'].includes(x.state)))cfFail('Há projetos ativos na conta anterior. Troca de conta bloqueada.');
      const total=await CFP.client({account,token}).count();
      await store.kvSet('cf:settings',{...c.s,sealed:CFP.seal(SECRET,{account,token}),enabled:false,testPassed:false,smoke:null,autoRemove:c.autoRemove});
      return {...await cfStatus(),verified:true,total};
    }));
  }
  if(p==='/api/cf/smoke'&&req.method==='POST'){
    return json(res,200,await cfSerial(async()=>{
      const c=await cfConfig();if(!c.credentials)cfFail('Conecte o Cloudflare primeiro.');
      const api=CFP.client(c.credentials),pending=await store.kvGet('cf:smoke:pending');
      if(pending?.owned){
        await api.remove(pending.owned);
        await store.kvSet('cf:smoke:pending',{});
      }else if(pending?.name)cfFail('Existe um teste anterior com identidade não confirmada. Confira o projeto '+pending.name+' no Cloudflare antes de prosseguir.');
      if(await api.count()>=CFP.LIMIT)cfFail('Limite de projetos atingido.',429);
      const key=cfQuotaKey(),q=await store.kvGet(key)||{count:0};
      if(q.count>=CFP.MONTH_LIMIT)cfFail('Limite mensal de publicações atingido.',429);
      const token=crypto.randomBytes(32).toString('hex'),name=CFP.nameOf('teste-integracao'),slug='teste-integracao-'+crypto.randomBytes(5).toString('hex');
      const html='<html lang="pt-BR"><head><meta charset="utf-8"><title>Teste interno</title></head><body><h1>Teste técnico Prospecta PRO</h1><p>Sem dados de clientes.</p></body></html>';
      const built=CFP.build({id:slug,slug,name:'Teste técnico interno',siteFiles:[{html},{html:html.replace('Teste interno','Segundo modelo')}]},{},TPL,backBar,CF_ORIGIN,token);
      await store.kvSet(key,{count:q.count+1});
      await store.kvSet('cf:smoke:pending',{name});
      let owned=null,verified=false,deleted=false,report={ok:false,at:new Date().toISOString()};
      try{
        owned=await api.create(name);await store.kvSet('cf:smoke:pending',{name,owned});
        const d=await api.deploy(owned,built.files,token);
        verified=true;report.url=d.url;
      }catch(e){report.error=String(e.message).slice(0,240);}
      if(owned){try{await api.remove(owned);deleted=await api.isGone(owned);if(deleted)await store.kvSet('cf:smoke:pending',{});}catch(e){report.cleanupError=String(e.message).slice(0,240);}}
      report.ok=verified&&deleted;report.published=verified;report.deleted=deleted;
      await store.kvSet('cf:settings',{...c.s,testPassed:report.ok,enabled:report.ok&&c.s.enabled===true,smoke:report});
      return {...await cfStatus(),smoke:report};
    }));
  }
  if(p==='/api/cf/settings'&&req.method==='PUT'){
    const b=await readBody(req,4096);
    return json(res,200,await cfSerial(async()=>{
      const c=await cfConfig();
      if(b.enabled===true&&(!c.credentials||c.s.testPassed!==true))cfFail('Conecte o Cloudflare e conclua o teste real antes de ativar.');
      await store.kvSet('cf:settings',{...c.s,enabled:b.enabled===true,autoRemove:b.autoRemove===true});
      return cfStatus();
    }));
  }
  if(p==='/api/cf/decline'&&req.method==='POST'){
    const b=await readBody(req,4096);
    if(!slugOk(String(b.slug||''))||b.confirm!==b.slug)return json(res,400,{error:'Confirmação inválida.'});
    return json(res,200,await cfSerial(async()=>{
      const row=await store.prevGet(b.slug);
      if(!row?.hosting)return {ok:true,legacy:true};
      if(await cfIsSold(row))cfFail('Proposta fechada: site preservado.');
      if(!['active','delete_pending','removed'].includes(row.hosting.state))cfFail('Prévia indisponível.');
      await store.prevDecline(b.slug);
      if(!(await cfConfig()).autoRemove)return {ok:true,removed:false};
      try{return await cfRemove(await store.prevGet(b.slug));}
      catch(e){await store.cfUpdate(b.slug,{...row.hosting,state:'delete_pending',error:String(e.message).slice(0,240)});return {ok:true,pending:true};}
    }));
  }
  if(p==='/api/cf/remove'&&req.method==='POST'){
    const b=await readBody(req,4096);
    if(!slugOk(String(b.slug||''))||b.confirm!==b.slug)return json(res,400,{error:'Confirmação inválida.'});
    return json(res,200,await cfSerial(async()=>{
      const row=await store.prevGet(b.slug);
      if(row?.hosting?.state==='active'&&!(await cfIsSold(row)))await store.prevDecline(b.slug);
      return cfRemove(await store.prevGet(b.slug),true);
    }));
  }
  return json(res,404,{error:'Rota não encontrada'});
}

/* ---------------- Homologação: empresas fictícias para testar os modelos ---------------- */
const DEMO = [
  ['demo-advocacia', 'Marques & Lima Advocacia (demonstração)', 'Escritório de advocacia', ['lawyer'], ['Direito trabalhista', 'Direito de família', 'Direito empresarial', 'Direito imobiliário']],
  ['demo-salao', 'Studio Aurora Beleza (demonstração)', 'Salão de beleza', ['beauty_salon'], ['Coloração e mechas', 'Corte feminino', 'Escova e progressiva', 'Tratamentos capilares']],
  ['demo-barbearia', 'Navalha de Ouro Barbearia (demonstração)', 'Barbearia', ['barber_shop'], ['Corte masculino', 'Barba', 'Sobrancelha']],
  ['demo-oficina', 'Auto Center Rota Certa (demonstração)', 'Oficina mecânica', ['car_repair'], ['Freios', 'Suspensão', 'Injeção eletrônica', 'Troca de óleo']],
  ['demo-petshop', 'Patas & Cia Pet Shop (demonstração)', 'Pet shop', ['pet_store'], ['Banho e tosa', 'Rações e petiscos', 'Acessórios']],
  ['demo-restaurante', 'Cantina Bom Sabor (demonstração)', 'Restaurante', ['restaurant'], ['Massas artesanais', 'Carnes na brasa', 'Marmitas e delivery']],
  ['demo-contabilidade', 'Exata Contabilidade (demonstração)', 'Escritório de contabilidade', ['accounting'], ['Abertura de empresas', 'Imposto de renda', 'Folha de pagamento']],
  ['demo-odonto', 'Sorriso Pleno Odontologia (demonstração)', 'Dentista', ['dentist'], ['Ortodontia', 'Implantes', 'Clareamento', 'Limpeza']],
  ['demo-imobiliaria', 'Casa Nova Imóveis (demonstração)', 'Imobiliária', ['real_estate_agency'], ['Venda de imóveis', 'Locação', 'Avaliação de imóveis']],
  ['demo-academia', 'Força Total Academia (demonstração)', 'Academia', ['gym'], ['Musculação', 'Treino funcional', 'Personal trainer']],
  ['demo-pizzaria', 'Forno da Vila Pizzaria (demonstração)', 'Pizzaria', ['pizza_restaurant', 'restaurant'], ['Pizzas salgadas', 'Pizzas doces', 'Calzones', 'Bebidas']],
  ['demo-desconhecido', 'Grupo Horizonte Serviços (demonstração)', 'Empresa', ['establishment'], []]
];
async function seedDemo() {
  for (const [slug, name, category, types, services] of DEMO) {
    if (await store.prevGet(slug)) continue;
    const demoMenu = slug === 'demo-pizzaria' ? [{ cat: 'Pizzas salgadas', items: [{ n: 'Margherita', d: 'Molho de tomate, muçarela e manjericão', p: 52 }, { n: 'Calabresa', d: 'Calabresa fatiada e cebola', p: 54 }, { n: 'Quatro queijos', d: 'Muçarela, provolone, parmesão e gorgonzola', p: 62 }, { n: 'Portuguesa', d: 'Presunto, ovo, cebola e azeitona', p: 58 }] }, { cat: 'Pizzas doces', items: [{ n: 'Chocolate com morango', p: 56 }, { n: 'Banana com canela', p: 48 }] }, { cat: 'Calzones', items: [{ n: 'Calzone de frango com catupiry', p: 49 }] }, { cat: 'Bebidas', items: [{ n: 'Refrigerante 2 L', p: 14 }, { n: 'Suco natural 500 ml', p: 12 }] }] : null;
    const lead = { models: slug === 'demo-pizzaria' ? [7, 8, 9, 10, 11, 12] : [1, 2, 3, 4, 5, 6], name, category, types, city: 'Campinas', address: 'Rua Exemplo, 100 · Campinas, SP', phone: '(19) 99999-0000', wa: '5519999990000', rating: 4.8, reviewsCount: 87, slug,
      brand: services.length ? { services, ...(demoMenu ? { menu: demoMenu } : {}) } : {}, details: { hours: ['Segunda a sexta: 08:00–18:00', 'Sábado: 08:00–12:00'], highlights: ['Atendimento com hora marcada', 'Estacionamento'] } };
    await store.prevSet(slug, lead, { myName: 'Equipe Central IA', myWa: '5519999990000' });
  }
  for (const [slug] of DEMO) {
    const p = await store.prevGet(slug); if (!p || !IMG.manifestStale(p.lead.imgs, [...new Set([...TPL.modelsOf(p.lead), ...TPL.applicable(p.lead)])])) continue;
    try { const imgs = await imagesFor({ ...p.lead, slug }, 240000); const own = TPL.applicable({ ...p.lead, imgs }); await store.prevSetLead(slug, { ...p.lead, imgs, models: own[0] > 6 ? own : p.lead.models }); console.log('demo pronto', slug, imgs.seg, 'parcial:', imgs.partial, imgs.ms + 'ms'); } catch (e) { console.error('demo', slug, e.message); }
  }
}
async function homologPage() {
  const rows = [];
  for (const [slug, name] of DEMO) {
    const p = await store.prevGet(slug), im = p?.lead?.imgs;
    const cnt = im ? (p && p.lead ? TPL.modelsOf(p.lead) : []).map(m => ((im.m || {})[m] || []).filter(e => e.ill).length).join('/') : '…';
    rows.push(`<tr><td><b>${name.replace(/ \(demonstração\)/, '')}</b><br><small>${im ? im.segName + (im.partial ? ' · montando…' : '') : 'montando imagens…'}</small></td><td>${(p && p.lead ? TPL.modelsOf(p.lead) : [1, 2, 3, 4, 5, 6]).map(n => `<a href="/p/${slug}/${n}/" target="_blank">${TPL.FAMILIES[n].name}</a>`).join('<br>')}</td><td><a href="/p/${slug}/" target="_blank">Escolha</a></td><td>${cnt}</td></tr>`);
  }
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Homologação · Smart Image Engine</title><style>body{font:15px/1.5 system-ui;margin:0;padding:24px;background:#f4f6fa;color:#152039}main{max-width:900px;margin:auto}table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}td,th{padding:12px;border-bottom:1px solid #e6e9f0;text-align:left;vertical-align:top}a{color:#4f46e5;font-weight:600;margin-right:10px;white-space:nowrap}small{color:#64748b}</style></head><body><main><h1>Homologação · Smart Image Engine</h1><p>Ambiente de teste, separado do app em produção. Empresas fictícias, uma por segmento. Fontes de imagem ativas: <b>${IMG.activeProviders().join(' → ')}</b>${IMG.hasSharp() ? ' · otimização WebP ativa' : ''}.</p><table><tr><th>Empresa</th><th>Modelos</th><th>Página de escolha</th><th>Fotos ilustrativas por modelo</th></tr>${rows.join('')}</table><p><small>Recarregue esta página para ver o andamento: na primeira vez cada segmento busca e prepara as fotos (cerca de 1 minuto por segmento).</small></p></main></body></html>`;
}


/* Mantém o app acordado no plano grátis do Render (que dorme após 15 min sem visitas):
   a cada 10 min, das 7h às 24h (horário de Brasília), visita o próprio endereço público.
   De madrugada deixa dormir, para não estourar as 750 horas grátis do mês.
   KEEP_AWAKE=0 desliga; KEEP_AWAKE=24h mantém acordado o dia todo. */
function keepAwake() {
  const base = (process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, ''), mode = process.env.KEEP_AWAKE || 'dia';
  if (!base || mode === '0') return;
  const tick = () => {
    const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(new Date());
    if (mode !== '24h' && h < 7) return;
    fetch(base + '/healthz', { headers: { 'User-Agent': 'prospecta-keepawake' } }).catch(e => console.error('keep-awake', e.message));
  };
  setInterval(tick, 10 * 60e3).unref();
  console.log('Status · Manter acordado:', mode === '24h' ? '24h' : '7h–24h (Brasília)', base);
}


/* Prospecta PWA icons: generated from the same verified HD brand asset. */
const ppIconCache=new Map();
async function prospectaIcon(size,maskable=false){
 const key=size+':'+maskable;if(ppIconCache.has(key))return ppIconCache.get(key);
 const task=(async()=>{
  const sharp=require('sharp');
  const source=fs.readFileSync(APP_HTML,'utf8').match(/background-image:url\("data:image\/webp;base64,([A-Za-z0-9+/=]+)"\)/);
  if(!source)throw Error('Prospecta HD logo missing');
  const logo=Buffer.from(source[1],'base64');
  // Crop the globe emblem from the existing brand; no substitute symbol.
  const emblem=await sharp(logo).extract({left:120,top:0,width:600,height:345}).png().toBuffer();
  const inner=Math.round(size*(maskable?.68:.92));
  const art=await sharp(emblem).resize(inner,inner,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
  return sharp({create:{width:size,height:size,channels:4,background:'#080c13'}}).composite([{input:art,gravity:'centre'}]).png().toBuffer();
 })();
 ppIconCache.set(key,task);try{return await task}catch(e){ppIconCache.delete(key);throw e}
}

/* ---------------- Rotas ---------------- */
http.createServer(async (req, res) => {
  const host = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  try {
    // Motor compartilhado entre painel e servidor, sem depender de CDN.
    if (p === '/assets/prospect-templates.js' && req.method === 'GET') return send(res, 200, fs.readFileSync(path.join(__dirname, 'templates.js')), 'application/javascript; charset=utf-8', { 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    // Arquivos de imagem valem em qualquer endereço (painel, /p/ e subdomínio da prévia)
    const mm = p.match(/^\/m\/([a-f0-9]{24})\.(jpg|png|webp)$/);
    if (mm) { const m = await store.mediaGet(mm[1]); if (!m) return send(res, 404, 'not found', 'text/plain'); return send(res, 200, m.buf, m.type, { 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*' }); }
    const am = p.match(/^\/art\/([a-z_]{2,30})\/(\d{1,3})\.svg$/);
    if (am) return send(res, 200, IMG.art(am[1], am[2], /^[0-9a-f]{6}$/i.test(u.searchParams.get('c') || '') ? '#' + u.searchParams.get('c') : ''), 'image/svg+xml', { 'Cache-Control': 'public, max-age=604800' });
    // Prévia por subdomínio: empresa.DOMINIO
    if (DOMAIN && host.endsWith('.' + DOMAIN) && host !== 'www.' + DOMAIN && !p.startsWith('/api/')) {
      const slug = host.slice(0, -(DOMAIN.length + 1));
      if (!slugOk(slug)) return send(res, 404, notFound(), 'text/html; charset=utf-8');
      return servePreview(req, res, slug, p, host);
    }
    if (DOMAIN && (host === DOMAIN || host === 'www.' + DOMAIN) && !p.startsWith('/api/') && !['/privacidade', '/exclusao-de-dados', '/robots.txt'].includes(p)) {
      return send(res, 200, fs.readFileSync(LANDING), 'text/html; charset=utf-8', { 'Cache-Control': 'public, max-age=300' });
    }
    if (process.env.TEST_FIXTURES && p.startsWith('/__fx/')) { const f = path.join(process.env.TEST_FIXTURES, path.basename(p)); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f), 'image/jpeg') : send(res, 404, 'x', 'text/plain'); }
    if (p === '/homolog' && process.env.DEMO_SEED === '1') return send(res, 200, await homologPage(), 'text/html; charset=utf-8', { 'Cache-Control': 'no-store' });
    // Prévia por caminho: /p/empresa/
    const pm = p.match(/^\/p\/([a-z0-9-]+)(\/.*)?$/);
    if (pm) { if (!pm[2]) { res.writeHead(301, { Location: `/p/${pm[1]}/` }); return res.end(); } return servePreview(req, res, pm[1], pm[2], host); }

    if(req.method==='GET'||req.method==='HEAD'){
      if(p==='/prospecta-v3.webmanifest')return send(res,200,fs.readFileSync(path.join(__dirname,'public','prospecta.webmanifest')),'application/manifest+json; charset=utf-8');
      if(p==='/prospecta-sw.js')return send(res,200,fs.readFileSync(path.join(__dirname,'public','prospecta-sw.js')),'application/javascript; charset=utf-8',{'Service-Worker-Allowed':'/'});
      const icon=p.match(/^\/prospecta-icon-v3-(32|180|192|512|maskable-512)\.png$/);
      if(icon||p==='/favicon.ico'){const variant=icon?icon[1]:'32';const size=variant==='maskable-512'?512:Number(variant);return send(res,200,await prospectaIcon(size,variant==='maskable-512'),'image/png',{'Cache-Control':'public, max-age=86400'});}
    }
    if (p === '/' || p === '/painel' || p === '/painel/' || p === '/index.html') {
      const mobile = req.headers['sec-ch-ua-mobile'] === '?1' || /Android|iPhone|iPad|iPod|Mobile/i.test(String(req.headers['user-agent'] || ''));
      let page = fs.readFileSync(APP_HTML, 'utf8');
      if (mobile) page = page.replace('<link rel="manifest" href="/prospecta-v3.webmanifest">', '').replace('<meta name="apple-mobile-web-app-capable" content="yes">', '');
      return send(res, 200, page, 'text/html; charset=utf-8', { 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex', 'Vary': 'User-Agent, Sec-CH-UA-Mobile' });
    }
    if (p === '/robots.txt') return send(res, 200, 'User-agent: *\nAllow: /privacidade\nAllow: /exclusao-de-dados\nDisallow: /\n', 'text/plain');
    if (p === '/healthz') return send(res, 200, 'ok', 'text/plain');

    // API pública
    if (p === '/api/health') return json(res, 200, { stock: true, stockFrom: stockSources(), images: { providers: IMG.activeProviders(), sharp: IMG.hasSharp(), segments: SEG.CATALOG.length }, homolog: !!process.env.DEMO_SEED, meta: META.configured(), google: !!GKEY, webDiscovery: !!WEB_KEY && !!pool, webQuota: await webQuotaStatus(), db: pool ? 'postgres' : 'temporario', domain: DOMAIN, auth: !!PASS });
    if (p === '/api/login' && req.method === 'POST') {
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0];
      const t = tries.get(ip) || { n: 0, at: Date.now() };
      if (Date.now() - t.at > 15 * 60e3) { t.n = 0; t.at = Date.now(); }
      if (t.n >= 10) return json(res, 429, { error: 'Muitas tentativas. Aguarde 15 minutos.' });
      const b = await readBody(req, 1e4);
      const ok = PASS && typeof b.password === 'string' && b.password.length === PASS.length && crypto.timingSafeEqual(Buffer.from(b.password), Buffer.from(PASS));
      if (!PASS) return json(res, 200, { token: sign(Date.now() + 90 * 864e5) });
      if (!ok) { t.n++; tries.set(ip, t); return json(res, 401, { error: 'Senha incorreta.' }); }
      tries.delete(ip);
      return json(res, 200, { token: sign(Date.now() + 90 * 864e5) });
    }
    if (p === '/api/photo') {
      const n = u.searchParams.get('n') || '', ref = u.searchParams.get('r') || '', w = Math.min(1600, Math.max(200, Number(u.searchParams.get('w')) || 1600));
      let ph;
      if (ref) {
        if (!/^[A-Za-z0-9_-]{20,1200}$/.test(ref)) return json(res, 400, { error: 'Foto inválida' });
        ph = await photoLegacy(ref, w);
      } else {
        if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(n)) return json(res, 400, { error: 'Foto inválida' });
        ph = await photo(n, w);
      }
      return send(res, 200, ph.buf, ph.type, { 'Cache-Control': 'public, max-age=604800, immutable' });
    }
    if (p === '/api/img') {
      const src = u.searchParams.get('u') || '';
      if (!/^https?:\/\//i.test(src) || src.length > 2000) return json(res, 400, { error: 'Imagem inválida' });
      const k = 'img:' + src;
      let v = photoCache.get(k);
      if (!v) { const f = await safeFetch(src, { accept: 'image/*', max: 6e6 }); if (!/^image\//.test(f.type)) return json(res, 415, { error: 'Não é imagem' }); v = { type: f.type, buf: f.buf }; photoCache.set(k, v); if (photoCache.size > 160) photoCache.delete(photoCache.keys().next().value); }
      return send(res, 200, v.buf, v.type, { 'Cache-Control': 'public, max-age=604800' });
    }
    const eng = p.match(/^\/engine\/(templates\.js|layouts\/[a-z-]+\.js)$/);
    if (eng) { const f = path.join(__dirname, eng[1]); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f), 'application/javascript; charset=utf-8', { 'Cache-Control': 'no-cache' }) : send(res, 404, 'x', 'text/plain'); }
    if (p === '/privacidade') return send(res, 200, PRIVACY(), 'text/html; charset=utf-8');
    if (p === '/exclusao-de-dados') return send(res, 200, DELETION(u.searchParams.get('codigo') || ''), 'text/html; charset=utf-8');
    if (p === '/api/meta/callback') {
      const done = (ok, msg) => send(res, 200, legalPage('Instagram', `<h1>${ok ? 'Instagram conectado ✓' : 'Não foi possível conectar'}</h1><p>${msg}</p><p><a href="/">Voltar ao Prospecta PRO</a></p>`), 'text/html; charset=utf-8');
      if (!META.configured()) return done(false, 'O app da Meta ainda não está configurado no servidor.');
      if (u.searchParams.get('error')) return done(false, 'A autorização foi cancelada no Facebook.');
      if (!META.checkState(u.searchParams.get('state'))) return done(false, 'Link de autorização expirado. Tente de novo pelo painel.');
      try {
        const c = await META.finishLogin(u.searchParams.get('code') || '', metaRedirect(req));
        await store.kvSet('meta:conn', META.seal(c));
        console.log('meta conectado', c.user.name, 'paginas', c.pages.length, 'ig', c.igUser || '(nenhum)', 'permissoes', c.granted.join(','));
        return done(!!c.igId, c.igId ? `Conta profissional <b>@${c.igUser}</b> (Página ${c.pageName}) conectada. As consultas de outros perfis já funcionam.` : `Seu Facebook foi conectado, mas nenhuma Página com Instagram profissional foi autorizada. Páginas vistas: ${c.pages.map(p => p.name).join(', ') || 'nenhuma'}.`);
      } catch (e) { console.error('meta callback', e.code, e.message); return done(false, 'A Meta recusou a conexão: ' + String(e.message).replace(/</g, '&lt;')); }
    }
    if (p === '/api/meta/data-deletion' && req.method !== 'POST') return json(res, 200, { ok: true, info: 'Envie o signed_request da Meta por POST.' });
    if (p === '/api/meta/data-deletion' && req.method === 'POST') {
      const raw = await new Promise((ok, ko) => { let d = ''; req.on('data', c => { d += c; if (d.length > 2e4) req.destroy(); }); req.on('end', () => ok(d)); req.on('error', ko); });
      const data = META.parseSigned(new URLSearchParams(raw).get('signed_request'));
      if (!data) return json(res, 400, { error: 'invalid' });
      const c = await metaConn();
      if (c && c.user && c.user.id === data.user_id) await store.kvSet('meta:conn', null);
      const code = crypto.randomBytes(6).toString('hex');
      console.log('meta exclusao solicitada', code);
      return json(res, 200, { url: `${metaRedirect(req).replace('/api/meta/callback', '')}/exclusao-de-dados?codigo=${code}`, confirmation_code: code });
    }
    if (p === '/api/cf/event' && req.method === 'POST') return await cfEvent(req,res);
    if (p === '/api/pick' && req.method === 'POST') {
      const b = await readBody(req, 2e3);
      if (slugOk(String(b.slug || '')) && TPL.has(+b.n) && !(await store.prevGet(b.slug))?.hosting) await store.prevPick(b.slug, +b.n);
      return json(res, 200, { ok: true });
    }

    if (p === '/api/decline' && req.method === 'POST') {
      const b = await readBody(req, 2e3);
      if (slugOk(String(b.slug || '')) && !(await store.prevGet(b.slug))?.hosting) await store.prevDecline(b.slug);
      return json(res, 200, { ok: true });
    }

    // API protegida
    if (p.startsWith('/api/')) {
      if (!authed(req)) return json(res, 401, { error: 'Entre com sua senha.' });
      if (p.startsWith('/api/cf/')) return await cfAdmin(req,res,p);
      if (p === '/api/meta/status') return json(res, 200, metaPublic(await metaConn()));
      if (p === '/api/meta/connect') { if (!META.configured()) return json(res, 400, { error: 'Faltam META_APP_ID e META_APP_SECRET no servidor.' }); return json(res, 200, { url: META.loginUrl(metaRedirect(req)) }); }
      if (p === '/api/meta/disconnect' && req.method === 'POST') { await store.kvSet('meta:conn', null); return json(res, 200, { ok: true }); }
      if (p === '/api/instagram') {
        const h = META.handleOf(u.searchParams.get('u') || '');
        if (!h) return json(res, 400, { error: 'Informe o @ ou o link do Instagram.' });
        try { return json(res, 200, await instagramImport(h, u.searchParams.get('force') === '1')); }
        catch (e) { return json(res, e.code === 'not_connected' ? 409 : 422, { error: e.message, code: e.code || 'erro' }); }
      }
      if (p === '/api/search') {
        const q = (u.searchParams.get('q') || '').trim();
        if (!q || q.length > 160) return json(res, 400, { error: 'Informe o segmento e a cidade.' });
        return json(res, 200, await search(q, u.searchParams.get('page') || ''));
      }
      if (p === '/api/presence' && req.method === 'POST') {
        const b = await readBody(req, 5e4);
        const items = Array.isArray(b.places) ? b.places.slice(0, 20) : [];
        return json(res, 200, await verifyPresence(items));
      }
      if (p === '/api/place') return json(res, 200, await details(u.searchParams.get('id') || ''));
      if (p === '/api/audit') return json(res, 200, await audit(u.searchParams.get('url') || ''));
      if (p === '/api/enrich') { const t = u.searchParams.get('url') || ''; if (!/^https?:\/\//i.test(t)) return json(res, 400, { error: 'Informe um endereço completo (https://…)' }); try { return json(res, 200, await enrich(t)); } catch (e) { return json(res, 200, { error: e.message || 'Não foi possível ler' }); } }
      if (p === '/api/registry' && req.method === 'GET') return json(res, 200, { entries: (await store.kvGet('registry')) || {}, gq: await gqStatus() });
      if (p === '/api/registry' && req.method === 'POST') {
        const b = await readBody(req, 5e5), add = {};
        for (const it of (Array.isArray(b.items) ? b.items : []).slice(0, 3000)) {
          const keys = [it.id ? 'id:' + String(it.id).slice(0, 200) : '', /^\d{10,13}$/.test(String(it.wa || '')) ? 'wa:' + it.wa : ''].filter(Boolean);
          const rec = { n: String(it.name || '').slice(0, 120), k: String(it.kind || 'saved').slice(0, 20), at: Number(it.at) || Date.now() };
          for (const k of keys) add[k] = rec;
        }
        if (!Object.keys(add).length) return json(res, 200, { ok: true, added: 0 });
        if (pool) await pool.query("insert into cia_kv(k,v,updated_at) values('registry',$1,now()) on conflict(k) do update set v=coalesce(cia_kv.v,'{}'::jsonb)||excluded.v, updated_at=now()", [add]);
        else mem.kv.registry = { ...(mem.kv.registry || {}), ...add };
        return json(res, 200, { ok: true, added: Object.keys(add).length });
      }
      if (p === '/api/state' && req.method === 'GET') return json(res, 200, (await store.kvGet('state')) || {});
      if (p === '/api/state' && req.method === 'PUT') { const b = await readBody(req); await store.kvSet('state', { leads: b.leads || [], settings: b.settings || {}, savedAt: Date.now() }); return json(res, 200, { ok: true }); }
      if (p === '/api/publish' && req.method === 'POST') {
        const b = await readBody(req, 20e6); // lead com até alguns arquivos de site próprio (siteFiles) + overhead do JSON
        const slug = String(b.slug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 50).replace(/^-+|-+$/g, '');   // tolera link fora do padrão em vez de recusar
        if (!slugOk(slug) || !b.lead?.name) return json(res, 400, { error: 'Dados da prévia inválidos.' });
        const prior=await store.prevGet(slug),cf=await cfConfig();
        if(prior&&(prior.hosting||cf.enabled)){
          if(prior.lead?.id&&b.lead.id&&prior.lead.id!==b.lead.id)return json(res,409,{error:'Este identificador pertence a outra proposta. Nenhuma prévia foi alterada.'});
          if(prior.hosting&&prior.hosting.state!=='active')return json(res,409,{error:'Prévia encerrada ou com publicação pendente. Consulte Configurações.'});
          return json(res,200,{url:prior.hosting?.url||previewLink(host,slug),slug,preserved:true,hosting:prior.hosting?'cloudflare':'legacy'});
        }
        const { _draft, _which, notes, stockPhotos, hosting, ...lead } = b.lead;
        lead.slug = slug;
        if (Array.isArray(lead.siteFiles) && lead.siteFiles.length) {
          if (lead.siteFiles.length > 4) return json(res, 400, { error: 'No máximo 4 opções de site por lead.' });
          delete lead.siteHtml; delete lead.siteFileName; delete lead.imgs; delete lead.models; // arquivos próprios: não busca manifesto de imagens nem modelos
          if (lead.siteFiles.some(f => /data-(foto|logo)\b/i.test(f.html || ''))) {
            const photos = await IMG.realPhotos(imgDeps, lead).catch(() => []);
            const lg = String(lead.brand?.logo || ''), logo = /^\/(m|api)\//.test(lg) ? lg : /^https?:\/\//i.test(lg) ? '/api/img?u=' + encodeURIComponent(lg) : '';
            let used = 0;
            lead.siteFiles = lead.siteFiles.map(f => { const r = fillRealImages(String(f.html || ''), photos, logo); used += r.used; return { ...f, html: r.html }; });
            console.log('site próprio', slug, 'fotos reais', photos.length, 'trocadas', used);
          }
        } else if (lead.siteHtml) { delete lead.imgs; delete lead.models; } // formato antigo (1 arquivo): idem
        else { try { lead.imgs = await imagesFor(lead, 40000); } catch (e) { console.error('manifesto', slug, e.message); delete lead.imgs; } }
        if(cf.enabled)return json(res,200,await cfPublish(slug,lead,b.seller||{}));
        await store.prevSet(slug, lead, b.seller || {});
        return json(res, 200, { url: previewLink(host, slug), slug, imgs: lead.imgs || null, hosting:'legacy' });
      }
      if (p === '/api/segments') return json(res, 200, SEG.CATALOG.map(x => ({ id: x.id, name: x.name, group: x.group })));
      if (p === '/api/previews') return json(res, 200, await store.prevStats());
      if (p === '/api/media' && req.method === 'POST') {
        const b = await readBody(req, 4e6);
        const m = String(b.data || '').match(/^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!m) return json(res, 400, { error: 'Imagem inválida' });
        const buf = Buffer.from(m[3], 'base64'); if (buf.length > 2.5e6) return json(res, 413, { error: 'Imagem grande demais' });
        const id = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 24), ext = m[2] === 'jpeg' ? 'jpg' : m[2];
        await store.mediaPut(id, m[1], buf);
        return json(res, 200, { url: `/m/${id}.${ext}` });
      }
      if (p === '/api/stock') {
        const q = (u.searchParams.get('q') || '').slice(0, 80).trim();
        if (!q) return json(res, 400, { error: 'Informe o tema' });
        return json(res, 200, { photos: await stockPhotos(q) });
      }
      return json(res, 404, { error: 'Rota não encontrada' });
    }
    return send(res, 404, notFound(), 'text/html; charset=utf-8');
  } catch (e) {
    console.error(p, e.message);
    if (!res.headersSent) json(res, e.status || 500, { error: e.message || 'Erro interno' });
  }
}).listen(PORT, '0.0.0.0', () => {
  initDb().then(() => { console.log('Banco pronto:', pool ? 'Postgres' : 'temporário'); if (pool && process.env.MIGRATE_TO) migrateTo(process.env.MIGRATE_TO); if (process.env.THUMBS_SLUG) saveThumbs(process.env.THUMBS_SLUG); }).catch(e => console.error('Banco:', e.message));
  console.log('Portal Prospect PRO na porta ' + PORT, DOMAIN ? '· prévias em *.' + DOMAIN : '');
  console.log('Status · Imagens:', IMG.activeProviders().join(' > '), '· sharp:', IMG.hasSharp() ? 'sim' : 'não', '· segmentos:', SEG.CATALOG.length);
  if (process.env.DEMO_SEED === '1') seedDemo().catch(e => console.error('demo', e.message));
  keepAwake();
  console.log('Status · Google Places:', GKEY ? 'configurado' : 'AUSENTE', '· Senha:', PASS ? 'ativa' : 'AUSENTE', '· Banco:', pool ? 'Postgres' : 'temporario (falta DATABASE_URL)');
});
