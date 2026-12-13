// Prospecta Leilões — servidor (Node 18+, sem dependências)
// Baixa a lista oficial de imóveis da Caixa por estado, extrai fotos e
// dados das páginas dos imóveis e serve o painel em /.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = +process.env.PORT || 3000;
const UFS = (process.env.UFS || 'SP').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
const REFRESH_H = +process.env.REFRESH_HOURS || 12;
const SAMPLE_DIR = process.env.SAMPLE_DIR || '';
const DATA_DIR = path.join(__dirname, 'data');                // lista salva no repositório (atualizada pelo GitHub)          // testes: lê CSV local em vez da Caixa
const CACHE_DIR = process.env.CACHE_DIR || path.join(__dirname, 'cache');
const CAIXA = 'https://venda-imoveis.caixa.gov.br';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

fs.mkdirSync(CACHE_DIR, { recursive: true });

// ---------------- utilidades ----------------
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const num = v => { v = String(v || '').replace(/[^\d,.-]/g, ''); if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.'); return parseFloat(v) || 0; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString(), ...a);

async function get(url, { binary = false, timeout = 30000 } = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9', Referer: CAIXA + '/sistema/busca-imovel.asp' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    return binary ? { buf, type: r.headers.get('content-type') || '' } : buf;
  } finally { clearTimeout(t); }
}
const decode = buf => { const u = buf.toString('utf8'); return u.includes('�') ? new TextDecoder('latin1').decode(buf) : u; };

// ---------------- lista CSV da Caixa ----------------
function parseCsv(txt, ufHint) {
  const lines = txt.split(/\r?\n/);
  const hi = lines.findIndex(l => /cidade/i.test(l) && /\buf\b/i.test(l));
  if (hi < 0) throw new Error('cabeçalho não encontrado');
  const sep = lines[hi].includes(';') ? ';' : ',';
  const H = lines[hi].split(sep).map(norm);
  const ix = k => H.findIndex(h => h.includes(k));
  const I = { id: ix('imovel'), uf: H.findIndex(h => h === 'uf'), cid: ix('cidade'), bai: ix('bairro'), end: ix('endereco'), pre: ix('preco'), ava: ix('avaliacao'), des: ix('desconto'), fin: ix('financiamento'), dsc: ix('descricao'), mod: ix('modalidade'), link: ix('link') };
  const out = [];
  for (const l of lines.slice(hi + 1)) {
    const r = l.split(sep); if (r.length < 5) continue;
    const c = i => (i >= 0 ? (r[i] || '').trim() : '');
    const id = c(I.id).replace(/\D/g, ''); if (!id) continue;
    const dsc = c(I.dsc);
    const m = (re) => { const x = dsc.match(re); return x ? parseFloat(x[1].replace(',', '.')) : null; };
    out.push({
      id, uf: c(I.uf) || ufHint, cidade: c(I.cid), bairro: c(I.bai), endereco: c(I.end),
      preco: num(c(I.pre)), avaliacao: num(c(I.ava)), desconto: num(c(I.des)),
      financiamento: I.fin >= 0 ? /^s/i.test(c(I.fin)) : null,
      descricao: dsc, tipo: (dsc.split(',')[0] || '').trim(),
      quartos: m(/(\d+)\s*qto/i), areaPrivativa: m(/([\d.,]+)\s*de\s*[áa]rea\s*privativa/i), areaTerreno: m(/([\d.,]+)\s*de\s*[áa]rea\s*do\s*terreno/i),
      modalidade: c(I.mod), link: /^https?:\/\//.test(c(I.link)) ? c(I.link) : `${CAIXA}/sistema/detalhe-imovel.asp?hdnOrigem=index&hdnimovel=${id}`,
    });
  }
  return { rows: out, hasFin: I.fin >= 0 };
}

const DB = { imoveis: [], porUF: {}, atualizado: null, erros: {}, novos: new Set() };
const cacheFile = path.join(CACHE_DIR, 'imoveis.json');
try { const c = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); Object.assign(DB.porUF, c.porUF || {}); DB.atualizado = c.atualizado; rebuild(); log('cache carregado', DB.imoveis.length); } catch { }

function rebuild() { DB.imoveis = Object.values(DB.porUF).flat(); }

function carregarArquivoDoRepo() {
  for (const uf of UFS) {
    const f = path.join(DATA_DIR, `Lista_imoveis_${uf}.csv`);
    try {
      const { rows } = parseCsv(decode(fs.readFileSync(f)), uf);
      if (rows.length && (!DB.porUF[uf] || !DB.porUF[uf].length)) { DB.porUF[uf] = rows; DB.fonte = 'arquivo do repositório'; DB.atualizado = DB.atualizado || fs.statSync(f).mtime.toISOString(); log(`lista ${uf} do repositório: ${rows.length}`); }
    } catch { }
  }
  rebuild();
}
carregarArquivoDoRepo();
try { DB.dataLista = fs.readFileSync(path.join(DATA_DIR, 'atualizado.txt'), 'utf8').trim(); } catch { }

async function atualizarLista() {
  for (const uf of UFS) {
    try {
      const buf = SAMPLE_DIR ? fs.readFileSync(path.join(SAMPLE_DIR, `Lista_imoveis_${uf}.csv`)) : await get(`${CAIXA}/listaweb/Lista_imoveis_${uf}.csv`, { timeout: 90000 });
      const { rows, hasFin } = parseCsv(decode(buf), uf);
      const antigos = new Set((DB.porUF[uf] || []).map(x => x.id));
      if (antigos.size) rows.forEach(x => { if (!antigos.has(x.id)) DB.novos.add(x.id); });
      DB.porUF[uf] = rows; DB.fonte = 'site da Caixa'; DB.erros[uf] = hasFin ? null : 'lista sem coluna de financiamento';
      log(`lista ${uf}: ${rows.length} imóveis, ${rows.filter(x => x.financiamento).length} aceitam financiamento`);
    } catch (e) { DB.erros[uf] = (DB.porUF[uf] || []).length ? null : 'a Caixa bloqueou o download automático'; log('erro lista', uf, e.message); }
    await sleep(1500);
  }
  rebuild(); if (DB.fonte === 'site da Caixa') DB.atualizado = new Date().toISOString();
  try { fs.writeFileSync(cacheFile, JSON.stringify({ porUF: DB.porUF, atualizado: DB.atualizado })); } catch { }
}

// ---------------- detalhe do imóvel (fotos, pagamento) ----------------
const detCache = new Map(); // id -> {fotos, pagamento, texto, ts}
const detFile = path.join(CACHE_DIR, 'detalhes.json');
try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(detFile, 'utf8')))) detCache.set(k, v); } catch { }
let detSaveT = null;
const saveDet = () => { clearTimeout(detSaveT); detSaveT = setTimeout(() => { try { fs.writeFileSync(detFile, JSON.stringify(Object.fromEntries(detCache))); } catch { } }, 5000); };

const fila = []; let ativos = 0; const MAX_PAR = 2;   // educado com o site da Caixa
function agendar(fn) { return new Promise((res, rej) => { fila.push({ fn, res, rej }); bomba(); }); }
async function bomba() {
  while (ativos < MAX_PAR && fila.length) {
    const j = fila.shift(); ativos++;
    j.fn().then(j.res, j.rej).finally(async () => { await sleep(400); ativos--; bomba(); });
  }
}

function textoLimpo(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d|tr)>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(n))
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}

async function detalhe(id) {
  const c = detCache.get(id);
  if (c && Date.now() - c.ts < 3 * 864e5) return c;
  return agendar(async () => {
    const out = { fotos: [], pagamento: [], texto: '', ts: Date.now(), ok: false };
    try {
      const html = decode(await get(`${CAIXA}/sistema/detalhe-imovel.asp?hdnOrigem=index&hdnimovel=${id}`));
      const set = new Set();
      for (const m of html.matchAll(/["'(]([^"'()]*\/fotos\/[^"'()\s]+\.(?:jpe?g|png|webp))/gi)) set.add(new URL(m[1], CAIXA + '/sistema/').href);
      out.fotos = [...set];
      const t = textoLimpo(html);
      const pg = t.match(/FORMAS? DE PAGAMENTO[\s\S]{0,600}/i);
      const bloco = pg ? pg[0] : t;
      if (/financiamento/i.test(bloco)) out.pagamento.push('Financiamento');
      if (/FGTS/i.test(bloco)) out.pagamento.push('FGTS');
      if (/recursos pr[óo]prios|[àa] vista/i.test(bloco)) out.pagamento.push('Recursos próprios');
      const ini = t.search(/Descri[çc][ãa]o/i);
      out.texto = (ini >= 0 ? t.slice(ini, ini + 1500) : t.slice(0, 1500)).trim();
      out.ok = true;
    } catch (e) { out.erro = e.message; }
    if (!out.fotos.length) out.fotos = [`${CAIXA}/fotos/F${id}21.jpg`]; // padrão da foto principal
    detCache.set(id, out); saveDet();
    return out;
  });
}

// ---------------- proxy de imagens ----------------
const imgCache = new Map(); // url -> {buf,type,ts}
async function imagem(u) {
  let url; try { url = new URL(u); } catch { return null; }
  if (url.hostname !== 'venda-imoveis.caixa.gov.br' || !url.pathname.startsWith('/fotos/')) return null;
  const c = imgCache.get(url.href); if (c) return c;
  const r = await agendar(() => get(url.href, { binary: true }));
  if (!/^image\//.test(r.type) || r.buf.length < 500) throw new Error('não é imagem');
  const v = { buf: r.buf, type: r.type, ts: Date.now() };
  imgCache.set(url.href, v); if (imgCache.size > 600) imgCache.delete(imgCache.keys().next().value);
  return v;
}

// ---------------- API ----------------
function filtrar(q) {
  const cids = (q.get('cidade') || '').split(',').map(norm).filter(Boolean);
  const uf = (q.get('uf') || '').toUpperCase();
  const fin = q.get('fin') ?? '1';
  const dmin = +q.get('descMin') || 0, pmax = +q.get('precoMax') || 0, pmin = +q.get('precoMin') || 0;
  const mod = q.get('mod') || '', tipo = norm(q.get('tipo')), txt = norm(q.get('q')), qmin = +q.get('quartos') || 0;
  const so = q.get('novos') === '1';
  let L = DB.imoveis.filter(x =>
    (!uf || x.uf === uf) && (!cids.length || cids.includes(norm(x.cidade))) &&
    (fin === '' || (fin === '1' ? x.financiamento === true : x.financiamento === false)) &&
    x.desconto >= dmin && (!pmax || x.preco <= pmax) && x.preco >= pmin &&
    (!mod || x.modalidade === mod) && (!tipo || norm(x.tipo).includes(tipo)) && (!qmin || (x.quartos || 0) >= qmin) &&
    (!txt || norm(x.bairro + ' ' + x.endereco + ' ' + x.descricao).includes(txt)) && (!so || DB.novos.has(x.id)));
  const ord = q.get('ord') || 'finPrimeiro';
  const finPrim = (a, b) => (b.financiamento === true) - (a.financiamento === true) || b.desconto - a.desconto;
  const S = { finPrimeiro: finPrim, desconto: (a, b) => b.desconto - a.desconto, preco: (a, b) => a.preco - b.preco, precoDesc: (a, b) => b.preco - a.preco, economia: (a, b) => (b.avaliacao - b.preco) - (a.avaliacao - a.preco) };
  L.sort(S[ord] || S.desconto);
  return L;
}

const send = (res, code, body, type = 'application/json; charset=utf-8', extra = {}) => {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};

const PUB = path.join(__dirname, 'public');
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'); const p = u.pathname;
  try {
    if (p === '/api/status') return send(res, 200, { ufs: UFS, total: DB.imoveis.length, financiamento: DB.imoveis.filter(x => x.financiamento).length, atualizado: DB.dataLista || DB.atualizado, fonte: DB.fonte || null, erros: DB.erros, novos: DB.novos.size });
    if (p === '/api/cidades') { const uf = (u.searchParams.get('uf') || '').toUpperCase(); const m = {}; for (const x of DB.imoveis) if (!uf || x.uf === uf) m[x.cidade] = (m[x.cidade] || 0) + 1; return send(res, 200, Object.entries(m).sort((a, b) => a[0].localeCompare(b[0], 'pt'))); }
    if (p === '/api/modalidades') return send(res, 200, [...new Set(DB.imoveis.map(x => x.modalidade).filter(Boolean))].sort());
    if (p === '/api/imoveis') {
      const L = filtrar(u.searchParams); const pg = Math.max(1, +u.searchParams.get('page') || 1), per = Math.min(60, +u.searchParams.get('per') || 24);
      return send(res, 200, { total: L.length, page: pg, itens: L.slice((pg - 1) * per, pg * per).map(x => ({ ...x, novo: DB.novos.has(x.id), detalhe: detCache.get(x.id) || null })) });
    }
    if (p === '/api/ids') { const ids = (u.searchParams.get('ids') || '').split(',').slice(0, 200); const s = new Set(ids); return send(res, 200, DB.imoveis.filter(x => s.has(x.id))); }
    let m;
    if ((m = p.match(/^\/api\/detalhe\/(\d{6,20})$/))) return send(res, 200, await detalhe(m[1]));
    if (p === '/api/lista-bruta') {
      const clean = v => String(v ?? '').replace(/[;\r\n]/g, ' ');
      const txt = ['N° do imóvel;UF;Cidade;Bairro;Endereço;Preço;Valor de avaliação;Desconto;Financiamento;Descrição;Modalidade de venda;Link de acesso',
        ...DB.imoveis.map(x => [x.id, x.uf, x.cidade, x.bairro, x.endereco, x.preco, x.avaliacao, x.desconto, x.financiamento ? 'Sim' : 'Não', x.descricao, x.modalidade, x.link].map(clean).join(';'))].join('\n');
      return send(res, 200, txt, 'text/plain; charset=utf-8', { 'X-Atualizado': DB.atualizado || '' });
    }
    if (p === '/api/exportar.csv') {
      const L = filtrar(u.searchParams); const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const csv = '﻿' + ['id;uf;cidade;bairro;endereco;tipo;quartos;preco;avaliacao;desconto;financiamento;modalidade;link', ...L.map(x => [x.id, x.uf, x.cidade, x.bairro, x.endereco, x.tipo, x.quartos, x.preco, x.avaliacao, x.desconto, x.financiamento ? 'Sim' : 'Não', x.modalidade, x.link].map(esc).join(';'))].join('\n');
      return send(res, 200, csv, 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="imoveis-caixa.csv"' });
    }
    if (p === '/img') {
      try { const r = await imagem(u.searchParams.get('u') || ''); if (!r) return send(res, 400, 'url inválida', 'text/plain'); return send(res, 200, r.buf, r.type, { 'Cache-Control': 'public, max-age=604800' }); }
      catch { return send(res, 404, 'sem imagem', 'text/plain'); }
    }
    if (p === '/api/atualizar' && req.method === 'POST') { atualizarLista(); return send(res, 202, { ok: true }); }
    if (p === '/api/upload') {
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
      if (req.method === 'OPTIONS') return send(res, 204, '', 'text/plain', cors);
      if (req.method !== 'POST') return send(res, 405, { erro: 'use POST' }, undefined, cors);
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > 20e6) return send(res, 413, { erro: 'arquivo grande demais' }, undefined, cors); chunks.push(c); }
      let parsed;
      try { parsed = parseCsv(decode(Buffer.concat(chunks)), ''); } catch { return send(res, 400, { erro: 'Este arquivo não parece a lista de imóveis da Caixa.' }, undefined, cors); }
      if (parsed.rows.length < 20) return send(res, 400, { erro: 'Lista vazia ou incompleta.' }, undefined, cors);
      const ufs = [...new Set(parsed.rows.map(x => x.uf))];
      for (const uf of ufs) {
        const novas = parsed.rows.filter(x => x.uf === uf);
        const antigos = new Set((DB.porUF[uf] || []).map(x => x.id));
        if (antigos.size) novas.forEach(x => { if (!antigos.has(x.id)) DB.novos.add(x.id); });
        DB.porUF[uf] = novas; DB.erros[uf] = null;
      }
      rebuild(); DB.atualizado = new Date().toISOString(); DB.dataLista = null; DB.fonte = 'enviada pelo app';
      try { fs.writeFileSync(cacheFile, JSON.stringify({ porUF: DB.porUF, atualizado: DB.atualizado })); } catch { }
      log('lista enviada pelo app', ufs.join(','), parsed.rows.length);
      return send(res, 200, { ok: true, total: parsed.rows.length, ufs, financiamento: parsed.rows.filter(x => x.financiamento).length }, undefined, cors);
    }
    // arquivos estáticos
    const f = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p));
    if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, 'não encontrado', 'text/plain');
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
    return send(res, 200, fs.readFileSync(f), types[path.extname(f)] || 'application/octet-stream');
  } catch (e) { log('erro', p, e.message); return send(res, 500, { erro: 'falha interna' }); }
}).listen(PORT, () => {
  log(`Prospecta Leilões no ar na porta ${PORT} · estados: ${UFS.join(', ')}`);
  atualizarLista();
  setInterval(atualizarLista, REFRESH_H * 3600e3);
});
