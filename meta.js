'use strict';
/* ===== Integração oficial Meta (Instagram API com login do Facebook) =====
   - Conexão única: o dono do app conecta UMA conta profissional do Instagram (ligada a uma Página).
   - Com ela, o Business Discovery consulta outros perfis profissionais pelo @ (nome, bio, foto, site, posts, reels).
   - Tokens ficam só no banco, cifrados com AES-256-GCM (chave derivada de APP_SECRET + META_APP_SECRET).
   - Nada de publicar, mandar mensagem ou administrar contas: permissões só de leitura. */
const crypto = require('crypto');

const V = process.env.META_GRAPH_VERSION || 'v23.0';
const GRAPH = `https://graph.facebook.com/${V}`;
const APP_ID = () => String(process.env.META_APP_ID || '').trim();
const APP_SECRET = () => String(process.env.META_APP_SECRET || '').replace(/\s+/g, '');
const CONFIG_ID = () => String(process.env.META_CONFIG_ID || '').trim();
const SCOPES = ['instagram_basic', 'instagram_manage_insights', 'pages_show_list', 'pages_read_engagement', 'business_management'];
const configured = () => !!(APP_ID() && APP_SECRET());

/* ---------- cifra dos tokens ---------- */
const key = () => crypto.createHash('sha256').update('cia-meta:' + (process.env.APP_SECRET || '') + ':' + APP_SECRET()).digest();
function seal(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') };
}
function open(box) {
  if (!box || !box.data) return null;
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(box.iv, 'base64'));
    d.setAuthTag(Buffer.from(box.tag, 'base64'));
    return JSON.parse(Buffer.concat([d.update(Buffer.from(box.data, 'base64')), d.final()]).toString('utf8'));
  } catch (e) { return null; }
}

/* ---------- Graph API ---------- */
class MetaError extends Error { constructor(msg, code, sub, status) { super(msg); this.code = code; this.sub = sub; this.status = status; } }
async function graph(path, params = {}, ms = 15000) {
  const u = new URL(path.startsWith('http') ? path : GRAPH + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') u.searchParams.set(k, v);
  if (params.access_token) u.searchParams.set('appsecret_proof', crypto.createHmac('sha256', APP_SECRET()).update(params.access_token).digest('hex'));
  const r = await fetch(u, { signal: AbortSignal.timeout(ms) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) { const e = j.error || {}; throw new MetaError(e.error_user_msg || e.message || `HTTP ${r.status}`, e.code, e.error_subcode, r.status); }
  return j;
}

/* ---------- OAuth ---------- */
const sign = s => crypto.createHmac('sha256', key()).update(s).digest('base64url').slice(0, 32);
function loginUrl(redirect) {
  const st = Date.now().toString(36) + '.' + crypto.randomBytes(6).toString('hex');
  const p = new URLSearchParams({ client_id: APP_ID(), redirect_uri: redirect, state: st + '.' + sign(st), response_type: 'code' });
  if (CONFIG_ID()) p.set('config_id', CONFIG_ID()); else p.set('scope', SCOPES.join(','));
  return `https://www.facebook.com/${V}/dialog/oauth?${p}`;
}
function checkState(state) {
  const [t, n, s] = String(state || '').split('.');
  if (!t || !n || !s || sign(t + '.' + n) !== s) return false;
  return Date.now() - parseInt(t, 36) < 15 * 60000;
}
async function finishLogin(code, redirect) {
  const short = await graph('/oauth/access_token', { client_id: APP_ID(), client_secret: APP_SECRET(), redirect_uri: redirect, code });
  const long = await graph('/oauth/access_token', { grant_type: 'fb_exchange_token', client_id: APP_ID(), client_secret: APP_SECRET(), fb_exchange_token: short.access_token });
  const userToken = long.access_token;
  const me = await graph('/me', { fields: 'id,name', access_token: userToken });
  const perms = (await graph('/me/permissions', { access_token: userToken })).data || [];
  // Páginas com Instagram profissional ligado (o token de Página vindo de token longo não expira)
  const pages = ((await graph('/me/accounts', { fields: 'id,name,access_token,instagram_business_account{id,username,name,profile_picture_url}', limit: 100, access_token: userToken })).data || []);
  const withIg = pages.filter(p => p.instagram_business_account);
  const pick = withIg[0];
  const conn = {
    at: Date.now(), user: { id: me.id, name: me.name },
    granted: perms.filter(p => p.status === 'granted').map(p => p.permission), declined: perms.filter(p => p.status !== 'granted').map(p => p.permission),
    userToken, userExp: long.expires_in ? Date.now() + long.expires_in * 1000 : 0,
    pages: pages.map(p => ({ id: p.id, name: p.name, ig: p.instagram_business_account ? { id: p.instagram_business_account.id, username: p.instagram_business_account.username } : null })),
    pageId: pick?.id || '', pageName: pick?.name || '', pageToken: pick?.access_token || '',
    igId: pick?.instagram_business_account.id || '', igUser: pick?.instagram_business_account.username || ''
  };
  return conn;
}

/* ---------- Business Discovery ---------- */
const MEDIA_FIELDS = 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,children{media_type,media_url,thumbnail_url}';
function handleOf(input) {
  const s = String(input || '').trim();
  const m = s.match(/instagram\.com\/(?!p\/|reel|reels|explore|stories)([A-Za-z0-9_.]{1,30})/i) || s.match(/^@?([A-Za-z0-9_.]{1,30})$/);
  return m ? m[1].replace(/\.+$/, '').toLowerCase() : '';
}
async function discover(conn, username, limit = 30) {
  if (!conn || !conn.igId || !conn.pageToken) throw new MetaError('Instagram não conectado', 'not_connected');
  const fields = `business_discovery.username(${username}){id,username,name,biography,website,profile_picture_url,followers_count,follows_count,media_count,media.limit(${limit}){${MEDIA_FIELDS}}}`;
  try {
    const j = await graph('/' + conn.igId, { fields, access_token: conn.pageToken }, 20000);
    return normalize(j.business_discovery);
  } catch (e) {
    if (e.code === 110 && e.sub === 2207013) throw new MetaError('Perfil não encontrado, privado ou não é uma conta profissional (Empresa/Criador).', 'not_business');
    if (e.code === 190 || e.code === 102) throw new MetaError('A conexão com o Instagram expirou. Conecte novamente em Configurações.', 'token');
    if (e.code === 4 || e.code === 17 || e.code === 32 || e.code === 613) throw new MetaError('Limite de consultas da Meta atingido. Tente de novo em alguns minutos.', 'rate');
    if (e.code === 10 || e.code === 200) throw new MetaError('O app ainda não tem permissão para esta consulta (' + e.message + ').', 'perm');
    throw e;
  }
}
// Lightweight identity-only lookup, no media downloads during prospecting.
async function discoverProfile(conn, username) {
  if (!conn || !conn.igId || !conn.pageToken) throw new MetaError('Instagram não conectado','not_connected');
  if (!/^[a-z0-9_.]{1,30}$/i.test(username)) throw new MetaError('Perfil inválido','invalid');
  const fields = `business_discovery.username(${username}){username,name,biography,website}`;
  const j = await graph('/' + conn.igId, {fields, access_token:conn.pageToken}, 5000);
  const b=j.business_discovery;
  if(!b || !b.username) throw new MetaError('Perfil não disponível','not_business');
  return {username:b.username,name:b.name||'',bio:b.biography||'',website:b.website||''};
}
function normalize(b) {
  const media = (b.media && b.media.data) || [];
  const items = media.map(m => {
    const kids = (m.children && m.children.data) || [];
    const img = m.media_type === 'VIDEO' ? (m.thumbnail_url || '') : (m.media_url || (kids.find(k => k.media_type === 'IMAGE') || {}).media_url || '');
    return { id: m.id, type: m.media_product_type === 'REELS' ? 'reel' : m.media_type === 'VIDEO' ? 'video' : m.media_type === 'CAROUSEL_ALBUM' ? 'album' : 'image', img, video: m.media_type === 'VIDEO' ? (m.media_url || '') : '', caption: (m.caption || '').slice(0, 600), permalink: m.permalink || '', ts: m.timestamp, likes: m.like_count || 0, extra: kids.filter(k => k.media_type === 'IMAGE' && k.media_url).slice(1, 4).map(k => k.media_url) };
  }).filter(x => x.img || x.video);
  return { id: b.id, username: b.username, name: b.name || '', bio: b.biography || '', website: b.website || '', avatar: b.profile_picture_url || '', followers: b.followers_count || 0, mediaCount: b.media_count || 0, items };
}

/* ---------- Pedido de exclusão de dados (signed_request da Meta) ---------- */
function parseSigned(sr) {
  const [sig, payload] = String(sr || '').split('.');
  if (!sig || !payload) return null;
  const exp = crypto.createHmac('sha256', APP_SECRET()).update(payload).digest('base64url');
  if (exp !== sig.replace(/=+$/, '')) return null;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch (e) { return null; }
}

module.exports = { configured, loginUrl, checkState, finishLogin, discover, discoverProfile, handleOf, seal, open, parseSigned, graph, SCOPES, V, MetaError };
