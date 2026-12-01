/* ===== Central IA — modelos de site gerados a partir dos dados do Google ===== */
const TPL = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const GROUPS = {
    food: { color:'#c2410c', words:['restaurant','cafe','bakery','bar','meal_takeaway','meal_delivery','pizza','ice_cream','confectionery','coffee','sandwich','steak','sushi','hamburger','food','restaurante','pizzaria','lanchonete','padaria','cafeteria','hamburgueria','churrascaria','açaí','acai','sorveteria','doceria','confeitaria','marmitaria'],
      hero:'Para comer bem em {city}', sub:'Comida feita com cuidado em {city}. Peça pelo WhatsApp ou venha nos visitar.', cta:'Fazer meu pedido',
      services:[['Cardápio completo','Pratos preparados na hora, com ingredientes selecionados.'],['Delivery e retirada','Peça pelo WhatsApp e receba onde estiver ou retire no local.'],['Para todos os momentos','Do almoço do dia a dia ao encontro com amigos e família.'],['Encomendas','Fale com a gente sobre pedidos especiais e eventos.']],
      about:'A {name} nasceu para servir comida boa, com atendimento atencioso, para quem mora e trabalha em {city}.' },
    barber: { color:'#1f2937', words:['barber_shop','barbearia','barber'],
      hero:'Seu corte em {city}', sub:'Barbearia em {city} com atendimento caprichado e hora marcada.', cta:'Agendar meu horário',
      services:[['Corte masculino','Do clássico ao moderno, com acabamento impecável.'],['Barba','Modelagem, toalha quente e finalização.'],['Sobrancelha e acabamento','Os detalhes que fazem diferença no visual.'],['Hora marcada','Agende pelo WhatsApp e seja atendido sem espera.']],
      about:'Na {name} você encontra um ambiente descontraído e profissionais que cuidam de cada detalhe do seu visual.' },
    beauty: { color:'#be185d', words:['hair_salon','beauty_salon','nail_salon','spa','hair_care','beauty','salão','salao','beleza','estética','estetica','manicure','cabeleireir','sobrancelha','depila','maquiagem'],
      hero:'Para cuidar de você em {city}', sub:'Beleza e bem-estar em {city}, com atendimento personalizado e hora marcada.', cta:'Agendar horário',
      services:[['Cabelo','Cortes, escovas, coloração e tratamentos.'],['Unhas','Manicure, pedicure e alongamentos.'],['Estética','Cuidados para a pele e para a autoestima.'],['Hora marcada','Agende pelo WhatsApp no melhor horário para você.']],
      about:'A {name} é um espaço pensado para você se cuidar, com profissionais atenciosos e um ambiente acolhedor.' },
    health: { color:'#0e7490', words:['dentist','doctor','hospital','physiotherapist','medical_lab','health','dental_clinic','medical_clinic','psychologist','chiropractor','dentista','odonto','clínica','clinica','médic','medic','fisioterap','psicólog','psicolog','laboratório','nutricion','fonoaudi','oftalmo','pediatr','dermato'],
      hero:'Atendimento de saúde em {city}', sub:'Atendimento humanizado em {city}. Agende sua consulta pelo WhatsApp.', cta:'Agendar consulta',
      services:[['Consultas e avaliações','Atendimento cuidadoso, com tempo para ouvir você.'],['Tratamentos','Planos de cuidado pensados para cada paciente.'],['Estrutura confortável','Um ambiente preparado para receber você bem.'],['Agendamento fácil','Marque pelo WhatsApp, sem complicação.']],
      about:'Na {name}, cada paciente é atendido com atenção, clareza e respeito, do primeiro contato ao acompanhamento.' },
    fitness: { color:'#ea580c', words:['gym','fitness_center','yoga_studio','sports_club','sports_complex','academia','crossfit','pilates','yoga','funcional','luta','jiu','muay','natação','natacao','dança','danca'],
      hero:'Para treinar em {city}', sub:'Treine em {city} com orientação e um ambiente que motiva.', cta:'Agendar aula experimental',
      services:[['Treino orientado','Profissionais acompanhando a sua evolução.'],['Aulas','Modalidades para todos os níveis e objetivos.'],['Horários amplos','Encaixe o treino na sua rotina.'],['Planos','Fale com a gente e encontre o plano ideal.']],
      about:'A {name} é para quem quer cuidar do corpo e da mente com constância, em um ambiente que acolhe iniciantes e veteranos.' },
    auto: { color:'#1d4ed8', words:['car_repair','car_wash','car_dealer','auto_parts_store','tire','oficina','mecânica','mecanica','auto','lava','pneu','funilaria','pintura automotiva','borracharia','autopeças','autopecas','motos','retífica','retifica'],
      hero:'Manutenção do seu carro em {city}', sub:'Serviço honesto e bem feito em {city}. Peça seu orçamento pelo WhatsApp.', cta:'Pedir orçamento',
      services:[['Manutenção','Revisões e reparos para o seu veículo rodar tranquilo.'],['Diagnóstico','Identificamos o problema antes de qualquer troca.'],['Peças de qualidade','Trabalho feito com material confiável.'],['Orçamento sem compromisso','Mande uma mensagem e receba uma avaliação.']],
      about:'Na {name}, transparência vem primeiro: explicamos o que o carro precisa e só fazemos o que for necessário.' },
    legal: { color:'#1e3a8a', words:['lawyer','accounting','insurance_agency','finance','consultant','advoga','advocacia','contab','contador','seguro','despachante','consultoria','jurídic','juridic'],
      hero:'Orientação para decisões importantes', sub:'Atendimento próximo e especializado em {city}.', cta:'Falar com um especialista',
      services:[['Consultoria','Análise clara do seu caso e dos caminhos possíveis.'],['Atendimento personalizado','Cada cliente com acompanhamento dedicado.'],['Acompanhamento completo','Você informado em todas as etapas.'],['Primeiro contato fácil','Comece pelo WhatsApp, sem burocracia.']],
      about:'A {name} une conhecimento técnico e atendimento humano para resolver com segurança o que é importante para você.' },
    pet: { color:'#0f766e', words:['pet_store','veterinary_care','pet_care','pet','veterin','banho e tosa','agropet'],
      hero:'Para o seu pet, em {city}', sub:'Tudo para o seu pet em {city}.', cta:'Falar pelo WhatsApp',
      services:[['Banho e tosa','Cuidado e higiene com carinho e paciência.'],['Produtos','Rações, petiscos e acessórios.'],['Bem-estar','Atenção à saúde e ao conforto do seu animal.'],['Atendimento rápido','Tire dúvidas e agende pelo WhatsApp.']],
      about:'Na {name}, o seu pet é tratado como da família, com cuidado em cada atendimento.' },
    realestate: { color:'#0f766e', words:['real_estate_agency','imobili','corretor','imóveis','imoveis'],
      hero:'Imóveis em {city}', sub:'Compra, venda e locação em {city}.', cta:'Falar com um corretor',
      services:[['Compra e venda','Apoio do início ao fim da negociação.'],['Locação','Imóveis para morar ou trabalhar.'],['Avaliação','Saiba quanto vale o seu imóvel.'],['Atendimento personalizado','Atendimento de acordo com o que você procura.']],
      about:'A {name} conhece {city} e ajuda você a fazer um bom negócio com segurança.' },
    lodging: { color:'#166534', words:['lodging','hotel','inn','campground','bed_and_breakfast','guest_house','pousada','hostel','chalé','chale','camping'],
      hero:'Hospedagem em {city}', sub:'Hospede-se com tranquilidade e reserve direto pelo WhatsApp.', cta:'Consultar disponibilidade',
      services:[['Acomodações','Quartos pensados para o seu descanso.'],['Localização','Perto do que você quer conhecer em {city}.'],['Atendimento acolhedor','Receber bem é o que fazemos de melhor.'],['Reserva direta','Fale com a gente e garanta sua data.']],
      about:'A {name} é o lugar para desacelerar e aproveitar {city} com conforto.' },
    edu: { color:'#2563eb', words:['school','primary_school','secondary_school','university','preschool','driving_school','escola','colégio','colegio','curso','idiomas','inglês','ingles','autoescola','creche','reforço','reforco'],
      hero:'Para aprender em {city}', sub:'Educação de qualidade em {city}.', cta:'Quero informações',
      services:[['Turmas e horários','Opções que cabem na sua rotina.'],['Professores dedicados','Acompanhamento próximo de cada aluno.'],['Ambiente seguro','Estrutura pensada para o aprendizado.'],['Matrículas','Fale com a gente e tire suas dúvidas.']],
      about:'Na {name}, cada aluno é acompanhado de perto para aprender com confiança.' },
    build: { color:'#b45309', words:['electrician','plumber','general_contractor','roofing_contractor','painter','locksmith','moving_company','hardware_store','home_improvement_store','eletric','encanad','constru','reforma','pintor','marcen','serralher','vidra','gesso','chaveiro','mudança','mudanca','material de construção'],
      hero:'Obras e serviços em {city}', sub:'Atendemos {city} e região com qualidade e pontualidade.', cta:'Pedir orçamento',
      services:[['Orçamento rápido','Envie fotos pelo WhatsApp e receba uma avaliação.'],['Mão de obra qualificada','Trabalho feito por quem entende.'],['Materiais de qualidade','Acabamento que dura.'],['Compromisso com prazo','Combinado é cumprido.']],
      about:'A {name} trabalha com seriedade para entregar o serviço certo, no prazo combinado.' },
    retail: { color:'#7c3aed', words:['store','clothing_store','shoe_store','furniture_store','electronics_store','home_goods_store','jewelry_store','florist','book_store','supermarket','grocery_store','convenience_store','pharmacy','drugstore','loja','mercado','farmácia','farmacia','moda','boutique','ótica','otica','papelaria','floricultura','presentes','móveis','moveis'],
      hero:'Compre perto de você, em {city}', sub:'Variedade e atendimento próximo em {city}.', cta:'Ver produtos no WhatsApp',
      services:[['Variedade','Produtos selecionados para você.'],['Atendimento próximo','Ajuda de verdade na hora de escolher.'],['Pedidos pelo WhatsApp','Consulte, reserve e combine a retirada.'],['Novidades e promoções','Fale com a gente e fique por dentro.']],
      about:'A {name} faz parte do dia a dia de {city}, com produtos de qualidade e um atendimento que faz diferença.' },
    default: { color:'#0f766e', words:[],
      hero:'{name} em {city}', sub:'Atendimento próximo e profissional. Fale com a gente pelo WhatsApp.', cta:'Falar pelo WhatsApp',
      services:[['Atendimento personalizado','Entendemos o que você precisa antes de tudo.'],['Experiência','Trabalho feito com cuidado e conhecimento.'],['Orçamento sem compromisso','Tire suas dúvidas e receba uma proposta.'],['Contato fácil','Responda pelo WhatsApp quando for melhor para você.']],
      about:'A {name} atende {city} com seriedade, atenção aos detalhes e compromisso com cada cliente.' }
  };

  // Grupo de textos: segmento do servidor (segments.js) > tipos do Google > palavras (curtas só como palavra inteira: "bar" ≠ "barbearia")
  const SEG2G = { advocacia:'legal', contabilidade:'legal', seguros:'legal', consultoria:'legal', imobiliaria:'realestate', salao_beleza:'beauty', estetica:'beauty', manicure:'beauty', barbearia:'barber', odontologia:'health', clinica_medica:'health', fisioterapia:'health', psicologia:'health', veterinaria:'pet', pet_shop:'pet', academia:'fitness', pilates_yoga:'fitness', restaurante:'food', pizzaria:'food', hamburgueria:'food', padaria:'food', cafeteria:'food', confeitaria:'food', sorveteria:'food', bar:'food', eventos:'food', oficina_mecanica:'auto', lava_jato:'auto', autopecas:'auto', loja_roupas:'retail', otica:'retail', floricultura:'retail', supermercado:'retail', farmacia:'retail', moveis_decoracao:'retail', informatica:'retail', construcao_civil:'build', material_construcao:'build', marcenaria:'build', servicos_residenciais:'build', logistica:'build', escola:'edu', idiomas:'edu', autoescola:'edu', hotel_pousada:'lodging' };
  function groupOf(lead){
    const seg = lead.segment || (lead.imgs && lead.imgs.seg); if (SEG2G[seg]) return SEG2G[seg];
    const types = (lead.types||[]).map(t => String(t).toLowerCase());
    for (const [k,g] of Object.entries(GROUPS)) if (k!=='default' && g.words.some(w => types.includes(w))) return k;
    const hay = ' ' + [lead.category||'', lead.name||''].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_ ]+/g,' ') + ' ';
    const hit = w => { const x = w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); return x.length <= 4 ? hay.includes(' ' + x + ' ') : hay.includes(' ' + x); };
    for (const [k,g] of Object.entries(GROUPS)) if (k!=='default' && g.words.some(hit)) return k;
    return 'default';
  }

  const fill = (s, d) => String(s).replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '');
  /* ---------- ContentValidator: frases proibidas (rules/copy.md) ---------- */
  const BANNED = ['transformando sonhos em realidade','sua melhor versão começa aqui','experiência única','soluções inovadoras','qualidade que transforma','elevando sua experiência','descubra um novo universo','apaixonados por inovação','excelência em tudo','o melhor da cidade','líder no mercado','número 1','inteligência artificial','feito com ia','gerado por ia'];
  const clean = t => { let x = String(t || '').replace(/\s+/g, ' ').trim(); for (const b of BANNED) x = x.replace(new RegExp(b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), '').replace(/\s+([.,!])/g, '$1').trim(); return x.length < 3 ? '' : x; };
  const factual = (lead, city) => `${lead.name}${lead.category ? ` · ${lead.category}` : ''}, em ${lead.address || city}.` + (lead.rating && lead.reviewsCount ? ` Nota ${String((+lead.rating).toFixed(1)).replace('.', ',')} no Google, em ${lead.reviewsCount} avaliações.` : '');
  function contentIssues(html){
    const low = html.toLowerCase(), out = [];
    BANNED.forEach(b => { if (low.includes(b)) out.push('frase proibida: ' + b); });
    if (/href="#"(?!\w)/.test(html)) out.push('link sem destino');
    if (/<section[^>]*>\s*<div class="w">\s*<\/div>\s*<\/section>/.test(html)) out.push('seção vazia');
    return out;
  }

  // Ícones vetoriais próprios, por função; quando não houver correspondência, não decorar.
  const IC = { pizza:'<path d="M3 3a23 23 0 0 1 18 0L12 22 3 3Z"/><circle cx="10" cy="8" r="1"/><circle cx="15" cy="10" r="1"/>', cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3"/>', tools:'<path d="m14 6 4-4 4 4-4 4h-4l-9 10-3-3 10-10V3"/>', calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>', home:'<path d="m3 11 9-8 9 8v10H3zM9 21v-7h6v7"/>', document:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>', bag:'<path d="M4 8h16l1 13H3zM9 9V6a3 3 0 0 1 6 0v3"/>', car:'<path d="m4 11 2-5h12l2 5v7H4zM4 18v2m16-2v2M8 14h1m6 0h1"/>', paw:'<circle cx="5" cy="8" r="2"/><circle cx="10" cy="5" r="2"/><circle cx="15" cy="5" r="2"/><circle cx="19" cy="9" r="2"/><path d="M5 18c0-3 4-6 7-6s7 3 7 6c0 4-5 3-7 2-2 1-7 2-7-2Z"/>' };
  const icon = text => { const t=String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); const k=/pizza|esfiha/.test(t)?'pizza':/corte|barba|cabelo|tosa|mecha|escova/.test(t)?'cut':/oficina|freio|suspensao|oleo|motor|reparo/.test(t)?'tools':/carro|veiculo/.test(t)?'car':/consulta|agenda|horario/.test(t)?'calendar':/imovel|locacao|casa/.test(t)?'home':/imposto|contab|folha|documento|direito/.test(t)?'document':/entrega|delivery|pedido|produto/.test(t)?'bag':/pet|racao|veterin/.test(t)?'paw':'';return k?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`:''; };
  const chatSvg = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/><path d="M9 10.5c.5 2 2 3.5 4 4l1.3-1.2 2 .8"/></svg>';
  const stars = r => { const n = Math.round(r||0); return '★★★★★'.slice(0,n) + '<span style="opacity:.25">' + '★★★★★'.slice(0,5-n) + '</span>'; };
  const fmtRating = r => (r||0).toFixed(1).replace('.', ',');

  const proxied = u => u ? (/^\//.test(u) ? u : /images\.pexels\.com/.test(u) ? u : '/api/img?u=' + encodeURIComponent(u)) : '';
  const okHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
  function instagramProfile(value){
  const raw=String(value||'').trim();
  const m=raw.match(/^@([a-z0-9._]{1,30})$/i)||raw.match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([a-z0-9._]{1,30})\/?(?:[?#][^\s]*)?$/i)||raw.match(/^(?:https?:\/\/)?instagr\.am\/([a-z0-9._]{1,30})\/?(?:[?#][^\s]*)?$/i);
  if(!m)return '';
  const h=m[1].toLowerCase();
  if(h.startsWith('.')||h.endsWith('.')||h.includes('..')||!/^[a-z0-9_]/.test(h)||['p','reel','reels','stories','explore','accounts','account','direct','about','privacy','legal','help','developer','developers','oauth','challenge','login','signup','share','tv','web','api','directory','download','instagram'].includes(h))return '';
  return 'https://www.instagram.com/'+h+'/';
}
  function socialsOf(lead){
    const b = lead.brand || {}, so = { ...(b.socials || {}) };
    const profile = lead.instagramManual === true ? instagramProfile(lead.instagram) :
      [lead.instagram, so.instagram, lead.website].map(instagramProfile).find(Boolean);
    delete so.instagram;
    if (profile) so.instagram = profile;
    if (lead.facebook) so.facebook = lead.facebook;
    if (/facebook\.com/i.test(lead.website||'') && !so.facebook) so.facebook = lead.website;
    return Object.entries(so).filter(([k,v]) => v && /^https?:\/\//i.test(v)).slice(0,4);
  }
  let META = {};
  function data(lead, model){
    const g0 = GROUPS[lead.group || groupOf(lead)] || GROUPS.default, b = lead.brand || {};
    const g = okHex(b.color) ? { ...g0, color: b.color } : g0;
    const city = lead.city || 'sua região';
    const d0 = { name: lead.name, city };
    const det = lead.details || {};
    const reviews = (det.reviews||[]).filter(r => (r.rating||0) >= 4 && (r.text||'').trim().length > 25).slice(0,3)
      .map(r => ({...r, text: r.text.length > 280 ? r.text.slice(0,277).trim()+'…' : r.text}));
    const photos = [...(lead.extraPhotos||[]).map(proxied), ...(det.photos||[])];
    if (photos.length < 2 && b.image) photos.push(proxied(b.image));
    if (photos.length < 4) photos.push(...(lead.stockPhotos||[]).slice(0, 6 - photos.length));
    photos.splice(9);
    // Smart Image Engine: quando a prévia tem manifesto, cada modelo usa o próprio conjunto de imagens
    const man = lead.imgs && lead.imgs.m && lead.imgs.m[model || 1];
    let meta = {}, credits = [];
    if (man && man.length) { photos.length = 0; man.forEach(e => { photos.push(e.src); meta[e.src] = e; }); credits = (lead.imgs.credits || []).filter((c, i) => man.some(e => e.c === i)); }
    const unique = [...new Set(photos.filter(Boolean))]; photos.length=0; photos.push(...unique);
    META = meta;
    const waText = encodeURIComponent(`Olá! Vim pelo site da ${lead.name} e gostaria de mais informações.`);
    const wa = lead.wa ? `https://wa.me/${lead.wa}?text=${waText}` : (lead.phone ? `tel:${(lead.phone||'').replace(/\D/g,'')}` : '#contato');
    return {
      g, city, name: lead.name, category: lead.category || '', phone: lead.phone || '', address: lead.address || '',
      hero: fill(g.hero, d0), sub: lead.wa ? `Fale com a ${lead.name} pelo WhatsApp.` : lead.phone ? `Ligue: ${lead.phone}.` : 'Veja abaixo como chegar e os horários.', cta: lead.wa ? g.cta : (lead.phone ? 'Ligar agora' : 'Como chegar'),
      // ContentValidator: só informação confirmada; nada de serviços ou textos inventados
      about: clean((b.about && b.about.length > 50 ? b.about : '') || det.summary || '') || factual(lead, city),
      services: (b.services && b.services.length >= 2 ? b.services.slice(0,8).map(t => [clean(t), '']) : []),
      logo: proxied(b.logo), highlights: (det.highlights || []).slice(0,6), order: orderUrl(lead), igReel: '', // reels do Instagram não são incorporados
      socials: socialsOf(lead),
      rating: lead.rating, count: lead.reviewsCount || 0, reviews, photos, meta, credits, seg: lead.imgs?.seg || '', hours: det.hours || [],
      wa, waLabel: lead.wa ? 'WhatsApp' : 'Ligar',
      map: `https://maps.google.com/maps?q=${encodeURIComponent(lead.name + ', ' + (lead.address||city))}&z=16&output=embed`,
      mapsUrl: lead.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.name+' '+(lead.address||''))}`,
      year: new Date().getFullYear(), nModels: modelsOf(lead).length
    };
  }

  function head(d, title, fonts, css){
    const desc = `${d.name} em ${d.city}. ${d.sub}`;
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(d.name)} · ${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(d.name)}"><meta property="og:description" content="${esc(desc)}">${d.photos[0]?`<meta property="og:image" content="${esc(d.photos[0])}">`:''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${fonts}&display=swap" rel="stylesheet">
<script>document.documentElement.classList.add('js')</script>
<script>/* SafeImage: troca por reserva e nunca mostra imagem quebrada */(function(){function fail(i){var l=(i.getAttribute('data-fb')||'').split('|').filter(Boolean),k=+(i.getAttribute('data-fi')||0);if(k<l.length){i.setAttribute('data-fi',k+1);i.removeAttribute('srcset');i.src=l[k];return}if(i.getAttribute('data-fi')==='x')return;i.setAttribute('data-fi','x');var p=i.parentElement,w=p&&p.children.length===1&&p.tagName==='DIV'?p:i;w.style.display='none'}document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG')fail(t)},true);addEventListener('load',function(){[].forEach.call(document.images,function(i){if(i.complete&&!i.naturalWidth&&i.getAttribute('src'))fail(i)})})})()</script>
<style>*{box-sizing:border-box;min-width:0}html{scroll-behavior:smooth}body{margin:0;overflow-x:clip}img{display:block;max-width:100%}a{color:inherit}h1,h2{overflow-wrap:break-word;hyphens:auto}
.rib{display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;background:#111;color:#fff;font:500 13px/1.3 system-ui,sans-serif;padding:9px 14px;text-align:center}.rib a{color:#d9f99d;font-weight:700;text-decoration:none}
.fab{position:fixed;right:18px;bottom:18px;z-index:50;display:flex;align-items:center;gap:8px;background:#16a34a;color:#fff;text-decoration:none;font:700 15px system-ui,sans-serif;padding:13px 18px 13px 14px;border-radius:999px;box-shadow:0 10px 30px -8px rgba(0,0,0,.45);transition:transform .2s cubic-bezier(.23,1,.32,1)}.fab:active{transform:scale(.96)}
.js [data-r]{opacity:0;transform:translateY(22px);transition:opacity .8s cubic-bezier(.23,1,.32,1),transform .8s cubic-bezier(.23,1,.32,1)}.js [data-r].in{opacity:1;transform:none}
@media(prefers-reduced-motion:reduce){.js [data-r]{opacity:1;transform:none;transition:none}html{scroll-behavior:auto}}
${css}
${EXTRA_CSS}

.pc-gallery{position:relative;margin:36px auto 0;max-width:100%;min-width:0;color:inherit}.pc-viewport{overflow:hidden;border-radius:12px;position:relative;background:color-mix(in srgb,currentColor 6%,transparent)}.pc-strip{display:flex;transition:transform .7s cubic-bezier(.22,.61,.36,1);will-change:transform}.pc-slide{flex:0 0 100%;min-width:0;aspect-ratio:16/10;display:grid;place-items:center;overflow:hidden}.pc-slide img{width:100%;height:100%;object-fit:contain;max-height:650px}.pc-controls{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:16px}.pc-controls button{background:transparent;color:inherit;border:1px solid currentColor;border-radius:50%;width:44px;height:44px;display:grid;place-items:center;cursor:pointer;opacity:.85}.pc-controls button:hover{opacity:1;background:color-mix(in srgb,currentColor 10%,transparent)}.pc-controls svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.pc-count{font:500 13px/1 system-ui;letter-spacing:.12em;font-variant-numeric:tabular-nums}.pc-controls button:focus-visible,.btn:focus-visible,a:focus-visible{outline:2px solid currentColor;outline-offset:4px}.pc-gallery[data-single] .pc-controls{display:none}.pc-gallery [data-pause]{border-color:transparent}.pc-gallery [data-paused] .pc-pause,.pc-gallery [data-pause]:not([data-paused]) .pc-play{display:none}.pc-viewport:focus-visible{outline:2px solid currentColor;outline-offset:4px}nav .nm span,nav .logo span,nav .brand span{overflow-wrap:anywhere;white-space:normal}.sv>div svg{width:24px;height:24px;padding:0;border-radius:0;background:none}.sv>div{box-shadow:none}.pc-hero-bg{position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none}.pc-hero-bg img{width:100%;height:100%;object-fit:cover;animation:pc-ken 16s ease-out both}.pc-hero-bg:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#0b0b0d 3%,#0b0b0d91 48%,#0b0b0d40)}.hero>.w{position:relative;z-index:1}@keyframes pc-ken{from{transform:scale(1.08)}to{transform:scale(1)}}.pc-order{margin:0 auto 36px;text-align:center}.pc-order a{text-decoration:none;display:inline-flex;align-items:center;gap:12px;border:1px solid currentColor;padding:12px 24px;border-radius:6px;font-weight:600}.pc-order svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.7}.pc-note{font:12px/1.5 system-ui;color:inherit;opacity:.75;text-align:center;padding:12px 24px 28px;margin:0}@media(max-width:600px){.pc-slide{aspect-ratio:4/3}.pc-gallery{margin-top:24px}.pc-controls{gap:10px}.fab{right:12px;bottom:12px}.fab span{display:none}.fab{padding:12px}}@media(prefers-reduced-motion:reduce){.pc-strip,.pc-hero-bg img{transition:none;animation:none}}
</style></head>`;
  }
  const ribbon = (d, n) => `<div class="rib" id="top"><span>Prévia exclusiva para <b>${esc(d.name)}</b> · ${esc((FAMILIES[n]||{}).name||'Modelo '+n)}</span><a href="../">Ver os ${d.nModels} modelos →</a></div>`;
  const tail = d => orderLink(d) + credits(d) + `<p class="pc-note">Prévia demonstrativa. Fotografias sujeitas à confirmação de autorização antes da publicação final.</p>` + `<a class="fab" href="${esc(d.wa)}" target="_blank" rel="noopener">${chatSvg}<span>${esc(d.waLabel)}</span></a>
<script>(function(){var els=document.querySelectorAll('[data-r]');if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});els.forEach(function(e){io.observe(e)})})()</script><script>(function(){var reduced=matchMedia('(prefers-reduced-motion: reduce)');document.querySelectorAll('.pc-gallery').forEach(function(g){var v=g.querySelector('.pc-viewport'),strip=g.querySelector('.pc-strip'),slides=Array.from(strip.children),count=g.querySelector('.pc-count'),pause=g.querySelector('[data-pause]'),n=slides.length,i=0,t=null,visible=false,hover=false,focused=false,stopped=reduced.matches,x=null;if(n<2)return;function stop(){clearInterval(t);t=null}function schedule(){stop();if(visible&&!stopped&&!hover&&!focused&&!document.hidden&&!reduced.matches)t=setInterval(function(){go(i+1)},5000)}function go(next){i=(next+n)%n;strip.style.transform='translate3d('+(-i*100)+'%,0,0)';slides.forEach(function(el,j){el.setAttribute('aria-hidden',j===i?'false':'true')});count.textContent=String(i+1).padStart(2,'0')+' / '+String(n).padStart(2,'0')}function manual(next){go(next);schedule()}function label(){pause.toggleAttribute('data-paused',stopped);pause.setAttribute('aria-label',stopped?'Reproduzir slides':'Pausar slides');pause.title=stopped?'Reproduzir':'Pausar'}g.querySelector('[data-prev]').addEventListener('click',function(){manual(i-1)});g.querySelector('[data-next]').addEventListener('click',function(){manual(i+1)});pause.addEventListener('click',function(){stopped=!stopped;label();schedule()});g.addEventListener('mouseenter',function(){hover=true;schedule()});g.addEventListener('mouseleave',function(){hover=false;schedule()});g.addEventListener('focusin',function(){focused=true;schedule()});g.addEventListener('focusout',function(e){if(!g.contains(e.relatedTarget)){focused=false;schedule()}});v.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();manual(i+(e.key==='ArrowRight'?1:-1))}});v.addEventListener('touchstart',function(e){x=e.touches[0].clientX},{passive:true});v.addEventListener('touchend',function(e){if(x!==null){var d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45)manual(i+(d<0?1:-1));x=null}},{passive:true});document.addEventListener('visibilitychange',schedule);if('IntersectionObserver' in window)new IntersectionObserver(function(es){visible=es[0].isIntersecting;schedule()},{threshold:.25}).observe(g);else{visible=true;schedule()}if(reduced.addEventListener)reduced.addEventListener('change',function(){if(reduced.matches)stopped=true;label();schedule()});go(0);label()})})()</script></body></html>`;
  const hoursList = d => d.hours.length ? `<ul class="hrs">${d.hours.map(h => { const i = h.indexOf(':'); return `<li><span>${esc(h.slice(0,i))}</span><b>${esc(h.slice(i+1).trim())}</b></li>`; }).join('')}</ul>` : `<p>Consulte nossos horários pelo WhatsApp.</p>`;
  const ratingBadge = (d, cls='rate') => d.rating && d.count ? `<a class="${cls}" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener"><span class="st">${stars(d.rating)}</span> <b>${fmtRating(d.rating)}</b> · ${d.count} avaliações no Google</a>` : '';
  const SOC = { instagram:'Instagram', facebook:'Facebook', tiktok:'TikTok', youtube:'YouTube' };
  const logoImg = (d, h=40) => d.logo ? `<img src="${esc(d.logo)}" alt="Logo ${esc(d.name)}" style="height:${h}px;width:auto;max-width:${h*3}px;object-fit:contain;border-radius:8px" onerror="this.remove()">` : '';
  const chips = d => d.highlights.length ? `<div class="hl">${d.highlights.map(h => `<span>${esc(h)}</span>`).join('')}</div>` : '';
  const socialRow = d => d.socials.length ? `<div class="soc">${d.socials.map(([k,v]) => `<a href="${esc(v)}" target="_blank" rel="noopener">${SOC[k]||k}</a>`).join('')}</div>` : '';
  const arrowSvg = dir => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir<0?'m14 5-7 7 7 7':'m10 5 7 7-7 7'}"/></svg>`;
  const gallery = (d, list) => { const photos=[...new Set(list.filter(Boolean))]; if(!photos.length)return ''; return `<div class="pc-gallery" role="region" aria-label="Galeria de fotografias"${photos.length===1?' data-single':''}><div class="pc-viewport" tabindex="0" aria-label="Use as setas do teclado para navegar"><div class="pc-strip">${photos.map((src,i)=>`<div class="pc-slide" aria-hidden="${i!==0}" role="group" aria-label="${i+1} de ${photos.length}">${img(src,d.name)}</div>`).join('')}</div></div><div class="pc-controls"><button type="button" data-prev aria-label="Imagem anterior">${arrowSvg(-1)}</button><span class="pc-count">01 / ${String(photos.length).padStart(2,'0')}</span><button type="button" data-next aria-label="Próxima imagem">${arrowSvg(1)}</button><button type="button" data-pause aria-label="Pausar slides"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pc-pause" d="M9 5v14m6-14v14"/><path class="pc-play" d="m8 5 11 7-11 7z"/></svg></button></div></div>`; };
  const orderUrl = lead => { try { const u=new URL(lead.website||''); const h=u.hostname.toLowerCase(); return u.protocol==='https:'&&['anota.ai','ifood.com.br','ifood.com','aiqfome.com','rappi.com.br','goomer.app','goomer.com.br'].some(x=>h===x||h.endsWith('.'+x))?u.href:''; }catch(e){return ''} };
  const orderLink = d => d.order ? `<div class="pc-order"><a href="${esc(d.order)}" target="_blank" rel="noopener noreferrer">Ver cardápio e fazer pedido <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a></div>` : '';
  const EXTRA_CSS = `.hl{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0}.hl span{font-size:14px;font-weight:600;padding:7px 12px;border-radius:999px;background:color-mix(in srgb,var(--a) 12%,transparent);color:inherit;border:1px solid color-mix(in srgb,var(--a) 30%,transparent)}
.soc{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.soc a{font-weight:700;font-size:14px;text-decoration:none;padding:9px 14px;border-radius:999px;border:1.5px solid color-mix(in srgb,var(--a) 45%,transparent)}
.cred{font:13px/1.5 system-ui,sans-serif;color:#6b7280;background:#f8fafc;padding:14px 20px 70px;border-top:1px solid #e5e7eb}.cred summary{cursor:pointer;max-width:1100px;margin:0 auto}.cred ul{max-width:1100px;margin:10px auto 0;padding-left:18px}.cred a{color:#475569}
img[data-slot]{background:color-mix(in srgb,var(--a,#888) 14%,#e5e7eb);object-fit:cover}
.vid{position:relative;aspect-ratio:16/9;border-radius:22px;overflow:hidden;margin-top:28px;box-shadow:0 30px 60px -30px rgba(0,0,0,.45)}.vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}`;
  const reviewCards = (d, cls='rv') => d.reviews.map(r => `<figure class="${cls}" data-r><div class="st">${stars(r.rating)}</div><blockquote>“${esc(r.text)}”</blockquote><figcaption><b>${esc(r.author||'Cliente')}</b>${r.time?` · ${esc(r.time)}`:''}</figcaption></figure>`).join('');
  const img = (src, alt, cls='', eager=false) => { if (!src) return ''; const m = META[src] || {}; const al = m.ill ? (m.cap ? `Imagem ilustrativa: ${m.cap}` : `Imagem ilustrativa · ${alt}`) : alt;
    return `<img class="${cls}" src="${esc(src)}"${m.srcset ? ` srcset="${esc(m.srcset)}" sizes="(max-width:700px) 100vw, 60vw"` : ''} alt="${esc(al)}"${m.fb && m.fb.length ? ` data-fb="${esc(m.fb.join('|'))}"` : ''} data-slot="${esc(m.slot||'')}" ${eager?'fetchpriority="high" decoding="async"':'loading="lazy" decoding="async"'} referrerpolicy="strict-origin-when-cross-origin">`; };
  const bgUrl = src => { const m = META[src] || {}, fin = (m.fb || []).slice(-1)[0]; return `url('${String(src).replace(/'/g,'%27')}') center/cover${fin ? `,url('${String(fin).replace(/'/g,'%27')}') center/cover` : ''}`; };
  const credits = d => d.credits && d.credits.length ? `<details class="cred"><summary>Algumas imagens desta prévia são ilustrativas, de bancos de imagens livres · créditos</summary><ul>${d.credits.map(c => `<li>${c.t ? esc(c.t) + ' · ' : ''}${c.au ? `<a href="${esc(c.au)}" target="_blank" rel="noopener nofollow">${esc(c.a || 'autor')}</a>` : esc(c.a || 'autor desconhecido')} · ${c.lu ? `<a href="${esc(c.lu)}" target="_blank" rel="noopener nofollow">${esc(c.l || 'licença')}</a>` : esc(c.l || '')} · ${c.su ? `<a href="${esc(c.su)}" target="_blank" rel="noopener nofollow">${esc(c.s)}</a>` : esc(c.s || '')}</li>`).join('')}</ul></details>` : '';

  /* ---------- Modelo 1 · Clássico ---------- */
  function t1(lead){
    const d = data(lead, 1), a = d.g.color, p = d.photos;
    const css = `:root{--a:${a};--ink:#17181c;--mut:#5d6069;--soft:color-mix(in srgb,var(--a) 9%,#fff);--line:#ececef}
body{font:17px/1.65 'DM Sans',system-ui,sans-serif;color:var(--ink);background:#fff}
h1,h2,h3{font-family:'DM Serif Display',Georgia,serif;font-weight:400;line-height:1.08;margin:0 0 .4em;text-wrap:balance}
h1{font-size:clamp(40px,6vw,68px)}h2{font-size:clamp(32px,4vw,46px)}
.w{max-width:1160px;margin:auto;padding:0 22px}
nav{position:relative;z-index:5;background:rgba(255,255,255,.88);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
nav .w{display:flex;align-items:center;justify-content:space-between;height:68px;gap:16px}
.logo{font:400 24px 'DM Serif Display',serif;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.links{display:flex;gap:26px;font-size:15px}.links a{text-decoration:none;color:var(--mut)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 24px;border-radius:999px;background:var(--a);color:#fff;font-weight:700;text-decoration:none;transition:transform .18s cubic-bezier(.23,1,.32,1),box-shadow .2s}.btn:hover{box-shadow:0 10px 24px -10px var(--a)}.btn:active{transform:scale(.97)}
.btn.g{background:transparent;color:var(--ink);border:1.5px solid var(--line)}.btn.sm{min-height:42px;padding:0 18px;font-size:14px}
.hero{padding:64px 0 88px;background:linear-gradient(180deg,var(--soft),#fff)}
.hero .w{display:grid;grid-template-columns:1.05fr .95fr;gap:56px;align-items:center}
.pill{display:inline-block;padding:6px 14px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:14px;color:var(--mut);margin-bottom:20px}
.lead{font-size:19px;color:var(--mut);max-width:34em;margin:0 0 28px}
.acts{display:flex;gap:12px;flex-wrap:wrap}
.rate{display:inline-flex;gap:6px;align-items:center;margin-top:26px;font-size:15px;color:var(--mut);text-decoration:none}.st{color:#f59e0b;letter-spacing:1px}
.ph{position:relative}.ph::before{content:"";position:absolute;inset:28px -18px -18px 28px;background:var(--a);border-radius:30px;opacity:.9}
.ph img,.ph .ph0{position:relative;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:30px;box-shadow:0 30px 60px -30px rgba(0,0,0,.4)}
.ph0{background:radial-gradient(circle at 30% 20%,#fff6,transparent 50%),linear-gradient(135deg,var(--a),#111)}
section{padding:92px 0}.kick{color:var(--a);font-weight:700;font-size:15px;margin-bottom:10px}
.sv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:18px;margin-top:36px}
.sv>div{padding:28px;border:1px solid var(--line);border-radius:22px;background:#fff;transition:transform .25s cubic-bezier(.23,1,.32,1),box-shadow .25s}.sv>div:hover{transform:translateY(-4px);box-shadow:0 20px 40px -24px rgba(0,0,0,.25)}
.sv svg{width:44px;height:44px;padding:10px;border-radius:14px;background:var(--soft);color:var(--a);margin-bottom:18px}
.sv h3{font:700 19px 'DM Sans',sans-serif;margin-bottom:6px}.sv p{margin:0;color:var(--mut);font-size:16px}
.ab{background:var(--soft)}.ab .w.g2{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
.ab img{width:100%;aspect-ratio:5/4;object-fit:cover;border-radius:24px}
.gal{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:32px}.gal img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px}
.rvs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:18px;margin-top:32px}
.rv{margin:0;padding:28px;border-radius:22px;border:1px solid var(--line)}.rv blockquote{margin:12px 0 18px;font-size:17px}.rv figcaption{font-size:14px;color:var(--mut)}
.inf .w{display:grid;grid-template-columns:.9fr 1.1fr;gap:40px;align-items:start}
.hrs{list-style:none;padding:0;margin:18px 0 0}.hrs li{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid var(--line);font-size:16px}.hrs span{text-transform:capitalize;color:var(--mut)}
.ct{margin-top:26px;display:grid;gap:8px;color:var(--mut)}
iframe{width:100%;height:420px;border:0;border-radius:24px;background:#eee}
.cta{background:var(--a);color:#fff;text-align:center;border-radius:32px;padding:64px 24px;margin:0 22px}.cta h2{color:#fff}.cta p{opacity:.85;margin:0 0 26px}.cta .btn{background:#fff;color:var(--a)}
footer{padding:48px 0 100px;color:var(--mut);font-size:14px}footer .w{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
@media(max-width:860px){.hero .w,.ab .w.g2,.inf .w{grid-template-columns:1fr;gap:36px}.links{display:none}.hero{padding-top:36px}section{padding:68px 0}.gal{grid-template-columns:repeat(2,1fr)}.ph::before{inset:18px -10px -10px 18px}}`;
    return head(d, 'Corporativo Sofisticado', 'family=DM+Serif+Display&family=DM+Sans:wght@400;500;700', css) + `<body>${ribbon(d,1)}
<nav><div class="w"><a class="logo" href="#top" style="display:flex;align-items:center;gap:10px">${logoImg(d,38)}<span>${esc(d.name)}</span></a><div class="links">${d.services.length?'<a href="#servicos">Serviços</a>':''}<a href="#sobre">Sobre</a>${d.reviews.length?'<a href="#avaliacoes">Avaliações</a>':''}<a href="#contato">Contato</a></div><a class="btn sm" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.waLabel)}</a></div></nav>
<header class="hero"><div class="w"><div data-r><span class="pill">${esc(d.category || 'Atendimento')} · ${esc(d.city)}</span><h1>${esc(d.hero)}</h1><p class="lead">${esc(d.sub)}</p><div class="acts"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a><a class="btn g" href="#contato">Como chegar</a></div>${ratingBadge(d)}</div>
<div class="ph" data-r>${p[0]?img(p[0], d.name, '', true):'<div class="ph0"></div>'}</div></div></header>
${d.services.length?`<section id="servicos"><div class="w"><div class="kick">O que oferecemos</div><h2>Serviços</h2><div class="sv">${d.services.map(([t,x],i)=>`<div data-r>${icon(t)}<h3>${esc(t)}</h3>${x?`<p>${esc(x)}</p>`:''}</div>`).join('')}</div></div></section>`:''}
<section class="ab" id="sobre"><div class="w g2"><div data-r><h2>Conheça a ${esc(d.name)}</h2><p class="lead">${esc(d.about)}</p>${chips(d)}<p style="margin-top:22px"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">Fale com a gente</a></p></div><div data-r>${p[1]?img(p[1], d.name):(p[0]?img(p[0], d.name):'')}</div></div>

${p.length>3?`<div class="w">${gallery(d,p.slice(2,8))}</div>`:''}</section>
${d.reviews.length?`<section id="avaliacoes"><div class="w"><div class="kick">Avaliações reais do Google</div><h2>Quem conhece, recomenda</h2>${ratingBadge(d)}<div class="rvs">${reviewCards(d)}</div></div></section>`:''}
<section class="inf" id="contato"><div class="w"><div data-r><div class="kick">Visite-nos</div><h2>Horários e localização</h2>${hoursList(d)}<div class="ct">${d.address?`<span>${esc(d.address)}</span>`:''}${d.phone?`<span>${esc(d.phone)}</span>`:''}</div>${socialRow(d)}</div><div data-r><iframe src="${esc(d.map)}" loading="lazy" title="Mapa" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div></section>
<div class="cta" data-r><h2>Vamos conversar?</h2><p>Atendimento rápido pelo WhatsApp.</p><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div>
<footer><div class="w"><span>© ${d.year} ${esc(d.name)}</span><span>${esc(d.city)}</span></div></footer>` + tail(d);
  }

  /* ---------- Modelo 2 · Impacto (escuro) ---------- */
  function t2(lead){
    const d = data(lead, 2), a = d.g.color, p = d.photos;
    const heroBg = p[0] ? `linear-gradient(0deg,#0b0b0d 4%,rgba(11,11,13,.55) 45%,rgba(11,11,13,.25)),${bgUrl(p[0])}` : `radial-gradient(circle at 75% 20%,color-mix(in srgb,var(--a) 70%,transparent),transparent 55%),#0b0b0d`;
    const css = `:root{--a:${a};--hi:color-mix(in srgb,var(--a) 55%,#fff);--bg:#0b0b0d;--c:#151518;--ink:#f3f3f1;--mut:#a3a3a8;--line:#26262b}
body{font:17px/1.6 'Inter',system-ui,sans-serif;color:var(--ink);background:var(--bg)}
h1,h2,h3{font-family:'Archivo',system-ui,sans-serif;font-weight:800;line-height:1;letter-spacing:-.02em;margin:0 0 .4em;text-wrap:balance}
h1{font-size:clamp(46px,8.5vw,104px);text-transform:uppercase}h2{font-size:clamp(34px,5vw,60px);text-transform:uppercase}
.w{max-width:1200px;margin:auto;padding:0 22px}
nav{position:absolute;top:0;left:0;right:0;z-index:40}nav .w{display:flex;justify-content:space-between;align-items:center;height:76px;gap:16px}
.logo{font:800 20px 'Archivo',sans-serif;text-transform:uppercase;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:0 28px;border-radius:12px;background:var(--a);color:#fff;font-weight:700;text-decoration:none;transition:transform .18s cubic-bezier(.23,1,.32,1),filter .2s}.btn:hover{filter:brightness(1.12)}.btn:active{transform:scale(.97)}
.btn.o{background:transparent;border:1.5px solid #ffffff55}.btn.sm{min-height:44px;padding:0 18px;font-size:14px}
.hero{position:relative;min-height:min(92vh,880px);display:flex;align-items:flex-end;background:${heroBg};padding:120px 0 72px}
.tag{display:inline-flex;gap:10px;align-items:center;font-size:14px;color:var(--hi);font-weight:600;margin-bottom:18px}.tag::before{content:"";width:28px;height:2px;background:var(--a)}
.lead{font-size:clamp(18px,2vw,21px);color:#d8d8dc;max-width:36em;margin:0 0 30px}
.acts{display:flex;gap:12px;flex-wrap:wrap}
.rate{display:inline-flex;gap:6px;align-items:center;margin-top:28px;font-size:15px;color:#d8d8dc;text-decoration:none}.st{color:#fbbf24;letter-spacing:1px}
.bar{border-block:1px solid var(--line);overflow:hidden;white-space:nowrap;padding:18px 0;font:800 22px 'Archivo',sans-serif;text-transform:uppercase;color:var(--mut)}
.bar div{display:inline-block;animation:mq 28s linear infinite}.bar b{color:var(--a);margin:0 22px}@keyframes mq{to{transform:translateX(-50%)}}
section{padding:100px 0}.kick{font-size:14px;color:var(--hi);font-weight:700;margin-bottom:12px}
.sv{margin-top:40px;border-top:1px solid var(--line)}.sv>div{display:grid;grid-template-columns:56px 1fr 1.2fr;gap:24px;align-items:center;padding:30px 0;border-bottom:1px solid var(--line);transition:padding .3s cubic-bezier(.23,1,.32,1)}.sv>div:hover{padding-left:10px}
.sv svg{width:30px;height:30px;color:var(--a)}.sv h3{font-size:clamp(22px,2.6vw,30px);margin:0;text-transform:uppercase}.sv p{margin:0;color:var(--mut)}
.ab{background:var(--c)}.ab .w{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}.ab p{color:#cfcfd4;font-size:19px}
.big{font:800 clamp(64px,10vw,120px)/1 'Archivo',sans-serif;color:var(--a)}
.rvs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:18px;margin-top:36px}
.rv{margin:0;padding:30px;background:var(--c);border:1px solid var(--line);border-radius:20px}.rv blockquote{margin:14px 0 20px;font-size:18px;color:#e7e7ea}.rv figcaption{color:var(--mut);font-size:14px}
.inf .w{display:grid;grid-template-columns:.9fr 1.1fr;gap:44px}
.hrs{list-style:none;padding:0;margin:20px 0 0}.hrs li{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)}.hrs span{color:var(--mut);text-transform:capitalize}
.ct{margin-top:24px;display:grid;gap:6px;color:var(--mut)}
iframe{width:100%;height:440px;border:0;border-radius:20px;filter:grayscale(1) invert(.92) contrast(.9)}
.cta{padding:110px 0;text-align:center;background:radial-gradient(circle at 50% 120%,color-mix(in srgb,var(--a) 55%,transparent),transparent 60%)}
footer{border-top:1px solid var(--line);padding:40px 0 100px;color:var(--mut);font-size:14px}footer .w{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px}
@media(max-width:860px){.ab .w,.inf .w{grid-template-columns:1fr}.sv>div{grid-template-columns:40px 1fr}.sv p{grid-column:2}section{padding:72px 0}.hero{padding-bottom:56px}}
@media(prefers-reduced-motion:reduce){.bar div{animation:none}}`;
    return head(d, 'Cinematográfico', 'family=Archivo:wght@800&family=Inter:wght@400;500;600;700', css) + `<body>${ribbon(d,2)}
<header class="hero">${p[0]?`<div class="pc-hero-bg">${img(p[0], d.name, '', true)}</div>`:''}<nav><div class="w"><a class="logo" href="#top" style="display:flex;align-items:center;gap:10px">${logoImg(d,36)}<span>${esc(d.name)}</span></a><a class="btn sm" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.waLabel)}</a></div></nav>
<div class="w" data-r><div class="tag">${esc(d.category || 'Bem-vindo')} em ${esc(d.city)}</div><h1>${esc(d.hero)}</h1><p class="lead">${esc(d.sub)}</p><div class="acts"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a><a class="btn o" href="#servicos">${d.services.length?'Serviços':'Ver fotos'}</a></div>${ratingBadge(d)}</div></header>
<section id="servicos"><div class="w">${d.services.length?`<div class="kick">O que fazemos</div><h2>Serviços</h2><div class="sv">${d.services.map(([t,x],i)=>`<div data-r>${icon(t)}<h3>${esc(t)}</h3>${x?`<p>${esc(x)}</p>`:''}</div>`).join('')}</div>`:``}</div>
${p.length>1?`<div class="w">${gallery(d,p.slice(1,9))}</div>`:''}</section>
<section class="ab"><div class="w"><div data-r>${d.rating&&d.count?`<div class="big">${fmtRating(d.rating)}<span style="font-size:.35em;color:var(--mut)"> /5</span></div><p>Nota média em ${d.count} avaliações no Google.</p>`:`<h2>${esc(d.name)}</h2>`}</div><div data-r><p>${esc(d.about)}</p>${chips(d)}<p style="margin-top:22px"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">Fale com a gente</a></p></div></div></section>
${d.reviews.length?`<section><div class="w"><div class="kick">Avaliações reais do Google</div><h2>Palavra de cliente</h2><div class="rvs">${reviewCards(d)}</div></div></section>`:''}
<section class="inf" id="contato"><div class="w"><div data-r><div class="kick">Onde estamos</div><h2>Venha nos ver</h2>${hoursList(d)}<div class="ct">${d.address?`<span>${esc(d.address)}</span>`:''}${d.phone?`<span>${esc(d.phone)}</span>`:''}</div>${socialRow(d)}</div><div data-r><iframe src="${esc(d.map)}" loading="lazy" title="Mapa" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div></section>
<div class="cta"><div class="w" data-r><h2>Bora começar?</h2><p class="lead" style="margin-inline:auto">Chame no WhatsApp e fale direto com a nossa equipe.</p><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></div>
<footer><div class="w"><span>© ${d.year} ${esc(d.name)}</span><span>${esc(d.address||d.city)}</span></div></footer>` + tail(d);
  }

  /* ---------- Modelo 3 · Acolhedor ---------- */
  function t3(lead){
    const d = data(lead, 3), a = d.g.color, p = d.photos;
    const faq = [
      ['Como faço para ' + (d.cta.toLowerCase().includes('agend') ? 'agendar' : 'falar com vocês') + '?', `É só chamar no WhatsApp${d.phone?` (${d.phone})`:''}. Respondemos o mais rápido possível.`],
      ['Onde vocês ficam?', d.address || `Atendemos em ${d.city}.`],
      ['Qual o horário de atendimento?', d.hours.length ? d.hours.join(' · ') : 'Consulte nossos horários pelo WhatsApp.']
    ];
    const css = `:root{--a:${a};--bg:color-mix(in srgb,var(--a) 6%,#fffdf9);--soft:color-mix(in srgb,var(--a) 14%,#fff);--ink:#1c1917;--mut:#57534e;--line:color-mix(in srgb,var(--a) 14%,#e7e5e4)}
body{font:17px/1.65 'Outfit',system-ui,sans-serif;color:var(--ink);background:var(--bg)}
h1,h2,h3{font-weight:700;line-height:1.08;letter-spacing:-.015em;margin:0 0 .4em;text-wrap:balance}
h1{font-size:clamp(40px,6.5vw,72px)}h2{font-size:clamp(30px,4vw,46px)}
.w{max-width:1140px;margin:auto;padding:0 22px}
nav .w{display:flex;justify-content:space-between;align-items:center;height:74px;gap:16px}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:20px;text-decoration:none;white-space:nowrap;overflow:hidden}.logo i{flex:none;width:34px;height:34px;border-radius:11px;background:var(--a);display:grid;place-items:center;color:#fff;font-style:normal}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 26px;border-radius:16px;background:var(--a);color:#fff;font-weight:600;text-decoration:none;box-shadow:0 8px 20px -10px var(--a);transition:transform .18s cubic-bezier(.23,1,.32,1)}.btn:active{transform:scale(.97)}.btn.l{background:#fff;color:var(--ink);box-shadow:none;border:1.5px solid var(--line)}.btn.sm{min-height:42px;padding:0 16px;font-size:14px}
.hero{text-align:center;padding:48px 0 30px}.chip{display:inline-flex;align-items:center;gap:8px;background:#fff;border:1px solid var(--line);padding:7px 15px;border-radius:999px;font-size:14px;color:var(--mut);margin-bottom:22px}
.lead{font-size:clamp(18px,2vw,20px);color:var(--mut);max-width:32em;margin:0 auto 28px}
.acts{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.rate{display:inline-flex;gap:6px;align-items:center;margin-top:20px;font-size:15px;color:var(--mut);text-decoration:none}.st{color:#f59e0b;letter-spacing:1px}
.mo{display:grid;grid-template-columns:1fr 1.3fr 1fr;gap:16px;align-items:end;margin-top:48px}
.mo img,.mo .f{width:100%;object-fit:cover;border-radius:26px;box-shadow:0 24px 50px -28px rgba(0,0,0,.45)}
.mo>:nth-child(1){aspect-ratio:3/4;transform:rotate(-3deg)}.mo>:nth-child(2){aspect-ratio:4/5}.mo>:nth-child(3){aspect-ratio:3/4;transform:rotate(3deg)}
.mo .f{background:linear-gradient(135deg,var(--soft),var(--a))}
section{padding:88px 0}.kick{display:inline-block;background:var(--soft);color:var(--a);font-weight:600;font-size:14px;padding:5px 12px;border-radius:999px;margin-bottom:14px}
.ctr{text-align:center}.ctr .lead{margin-bottom:0}
.sv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px;margin-top:40px}
.sv>div{background:#fff;border-radius:24px;padding:28px;border:1px solid var(--line)}
.sv svg{width:52px;height:52px;padding:13px;border-radius:18px;background:var(--a);color:#fff;margin-bottom:18px}.sv h3{font-size:20px;margin-bottom:6px}.sv p{margin:0;color:var(--mut)}
.ab{background:#fff;border-radius:40px;margin:0 12px}.ab .w{display:grid;grid-template-columns:1fr 1fr;gap:52px;align-items:center}.ab img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:30px}
.rvs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;margin-top:36px;text-align:left}
.rv{margin:0;background:#fff;border-radius:24px;padding:26px;border:1px solid var(--line)}.rv blockquote{margin:10px 0 16px}.rv figcaption{font-size:14px;color:var(--mut)}
.faq{max-width:760px;margin:36px auto 0;display:grid;gap:12px}
details{background:#fff;border:1px solid var(--line);border-radius:18px;padding:4px 22px}summary{cursor:pointer;font-weight:600;padding:16px 0;list-style:none;display:flex;justify-content:space-between;gap:12px}summary::after{content:"+";color:var(--a);font-size:22px;line-height:1}details[open] summary::after{content:"–"}details p{margin:0 0 18px;color:var(--mut)}
.inf .w{display:grid;grid-template-columns:.9fr 1.1fr;gap:36px;align-items:start}
.card{background:#fff;border-radius:28px;padding:30px;border:1px solid var(--line)}
.hrs{list-style:none;padding:0;margin:16px 0 0}.hrs li{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px dashed var(--line)}.hrs span{color:var(--mut);text-transform:capitalize}
.ct{margin-top:20px;display:grid;gap:6px;color:var(--mut)}
iframe{width:100%;height:100%;min-height:400px;border:0;border-radius:28px}
.cta{margin:0 12px;border-radius:40px;background:var(--a);color:#fff;text-align:center;padding:76px 22px}.cta p{opacity:.9;margin:0 0 26px}.cta .btn{background:#fff;color:var(--a)}
footer{padding:40px 0 100px;text-align:center;color:var(--mut);font-size:14px}
@media(max-width:860px){.ab .w,.inf .w{grid-template-columns:1fr}.mo{grid-template-columns:1fr 1fr}.mo>:nth-child(3){display:none}section{padding:64px 0}.ab,.cta{border-radius:28px}}`;
    const mo = [p[1], p[0], p[2]].map((s,i) => s ? img(s, d.name, '', i===1) : '<div class="f"></div>').join('');
    return head(d, 'Alta Conversão', 'family=Outfit:wght@400;500;600;700', css) + `<body>${ribbon(d,3)}
<nav><div class="w"><a class="logo" href="#top">${d.logo ? logoImg(d,38) : `<i>${esc((d.name||'?').trim()[0].toUpperCase())}</i>`}<span>${esc(d.name)}</span></a><a class="btn sm" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.waLabel)}</a></div></nav>
<header class="hero"><div class="w"><div data-r><span class="chip">${esc(d.category || 'Bem-vindo')} · ${esc(d.city)}</span><h1>${esc(d.hero)}</h1><p class="lead">${esc(d.sub)}</p><div class="acts"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a><a class="btn l" href="#contato">Ver endereço</a></div>${ratingBadge(d)}</div>
<div class="mo" data-r>${mo}</div></div></header>
${d.services.length?`<section id="servicos"><div class="w ctr"><span class="kick">Nossos serviços</span><h2>Como podemos ajudar</h2><div class="sv">${d.services.map(([t,x],i)=>`<div data-r style="text-align:left">${icon(t)}<h3>${esc(t)}</h3>${x?`<p>${esc(x)}</p>`:''}</div>`).join('')}</div></div></section>`:''}
<section class="ab"><div class="w"><div data-r>${p[3]?img(p[3], d.name):(p[0]?img(p[0], d.name):'<div class="f" style="aspect-ratio:1;border-radius:30px;background:var(--soft)"></div>')}</div><div data-r><h2>Prazer, ${esc(d.name)}</h2><p class="lead" style="margin-left:0">${esc(d.about)}</p>${chips(d)}<p style="margin-top:22px"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">Fale com a gente</a></p></div></div></section>
${d.reviews.length?`<section><div class="w ctr"><span class="kick">Avaliações do Google</span><h2>O carinho de quem já veio</h2>${ratingBadge(d)}<div class="rvs">${reviewCards(d)}</div></div></section>`:''}
<section style="padding-top:${d.reviews.length?0:88}px"><div class="w ctr"><span class="kick">Dúvidas</span><h2>Perguntas frequentes</h2><div class="faq">${faq.map(([q,r])=>`<details data-r><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join('')}</div></div></section>
<section class="inf" id="contato" style="padding-top:0"><div class="w"><div class="card" data-r><span class="kick">Visite-nos</span><h2>Estamos te esperando</h2>${hoursList(d)}<div class="ct">${d.address?`<span>${esc(d.address)}</span>`:''}${d.phone?`<span>${esc(d.phone)}</span>`:''}</div>${socialRow(d)}</div><div data-r style="height:100%"><iframe src="${esc(d.map)}" loading="lazy" title="Mapa" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div></section>
<div class="cta" data-r><h2>Vamos conversar?</h2><p>Mande uma mensagem e fale com a gente agora.</p><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div>
<footer>© ${d.year} ${esc(d.name)} · ${esc(d.city)}</footer>` + tail(d);
  }

  /* ===== TemplateRegistry: 6 famílias (design-systems/<família>/DESIGN.md) =====
     Os números 1–3 continuam sendo os modelos antigos, para as propostas já enviadas não mudarem. */
  const FAMILIES = {   // layouts gerais (1–6); layouts por segmento entram por register()
    1: { key:'corporativo', name:'Corporativo Sofisticado', blurb:'Claro e organizado, transmite credibilidade.' },
    2: { key:'cinematografico', name:'Cinematográfico', blurb:'Escuro, foto em tela cheia e presença marcante.' },
    3: { key:'conversao', name:'Alta Conversão', blurb:'Direto ao ponto, com respostas rápidas e contato fácil.' },
    4: { key:'luxury', name:'Luxury Editorial', blurb:'Elegante, com fotos grandes e tipografia de revista.' },
    5: { key:'minimalista', name:'Minimalista Premium', blurb:'Limpo, muito espaço e poucos elementos.' },
    6: { key:'imersivo', name:'Imersivo Interativo', blurb:'Profundidade, camadas e movimento ao rolar.' }
  };
  const CORE_META = {
    1: { arch:'institucional em duas colunas', sig:{ hero:'split-foto-moldura', nav:'barra-fixa-links', sections:['servicos','sobre','galeria','avaliacoes','contato'], photos:'grade-3', type:'serif-display+sans', motion:'fade-secao', art:'corporativo-claro', commerce:'botao-whatsapp' } },
    2: { arch:'escuro com foto de fundo', sig:{ hero:'foto-tela-cheia-escura', nav:'barra-transparente', sections:['faixa','servicos','galeria','avaliacoes','contato'], photos:'carrossel-horizontal', type:'grotesca-caixa-alta', motion:'faixa-marquee', art:'cinema-escuro', commerce:'botao-whatsapp' } },
    3: { arch:'centralizado com perguntas', sig:{ hero:'centro-mosaico-3', nav:'barra-centro', sections:['mosaico','servicos','sobre','faq','contato','cta'], photos:'mosaico', type:'sans-arredondada', motion:'fade-secao', art:'leve-acolhedor', commerce:'faq+cta' } },
    4: { arch:'editorial de luxo', sig:{ hero:'foto-inteira-titulo-italico', nav:'dividido-marca-centro', sections:['sobre','servicos-romanos','galeria-assimetrica','citacao','visita'], photos:'editorial-assimetrico', type:'serif-italica+sans', motion:'kenburns+clip', art:'luxo-marfim', commerce:'link-discreto' } },
    5: { arch:'grade suíça', sig:{ hero:'tipografia-gigante+meta', nav:'minima-texto', sections:['sobre','servicos-lista','galeria-2col','avaliacoes','contato'], photos:'duas-colunas', type:'grotesca-unica', motion:'fade', art:'minimalista-branco', commerce:'link-grande' } },
    6: { arch:'camadas com vidro', sig:{ hero:'camadas-parallax-vidro', nav:'pilula-flutuante', sections:['sobre','servicos-spot','galeria-snap','avaliacoes','contato'], photos:'flutuantes+snap', type:'syne+sans', motion:'parallax-mouse', art:'escuro-vidro', commerce:'botao-whatsapp' } }
  };
  // TemplateRanker: afinidade de cada família por segmento (ordem = melhor primeiro)
  const AFFINITY = { beauty:[4,6,5,2,3,1], barber:[2,6,4,5,3,1], food:[2,4,6,3,5,1], auto:[2,1,3,6,5,4], legal:[1,5,4,3,2,6], health:[5,1,3,4,6,2], fitness:[2,6,3,5,1,4], pet:[3,6,5,1,4,2], realestate:[4,1,6,5,2,3], lodging:[4,6,2,5,1,3], edu:[1,3,5,6,2,4], build:[1,3,2,5,6,4], retail:[4,6,5,3,2,1], default:[1,3,5,4,2,6] };
  function rank(lead){
    const g = lead.group || groupOf(lead), order = AFFINITY[g] || AFFINITY.default;
    const ph = (lead.imgs && lead.imgs.real) || ((lead.details||{}).photos||[]).length + ((lead.brand||{}).igPhotos||[]).length + (lead.extraPhotos||[]).length;
    const ids = applicable(lead);
    if (ids.some(n => n > 6)) return ids.map(n => ({ n, score: LAYOUTS[n].affinity || 8, ...FAMILIES[n] })).sort((a, b) => b.score - a.score);
    return [1,2,3,4,5,6].map(n => {
      let sc = 10 - order.indexOf(n) * 0.9;                         // afinidade com o segmento
      if ([2,4,6].includes(n) && ph < 3) sc -= 1.5;                   // modelos de imagem pedem fotos reais

      if (n === 5 && ph < 2) sc += 0.5;                               // minimalista sofre menos sem fotos
      return { n, score: Math.max(1, Math.min(10, +sc.toFixed(1))), ...FAMILIES[n] };
    }).sort((a, b) => b.score - a.score);
  }
  /* ---------- TemplateRegistry modular ----------
     Cada layout registrado traz: id, key, name, blurb, arch (arquitetura), segments, type, palette, motion,
     slots (fotos por seção, lidas pelo images.js), strategy, responsive, perf, license, sig (assinatura para o
     Template Diversity Engine) e render(lead). Layouts por segmento não substituem os gerais em outros segmentos. */
  const LAYOUTS = {};
  [1,2,3,4,5,6].forEach(n => { LAYOUTS[n] = Object.assign({ id:n, segments:['*'], render: lead => ({1:t1,2:t2,3:t3,4:t4,5:t5,6:t6})[n](lead) }, FAMILIES[n], CORE_META[n]); });
  function register(def){ if (!def || !def.id || LAYOUTS[def.id]) throw new Error('layout inválido ou repetido: ' + (def && def.id)); LAYOUTS[def.id] = def; FAMILIES[def.id] = { key:def.key, name:def.name, blurb:def.blurb }; }
  // Segmento antes da classificação do servidor (lead novo): palavras da categoria/tipos do Google. A ordem importa (pizzaria antes de restaurante, barbearia antes de salão).
  const SEG_HINT = [['pizzaria', /pizz/], ['barbearia', /barbe|barber/], ['manicure', /manicure|esmalter|nail_salon|unha/], ['estetica', /est[eé]tica|beauty_spa|spa\b/], ['salao_beleza', /sal[aã]o|cabeleire|hair|beauty_salon/], ['veterinaria', /veterin/], ['pet_shop', /pet ?shop|pet_store|banho e tosa|pet_care/], ['oficina_mecanica', /oficina|mec[aâ]nic|car_repair|auto ?center/], ['odontologia', /odonto|dentist|dental/], ['contabilidade', /cont[aá]b|accounting|contador/], ['advocacia', /advoca|advogad|lawyer|jur[ií]dic/], ['imobiliaria', /imobili|real_estate|corretor/], ['academia', /academia|\bgym\b|fitness/], ['restaurante', /restaurant/]];
  const segOf = lead => { if (lead.segment) return lead.segment; if (lead.imgs && lead.imgs.seg) return lead.imgs.seg; const t = [lead.category, ...(lead.types || [])].join(' ').toLowerCase(); const h = SEG_HINT.find(([, r]) => r.test(t)); return h ? h[0] : ''; };
  function applicable(lead){
    const seg = segOf(lead), own = Object.values(LAYOUTS).filter(L => (L.segments||[]).includes(seg)).map(L => L.id);
    return own.length >= 6 ? own : [1,2,3,4,5,6];
  }
  // Template Diversity Engine: compara as assinaturas (estrutura, 1ª dobra, navegação, seções, fotos, tipografia, movimento, comercial)
  function similarity(a, b){
    const A = LAYOUTS[a].sig || {}, B = LAYOUTS[b].sig || {}; let same = 0, tot = 0;
    for (const k of ['hero','nav','photos','type','motion','art','commerce']) { tot++; if (A[k] && A[k] === B[k]) same++; }
    const sa = new Set(A.sections || []), sb = new Set(B.sections || []), inter = [...sa].filter(x => sb.has(x)).length, uni = new Set([...sa, ...sb]).size || 1;
    const ord = (A.sections||[]).join('>') === (B.sections||[]).join('>') ? 1 : 0;
    return +(((same / tot) * 0.6) + (inter / uni) * 0.25 + ord * 0.15).toFixed(2);
  }
  const diversity = ids => { const out = []; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) out.push({ a: ids[i], b: ids[j], sim: similarity(ids[i], ids[j]) }); return out.sort((x, y) => y.sim - x.sim); };
  const stats = () => { const ids = Object.keys(LAYOUTS); const segs = new Set(Object.values(LAYOUTS).flatMap(L => L.segments)); return { layouts: ids.length, general: ids.filter(i => LAYOUTS[i].segments.includes('*')).length, bySegment: [...segs].filter(x => x !== '*').map(sg => ({ seg: sg, n: ids.filter(i => LAYOUTS[i].segments.includes(sg)).length })) }; };
  // Modelos escolhidos para o cliente; propostas antigas continuam com 1, 2 e 3
  const modelsOf = lead => { const m = (lead.models || []).map(Number).filter(n => FAMILIES[n]); return m.length ? [...new Set(m)] : [1,2,3]; };

  /* ---------- Modelo 4 · Luxury Editorial ---------- */
  function t4(lead){
    const d = data(lead, 4), a = d.g.color, p = d.photos, rv = d.reviews[0];
    const roman = ['I','II','III','IV','V','VI','VII','VIII'];
    const css = `:root{--a:${a};--bg:#f5f0e8;--ink:#1b1814;--mut:#6f675c;--line:#d9cfc0;--deep:#14110e}
body{font:17px/1.75 'Jost',system-ui,sans-serif;color:var(--ink);background:var(--bg);letter-spacing:.005em}
h1,h2,h3{font-family:'Cormorant Garamond',Georgia,serif;font-weight:500;line-height:1.02;margin:0 0 .35em;text-wrap:balance}
h1{font-size:clamp(52px,9vw,132px);font-style:italic;letter-spacing:-.02em}h2{font-size:clamp(40px,5.5vw,76px)}
.w{max-width:1240px;margin:auto;padding:0 28px}.lab{font:500 12px/1 'Jost',sans-serif;letter-spacing:.32em;text-transform:uppercase;color:var(--mut)}
nav{position:absolute;top:44px;left:0;right:0;z-index:30;color:#fff}nav .w{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:20px}
nav .l,nav .r{display:flex;gap:28px;font:500 12px 'Jost';letter-spacing:.24em;text-transform:uppercase}nav .r{justify-content:flex-end}nav a{text-decoration:none}
.brand{font:500 clamp(22px,2.4vw,30px) 'Cormorant Garamond',serif;text-decoration:none;text-align:center;display:flex;align-items:center;gap:12px;justify-content:center}
.hero{position:relative;height:min(100svh,980px);min-height:620px;overflow:hidden;background:var(--deep);color:#fff}
.hero .bg{position:absolute;inset:0}.hero .bg img{width:100%;height:100%;object-fit:cover;opacity:.82;transform:scale(1.08);animation:kb 14s cubic-bezier(.22,.61,.36,1) forwards}
@keyframes kb{to{transform:scale(1)}}.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45),transparent 30%,transparent 55%,rgba(0,0,0,.6))}
.hero .cap{position:absolute;left:0;right:0;bottom:56px;z-index:2}.hero .lab{color:#e9e1d4}.hero p{max-width:30em;color:#efe8dc;margin:18px 0 0;font-size:18px}
.line{display:inline-flex;align-items:center;gap:14px;margin-top:30px;color:#fff;text-decoration:none;font:500 13px 'Jost';letter-spacing:.24em;text-transform:uppercase}.line::after{content:"";width:56px;height:1px;background:currentColor;transition:width .5s cubic-bezier(.22,.61,.36,1)}.line:hover::after{width:96px}
section{padding:130px 0}.split{display:grid;grid-template-columns:1fr 1.05fr;gap:90px;align-items:center}
.drop::first-letter{float:left;font:500 96px/.8 'Cormorant Garamond',serif;margin:8px 14px 0 0;color:var(--a)}
.tall{position:relative}.tall img{width:100%;aspect-ratio:3/4;object-fit:cover}.tall .lab{position:absolute;left:-12px;bottom:24px;writing-mode:vertical-rl;transform:rotate(180deg)}
.reveal{clip-path:inset(12% 0 12% 0);transition:clip-path 1.4s cubic-bezier(.22,.61,.36,1)}.reveal.in{clip-path:inset(0)}
.svc{border-top:1px solid var(--line);margin-top:48px}.svc li{display:grid;grid-template-columns:90px 1fr;gap:24px;align-items:baseline;padding:28px 0;border-bottom:1px solid var(--line);list-style:none}
.svc{padding:0}.svc b{font:italic 500 28px 'Cormorant Garamond',serif;color:var(--a)}.svc h3{font-size:clamp(28px,3vw,40px);margin:0}
.ed{display:grid;grid-template-columns:1.3fr 1fr;grid-template-rows:auto auto;gap:22px;margin-top:56px}.ed img{width:100%;height:100%;object-fit:cover}
.ed>:first-child{grid-row:span 2;aspect-ratio:4/5}.ed>:nth-child(n+2){aspect-ratio:4/3}
.rate{display:inline-flex;gap:8px;align-items:center;margin-top:26px;color:var(--mut);text-decoration:none;font-size:15px}.quote{background:var(--deep);color:#f1ebe1;text-align:center}.quote blockquote{font:italic 400 clamp(28px,3.6vw,48px)/1.25 'Cormorant Garamond',serif;max-width:22em;margin:26px auto}
.quote .lab{color:#b9ad9b}.st{color:#d9b46a;letter-spacing:3px}
.visit{display:grid;grid-template-columns:.9fr 1.1fr;gap:70px}.hrs{list-style:none;padding:0;margin:26px 0 0}.hrs li{display:flex;justify-content:space-between;gap:16px;padding:14px 0;border-bottom:1px solid var(--line)}.hrs span{text-transform:capitalize;color:var(--mut)}
iframe{width:100%;height:100%;min-height:460px;border:0;filter:grayscale(1) sepia(.25) contrast(.95)}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:0 34px;background:var(--ink);color:#fff;text-decoration:none;font:500 13px 'Jost';letter-spacing:.22em;text-transform:uppercase;transition:background .3s}.btn:hover{background:var(--a)}
footer{background:var(--deep);color:#b9ad9b;padding:90px 0 110px}footer .big{font:italic 500 clamp(54px,11vw,170px)/.9 'Cormorant Garamond',serif;color:#f1ebe1;margin:0 0 36px;overflow-wrap:anywhere}
footer .w>div{display:flex;justify-content:space-between;flex-wrap:wrap;gap:16px;font-size:14px}
@media(max-width:900px){nav{top:22px}nav .l,nav .r{display:none}nav .w{grid-template-columns:1fr}.split,.visit{grid-template-columns:1fr;gap:48px}.ed{grid-template-columns:1fr 1fr}.ed>:first-child{grid-column:span 2;grid-row:auto}section{padding:86px 0}.svc li{grid-template-columns:54px 1fr}.tall .lab{display:none}}
@media(prefers-reduced-motion:reduce){.hero .bg img{animation:none;transform:none}.reveal{clip-path:none}}`;
    return head(d, 'Luxury Editorial', 'family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400;1,500&family=Jost:wght@400;500', css) + `<body>${ribbon(d,4)}
<header class="hero"><div class="bg">${p[0]?img(p[0], d.name, '', true):''}</div>
<nav><div class="w"><div class="l">${d.services.length?'<a href="#servicos">Serviços</a>':''}<a href="#sobre">Sobre</a></div><a class="brand" href="#top">${logoImg(d,34)}<span>${esc(d.name)}</span></a><div class="r"><a href="#visite">Visite</a><a href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.waLabel)}</a></div></div></nav>
<div class="cap"><div class="w" data-r><div class="lab">${esc(d.category||'')}${d.category?' · ':''}${esc(d.city)}</div><h1>${esc(d.name)}</h1><p>${esc(d.hero)}.</p><a class="line" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></div></header>
<section id="sobre"><div class="w split"><div data-r><h2>${esc(d.hero)}</h2><p class="drop">${esc(d.about)}</p>${chips(d)}${ratingBadge(d)}</div>${p[1]?`<div class="tall" data-r><div class="reveal" data-r>${img(p[1], d.name)}</div><span class="lab">${esc(d.city)}</span></div>`:''}</div></section>
${d.services.length?`<section id="servicos" style="padding-top:0"><div class="w"><div class="lab" data-r>Serviços</div><ul class="svc">${d.services.map(([t],i)=>`<li data-r><b>${roman[i]}</b><h3>${esc(t)}</h3></li>`).join('')}</ul></div></section>`:''}
${p.length>3?`<section style="padding-top:0"><div class="w">${gallery(d,p.slice(2,9))}</div></section>`:''}

${rv?`<section class="quote"><div class="w" data-r><div class="st">${stars(rv.rating)}</div><blockquote>“${esc(rv.text)}”</blockquote><div class="lab">${esc(rv.author||'Cliente')} · avaliação no Google</div></div></section>`:''}
<section id="visite"><div class="w visit"><div data-r><div class="lab">Visite</div><h2>${esc(d.address ? d.city : 'Contato')}</h2>${hoursList(d)}<p style="color:var(--mut)">${esc(d.address)}${d.phone?`<br>${esc(d.phone)}`:''}</p>${socialRow(d)}<p style="margin-top:30px"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></p></div><div data-r><iframe src="${esc(d.map)}" loading="lazy" title="Mapa" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div></section>
<footer><div class="w"><p class="big">${esc(d.name)}</p><div><span>© ${d.year}</span><span>${esc(d.address||d.city)}</span></div></div></footer>` + tail(d);
  }

  /* ---------- Modelo 5 · Minimalista Premium ---------- */
  function t5(lead){
    const d = data(lead, 5), a = d.g.color, p = d.photos;
    let k = 0; const num = () => String(++k).padStart(2, '0');
    const meta = [[ 'Categoria', d.category || '—' ], [ 'Cidade', d.city ], ...(d.rating && d.count ? [[ 'Google', `${fmtRating(d.rating)} · ${d.count} avaliações` ]] : [])];
    const css = `:root{--a:${a};--ink:#0d0d0d;--mut:#777;--line:#e8e8e8}
body{font:16px/1.7 'Inter Tight',system-ui,sans-serif;color:var(--ink);background:#fff;font-weight:400}
h1,h2,h3{font-weight:600;letter-spacing:-.035em;line-height:.98;margin:0 0 .3em;text-wrap:balance}h1{font-size:clamp(48px,9.5vw,150px)}h2{font-size:clamp(28px,3vw,40px);letter-spacing:-.02em}
.w{max-width:1320px;margin:auto;padding:0 32px}
nav .w{display:flex;justify-content:space-between;align-items:center;height:84px}nav a{text-decoration:none}.nm{font-weight:600;display:flex;align-items:center;gap:10px}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--a);margin-right:10px}
.arrow{font-weight:500;border-bottom:1px solid var(--ink);padding-bottom:2px}
.hero{padding:9vh 0 40px}.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;border-top:1px solid var(--ink);margin-top:56px;padding-top:18px}
.meta small{display:block;color:var(--mut);font-size:13px;margin-bottom:4px}.meta b{font-weight:500}
.wide{margin-top:20px}.wide img{width:100%;aspect-ratio:21/9;object-fit:cover}
.row{display:grid;grid-template-columns:220px 1fr;gap:40px;padding:96px 0;border-top:1px solid var(--line)}.row>small{color:var(--mut);font-size:14px}
.row p{font-size:clamp(20px,2vw,26px);line-height:1.45;max-width:30em;margin:0;letter-spacing:-.01em}
.list{list-style:none;padding:0;margin:0}.list li{display:flex;justify-content:space-between;gap:20px;padding:20px 0;border-bottom:1px solid var(--line);font-size:clamp(20px,2vw,26px);letter-spacing:-.015em}
.list li span{color:var(--mut);font-size:14px}.g2{display:grid;grid-template-columns:1fr 1fr;gap:20px}.g2 img{width:100%;aspect-ratio:4/5;object-fit:cover}
.hrs{list-style:none;padding:0;margin:0}.hrs li{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)}.hrs span{text-transform:capitalize;color:var(--mut)}
.big{display:inline-block;font-size:clamp(30px,5vw,64px);font-weight:600;letter-spacing:-.03em;text-decoration:none;border-bottom:2px solid var(--a);line-height:1.1;margin-top:10px}
.rv{margin:0 0 26px}.rv blockquote{margin:0 0 8px;font-size:clamp(20px,2vw,24px);letter-spacing:-.01em}.rv figcaption{color:var(--mut);font-size:14px}.st{color:var(--a);letter-spacing:2px;font-size:13px}
iframe{width:100%;height:380px;border:0;filter:grayscale(1);margin-top:28px}
footer{border-top:1px solid var(--ink);padding:26px 0 110px;font-size:14px}footer .w{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
@media(max-width:820px){.row{grid-template-columns:1fr;gap:18px;padding:64px 0}.meta{grid-template-columns:1fr 1fr}.wide img{aspect-ratio:4/3}.w{padding:0 22px}}`;
    return head(d, 'Minimalista Premium', 'family=Inter+Tight:wght@400;500;600', css) + `<body>${ribbon(d,5)}
<nav><div class="w"><a class="nm" href="#top">${logoImg(d,30)}<span><span class="dot"></span>${esc(d.name)}</span></a><a class="arrow" href="#contato">Contato →</a></div></nav>
<header class="hero"><div class="w" data-r><h1>${esc(d.name)}</h1><div class="meta">${meta.map(([l,v])=>`<div><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div></div>${p[0]?`<div class="w wide" data-r>${img(p[0], d.name, '', true)}</div>`:''}</header>
<div class="w">
<div class="row" data-r><small aria-hidden="true"></small><div><p>${esc(d.about)}</p>${chips(d)}</div></div>
${d.services.length?`<div class="row" data-r id="servicos"><small>${num()} — Serviços</small><ul class="list">${d.services.map(([t],i)=>`<li>${esc(t)}<span>${String(i+1).padStart(2,'0')}</span></li>`).join('')}</ul></div>`:''}
${p.length>2?`<div style="padding:32px 0">${gallery(d,p.slice(1,9))}</div>`:''}

${d.reviews.length?`<div class="row" data-r><small>${num()} — Avaliações do Google</small><div>${d.reviews.map(r=>`<figure class="rv"><div class="st">${stars(r.rating)}</div><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.author||'Cliente')}</figcaption></figure>`).join('')}</div></div>`:''}
<div class="row" data-r id="contato"><small>${num()} — Contato</small><div><a class="big" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)} →</a><div style="margin-top:40px">${hoursList(d)}</div><p style="font-size:16px;color:var(--mut);margin-top:20px">${esc(d.address)}${d.phone?` · ${esc(d.phone)}`:''}</p>${socialRow(d)}<iframe src="${esc(d.map)}" loading="lazy" title="Mapa" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div>
</div>
<footer><div class="w"><span>${esc(d.name)}</span><span>© ${d.year}</span></div></footer>` + tail(d);
  }

  /* ---------- Modelo 6 · Imersivo Interativo ---------- */
  function t6(lead){
    const d = data(lead, 6), a = d.g.color, p = d.photos;
    const css = `:root{--a:${a};--bg:#07080b;--ink:#f4f5f7;--mut:#9aa0aa;--glass:rgba(255,255,255,.07);--gl:rgba(255,255,255,.14)}
body{font:17px/1.65 'DM Sans',system-ui,sans-serif;color:var(--ink);background:var(--bg)}
h1,h2,h3{font-family:'Syne',system-ui,sans-serif;font-weight:700;line-height:.98;letter-spacing:-.025em;margin:0 0 .35em;text-wrap:balance}h1{font-size:clamp(46px,8vw,118px)}h2{font-size:clamp(34px,5vw,68px)}
.w{max-width:1240px;margin:auto;padding:0 24px}
nav{position:relative;margin:18px auto 0;z-index:5;width:min(1180px,calc(100% - 24px));display:flex;justify-content:space-between;align-items:center;gap:14px;padding:10px 12px 10px 20px;border-radius:999px;background:var(--glass);border:1px solid var(--gl);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4)}
nav a{text-decoration:none}.nm{font:700 16px 'Syne';display:flex;align-items:center;gap:10px;white-space:nowrap;overflow:hidden}.navl{display:flex;gap:22px;font-size:14px;color:var(--mut)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 24px;border-radius:999px;background:var(--a);color:#fff;font-weight:700;text-decoration:none;box-shadow:0 0 0 1px rgba(255,255,255,.12) inset,0 14px 40px -12px var(--a);transition:transform .25s cubic-bezier(.23,1,.32,1)}.btn:active{transform:scale(.97)}.btn.sm{min-height:40px;padding:0 16px;font-size:14px}
.hero{position:relative;height:100svh;min-height:680px;overflow:hidden;perspective:1200px}
.layer{position:absolute;inset:0;will-change:transform}.l0 img{width:100%;height:100%;object-fit:cover;opacity:.55;transform:scale(1.15)}
.l0::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 30% 40%,transparent,var(--bg) 78%),linear-gradient(0deg,var(--bg),transparent 40%)}
.glow{position:absolute;width:60vmax;height:60vmax;left:calc(50% - 30vmax);top:calc(40% - 30vmax);background:radial-gradient(circle,color-mix(in srgb,var(--a) 55%,transparent),transparent 60%);filter:blur(30px);opacity:.55}
.fl{position:absolute;border-radius:22px;overflow:hidden;box-shadow:0 40px 80px -30px #000;border:1px solid var(--gl)}.fl img{width:100%;height:100%;object-fit:cover}
.f1{width:min(26vw,320px);aspect-ratio:3/4;right:7%;top:20%}.f2{width:min(19vw,230px);aspect-ratio:1;right:27%;bottom:10%}
.hc{position:absolute;left:0;right:0;bottom:12vh;z-index:3}.card{display:inline-block;max-width:720px;padding:34px 36px;border-radius:30px;background:var(--glass);border:1px solid var(--gl);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)}
.tag{display:inline-flex;gap:8px;align-items:center;font-size:13px;color:var(--mut);margin-bottom:16px}.tag i{width:8px;height:8px;border-radius:50%;background:var(--a);box-shadow:0 0 14px var(--a)}
.card p{color:#d3d6dc;margin:0 0 24px;font-size:18px}
section{padding:120px 0;position:relative}.kick{color:var(--mut);font-size:14px;margin-bottom:12px}
.spot{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;margin-top:40px}
.spot>div{position:relative;padding:30px;border-radius:24px;background:var(--glass);border:1px solid var(--gl);overflow:hidden}
.spot>div::before{content:"";position:absolute;inset:0;background:radial-gradient(240px circle at var(--x,50%) var(--y,50%),color-mix(in srgb,var(--a) 35%,transparent),transparent 70%);opacity:0;transition:opacity .3s}.spot>div:hover::before{opacity:1}
.spot h3{font-size:24px;position:relative}.spot small{color:var(--mut);position:relative}
.about{display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center}.about p{color:#cfd2d8;font-size:19px}
.rate{display:inline-flex;gap:6px;align-items:center;margin-top:18px;font-size:15px;color:#d3d6dc;text-decoration:none}.st{color:#fcd34d;letter-spacing:1px}
.rvs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;margin-top:36px}.rv{margin:0;padding:28px;border-radius:24px;background:var(--glass);border:1px solid var(--gl)}.rv blockquote{margin:12px 0 16px;color:#e4e6ea}.rv figcaption{color:var(--mut);font-size:14px}
.inf{display:grid;grid-template-columns:.9fr 1.1fr;gap:20px}.panel{padding:32px;border-radius:28px;background:var(--glass);border:1px solid var(--gl)}
.hrs{list-style:none;padding:0;margin:18px 0 0}.hrs li{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid var(--gl)}.hrs span{color:var(--mut);text-transform:capitalize}
iframe{width:100%;height:100%;min-height:420px;border:0;border-radius:28px;filter:invert(.9) hue-rotate(180deg) saturate(.6)}
footer{padding:40px 0 110px;color:var(--mut);font-size:14px;text-align:center}
@media(max-width:860px){.navl{display:none}.f1{width:44vw;right:-6%;top:14%}.f2{display:none}.about,.inf{grid-template-columns:1fr}.card{padding:26px}section{padding:84px 0}}
@media(prefers-reduced-motion:reduce){.layer,.fl{transform:none!important}}`;
    const js = `<script>(function(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var L=[].slice.call(document.querySelectorAll('[data-depth]')),mx=0,my=0,sy=0,tick=false;function draw(){tick=false;L.forEach(function(e){var k=+e.dataset.depth;e.style.transform='translate3d('+(mx*k*18)+'px,'+(my*k*14+sy*k*0.35)+'px,0)'})}function req(){if(!tick){tick=true;requestAnimationFrame(draw)}}addEventListener('scroll',function(){sy=Math.min(scrollY,innerHeight);req()},{passive:true});if(matchMedia('(pointer:fine)').matches)addEventListener('pointermove',function(e){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;req()});document.querySelectorAll('.spot>div').forEach(function(c){c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--x',(e.clientX-r.left)+'px');c.style.setProperty('--y',(e.clientY-r.top)+'px')})})})()</script>`;
    return head(d, 'Imersivo Interativo', 'family=Syne:wght@600;700&family=DM+Sans:wght@400;500;700', css) + `<body>${ribbon(d,6)}
<nav><a class="nm" href="#top">${logoImg(d,28)}<span>${esc(d.name)}</span></a><div class="navl"><a href="#sobre">Sobre</a><a href="#contato">Contato</a></div><a class="btn sm" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.waLabel)}</a></nav>
<header class="hero"><div class="layer l0" data-depth="-0.6">${p[0]?img(p[0], d.name, '', true):''}</div><div class="glow" data-depth="0.3"></div>
${p[1]?`<div class="fl f1" data-depth="1.2">${img(p[1], d.name)}</div>`:''}${p[2]?`<div class="fl f2" data-depth="2">${img(p[2], d.name)}</div>`:''}
<div class="hc"><div class="w"><div class="card" data-r><div class="tag"><i></i>${esc(d.category||'Atendimento')} · ${esc(d.city)}</div><h1>${esc(d.name)}</h1><p>${esc(d.hero)}.</p><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></div></div></div></header>
<section id="sobre"><div class="w about"><div data-r><h2>${esc(d.hero)}</h2></div><div data-r><p>${esc(d.about)}</p>${chips(d)}${ratingBadge(d)}</div></div></section>
${d.services.length?`<section style="padding-top:0"><div class="w"><div class="kick" data-r>Serviços</div><div class="spot">${d.services.map(([t],i)=>`<div data-r><small>${String(i+1).padStart(2,'0')}</small><h3>${esc(t)}</h3></div>`).join('')}</div></div></section>`:''}
${p.length>3?`<section class="hs" id="fotos" style="padding-top:0"><div class="w">${gallery(d,p.slice(3,9))}</div></section>`:''}

${d.reviews.length?`<section style="padding-top:0"><div class="w"><div class="kick" data-r>Avaliações do Google</div><div class="rvs">${reviewCards(d)}</div></div></section>`:''}
<section id="contato" style="padding-top:0"><div class="w inf"><div class="panel" data-r><div class="kick">Contato</div><h2>${esc(d.city)}</h2>${hoursList(d)}<p style="color:var(--mut)">${esc(d.address)}${d.phone?`<br>${esc(d.phone)}`:''}</p>${socialRow(d)}<p style="margin-top:22px"><a class="btn" href="${esc(d.wa)}" target="_blank" rel="noopener">${esc(d.cta)}</a></p></div><div data-r><iframe src="${esc(d.map)}" loading="lazy" title="Mapa" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div></section>
<footer>© ${d.year} ${esc(d.name)} · ${esc(d.city)}</footer>${js}` + tail(d);
  }

  /* ---------- Página de escolha (link enviado ao cliente) ---------- */
  function chooser(lead, s){
    const d = data(lead);
    let sellerWa = (s.myWa||'').replace(/\D/g,'').replace(/^0+/,''); if (sellerWa.length === 10 || sellerWa.length === 11) sellerWa = '55' + sellerWa;
    const ms = modelsOf(lead), N = ms.length, names = []; ms.forEach(n => { names[n-1] = [FAMILIES[n].name, FAMILIES[n].blurb]; });
    const propostaN = N === 1 ? '1 proposta' : `${N} propostas`;
    const pick = n => sellerWa ? `https://wa.me/${sellerWa}?text=${encodeURIComponent(`Olá${s.myName?' '+s.myName:''}! Vi os modelos de site da ${lead.name} e escolhi o modelo *${names[n-1][0]}*. Como seguimos?`)}` : '#';
    const declineWa = sellerWa ? `https://wa.me/${sellerWa}?text=${encodeURIComponent(`Olá${s.myName?' '+s.myName:''}, vi os modelos para a ${lead.name}, mas no momento não tenho interesse. Obrigado!`)}` : '';
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(lead.name)} · ${propostaN} de site</title><meta property="og:title" content="${propostaN} de site para ${esc(lead.name)}"><meta property="og:description" content="Modelos criados com as informações do seu negócio no Google.">${d.photos[0]?`<meta property="og:image" content="${esc(d.photos[0])}">`:''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;800&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;min-width:0}body{margin:0;font:16px/1.6 Manrope,system-ui,sans-serif;background:#0e1013;color:#eef0f2}
.w{max-width:1180px;margin:auto;padding:0 20px}header{padding:48px 0 22px}.by{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:#a4a9b1;margin-bottom:20px}.by i{width:10px;height:10px;border-radius:50%;background:#c8f560}
h1{font-size:clamp(34px,6vw,58px);line-height:1.05;margin:0 0 12px;letter-spacing:-.02em;text-wrap:balance}h1 span{color:#c8f560}p{color:#b8bdc5;max-width:40em;margin:0}
.g{display:grid;grid-template-columns:repeat(${N===2||N===4?2:3},minmax(0,1fr));gap:20px;padding:30px 0 40px}
.c{background:#171a1f;border:1px solid #262a31;border-radius:22px;overflow:hidden;display:flex;flex-direction:column}
.th{position:relative;aspect-ratio:9/13;overflow:hidden;background:#fff}.th iframe{position:absolute;top:0;left:0;width:1280px;height:1849px;border:0;transform-origin:0 0;pointer-events:none}
.b{padding:20px;display:grid;gap:12px}.b h2{margin:0;font-size:20px}.b p{font-size:15px}
.a{display:flex;gap:10px;flex-wrap:wrap}.btn{flex:1;display:inline-flex;justify-content:center;align-items:center;min-height:48px;padding:0 16px;border-radius:12px;font-weight:700;text-decoration:none;color:#0e1013;background:#c8f560;white-space:nowrap;transition:transform .18s cubic-bezier(.23,1,.32,1)}.btn:active{transform:scale(.97)}.btn.o{background:transparent;color:#eef0f2;border:1.5px solid #333842}
.note{font-size:14px;color:#8a909a;padding-bottom:60px}.dec{border-top:1px solid #262a31;padding:22px 0 8px;text-align:center}.dec button{background:none;border:1px solid #333842;color:#b8bdc5;border-radius:12px;min-height:46px;padding:0 20px;font:600 15px Manrope,sans-serif;cursor:pointer}.dec p{color:#c8f560;margin:12px auto 0}
@media(max-width:900px){.g{grid-template-columns:1fr;max-width:520px}}@media(min-width:901px) and (max-width:1180px){.g{grid-template-columns:repeat(2,minmax(0,1fr))}}</style></head><body>
<header class="w"><div class="by"><i></i>${esc(s.myCompany||'Proposta de site')}${s.myName?` · ${esc(s.myName)}`:''}</div><h1>Olá, <span>${esc(lead.name)}</span>! Preparamos ${propostaN} de site para vocês.</h1><p>Usamos as informações públicas do seu negócio no Google. ${N === 1 ? 'Abra o modelo em tela cheia e, se gostar, toque em “Quero este”.' : 'Abra cada modelo em tela cheia e, se gostar de algum, toque em “Quero este”.'}</p></header>
<main class="w"><div class="g">${ms.map((m,j)=>{const [n,x]=names[m-1];return `<article class="c"><div class="th"><iframe src="${m}/" loading="lazy" tabindex="-1" title="${esc(n)}"></iframe></div><div class="b"><h2>${j+1}. ${esc(n)}</h2><p>${esc(x)}</p><div class="a"><a class="btn o" href="${m}/">Ver em tela cheia</a><a class="btn" data-n="${m}" href="${esc(pick(m))}" target="_blank" rel="noopener">Quero este</a></div></div></article>`}).join('')}</div>
<div class="dec" id="dec"><button type="button" id="decBtn">Não tenho interesse</button><p id="decMsg" hidden>Tudo bem, obrigado pelo seu tempo! Registramos sua resposta e não enviaremos novas mensagens sobre esta proposta.</p></div>
<p class="note">Fotos, textos e cores são uma prévia e podem ser ajustados com você antes de o site ir ao ar.${s.myWa?` Contato: ${esc(s.myWa)}.`:''}</p></main>
<script>(function(){var slug=${JSON.stringify(lead.slug||'')},nm=${JSON.stringify(names.map(n=>n?n[0]:''))},seller=${JSON.stringify(sellerWa)},co=${JSON.stringify(lead.name)},me=${JSON.stringify(s.myName||'')};document.querySelectorAll('a[data-n]').forEach(function(a){a.addEventListener('click',function(ev){var n=+a.dataset.n,base=location.href.split('?')[0].split('#')[0];if(base.slice(-1)!=='/')base+='/';var link=base+n+'/';if(seller){a.href='https://wa.me/'+seller+'?text='+encodeURIComponent('Olá'+(me?' '+me:'')+'! Vi os modelos de site da '+co+' e escolhi o modelo *'+nm[n-1]+'*: '+link+' Como seguimos?')}else{ev.preventDefault();a.textContent='Escolha registrada ✓'}try{if(slug&&navigator.sendBeacon)navigator.sendBeacon('/api/pick',new Blob([JSON.stringify({slug:slug,n:+a.dataset.n})],{type:'application/json'}))}catch(e){}})});var db=document.getElementById('decBtn');if(db)db.addEventListener('click',function(){try{if(slug&&navigator.sendBeacon)navigator.sendBeacon('/api/decline',new Blob([JSON.stringify({slug:slug})],{type:'application/json'}))}catch(e){}db.hidden=true;document.getElementById('decMsg').hidden=false;var w=${JSON.stringify(declineWa)};if(w)setTimeout(function(){location.href=w},1400)})})();(function(){function f(){document.querySelectorAll('.th').forEach(function(t){var i=t.querySelector('iframe');i.style.transform='scale('+(t.clientWidth/1280)+')'})}f();addEventListener('resize',f)})()</script></body></html>`;
  }
  // Mesma experiência de escolha do chooser(), só que para N arquivos de site prontos (feitos fora do motor de
  // templates), em vez dos modelos gerados por FAMILIES. files = [{name, label, html}], na ordem das opções.
  function customChooser(lead, files, s){
    let sellerWa = (s.myWa||'').replace(/\D/g,'').replace(/^0+/,''); if (sellerWa.length === 10 || sellerWa.length === 11) sellerWa = '55' + sellerWa;
    const N = files.length;
    const DEFAULT_LABELS = ['Site 1 Clássico', 'Site 2 Moderno'];
    const labels = files.map((f,i) => (f.label||'').trim() || DEFAULT_LABELS[i] || `Opção ${i+1}`);
    const propostaN = N === 1 ? '1 proposta' : `${N} propostas`;
    const pick = n => sellerWa ? `https://wa.me/${sellerWa}?text=${encodeURIComponent(`Olá${s.myName?' '+s.myName:''}! Vi os modelos de site da ${lead.name} e escolhi o modelo *${labels[n-1]}*. Como seguimos?`)}` : '#';
    const declineWa = sellerWa ? `https://wa.me/${sellerWa}?text=${encodeURIComponent(`Olá${s.myName?' '+s.myName:''}, vi os modelos para a ${lead.name}, mas no momento não tenho interesse. Obrigado!`)}` : '';
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(lead.name)} · ${propostaN} de site</title><meta property="og:title" content="${propostaN} de site para ${esc(lead.name)}"><meta property="og:description" content="Modelos criados especialmente para o seu negócio.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;800&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;min-width:0}body{margin:0;font:16px/1.6 Manrope,system-ui,sans-serif;background:#0e1013;color:#eef0f2}
.w{max-width:1180px;margin:auto;padding:0 20px}header{padding:48px 0 22px}.by{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:#a4a9b1;margin-bottom:20px}.by i{width:10px;height:10px;border-radius:50%;background:#c8f560}
h1{font-size:clamp(34px,6vw,58px);line-height:1.05;margin:0 0 12px;letter-spacing:-.02em;text-wrap:balance}h1 span{color:#c8f560}p{color:#b8bdc5;max-width:40em;margin:0}
.g{display:grid;grid-template-columns:repeat(${N===2||N===4?2:3},minmax(0,1fr));gap:20px;padding:30px 0 40px}
.c{background:#171a1f;border:1px solid #262a31;border-radius:22px;overflow:hidden;display:flex;flex-direction:column}
.th{position:relative;aspect-ratio:9/13;overflow:hidden;background:#fff}.th iframe{position:absolute;top:0;left:0;width:1280px;height:1849px;border:0;transform-origin:0 0;pointer-events:none}
.b{padding:20px;display:grid;gap:12px}.b h2{margin:0;font-size:20px}
.a{display:flex;gap:10px;flex-wrap:wrap}.btn{flex:1;display:inline-flex;justify-content:center;align-items:center;min-height:48px;padding:0 16px;border-radius:12px;font-weight:700;text-decoration:none;color:#0e1013;background:#c8f560;white-space:nowrap;transition:transform .18s cubic-bezier(.23,1,.32,1)}.btn:active{transform:scale(.97)}.btn.o{background:transparent;color:#eef0f2;border:1.5px solid #333842}
.note{font-size:14px;color:#8a909a;padding-bottom:60px}.dec{border-top:1px solid #262a31;padding:22px 0 8px;text-align:center}.dec button{background:none;border:1px solid #333842;color:#b8bdc5;border-radius:12px;min-height:46px;padding:0 20px;font:600 15px Manrope,sans-serif;cursor:pointer}.dec p{color:#c8f560;margin:12px auto 0}
@media(max-width:900px){.g{grid-template-columns:1fr;max-width:520px}}@media(min-width:901px) and (max-width:1180px){.g{grid-template-columns:repeat(2,minmax(0,1fr))}}</style></head><body>
<header class="w"><div class="by"><i></i>${esc(s.myCompany||'Proposta de site')}${s.myName?` · ${esc(s.myName)}`:''}</div><h1>Olá, <span>${esc(lead.name)}</span>! Preparamos ${propostaN} de site para vocês.</h1><p>${N === 1 ? 'Abra o modelo em tela cheia e, se gostar, toque em “Quero este”.' : 'Abra cada modelo em tela cheia e, se gostar de algum, toque em “Quero este”.'}</p></header>
<main class="w"><div class="g">${files.map((f,j)=>{const n=j+1;return `<article class="c"><div class="th"><iframe src="${n}/" loading="lazy" tabindex="-1" title="${esc(labels[j])}"></iframe></div><div class="b"><h2>${j+1}. ${esc(labels[j])}</h2><div class="a"><a class="btn o" href="${n}/">Ver em tela cheia</a><a class="btn" data-n="${n}" href="${esc(pick(n))}" target="_blank" rel="noopener">Quero este</a></div></div></article>`}).join('')}</div>
<div class="dec" id="dec"><button type="button" id="decBtn">Não tenho interesse</button><p id="decMsg" hidden>Tudo bem, obrigado pelo seu tempo! Registramos sua resposta e não enviaremos novas mensagens sobre esta proposta.</p></div>
<p class="note">Fotos, textos e cores são uma prévia e podem ser ajustados com você antes de o site ir ao ar.${s.myWa?` Contato: ${esc(s.myWa)}.`:''}</p></main>
<script>(function(){var slug=${JSON.stringify(lead.slug||'')},nm=${JSON.stringify(labels)},seller=${JSON.stringify(sellerWa)},co=${JSON.stringify(lead.name)},me=${JSON.stringify(s.myName||'')};document.querySelectorAll('a[data-n]').forEach(function(a){a.addEventListener('click',function(ev){var n=+a.dataset.n,base=location.href.split('?')[0].split('#')[0];if(base.slice(-1)!=='/')base+='/';var link=base+n+'/';if(seller){a.href='https://wa.me/'+seller+'?text='+encodeURIComponent('Olá'+(me?' '+me:'')+'! Vi os modelos de site da '+co+' e escolhi o modelo *'+nm[n-1]+'*: '+link+' Como seguimos?')}else{ev.preventDefault();a.textContent='Escolha registrada ✓'}try{if(slug&&navigator.sendBeacon)navigator.sendBeacon('/api/pick',new Blob([JSON.stringify({slug:slug,n:+a.dataset.n})],{type:'application/json'}))}catch(e){}})});var db=document.getElementById('decBtn');if(db)db.addEventListener('click',function(){try{if(slug&&navigator.sendBeacon)navigator.sendBeacon('/api/decline',new Blob([JSON.stringify({slug:slug})],{type:'application/json'}))}catch(e){}db.hidden=true;document.getElementById('decMsg').hidden=false;var w=${JSON.stringify(declineWa)};if(w)setTimeout(function(){location.href=w},1400)})})();(function(){function f(){document.querySelectorAll('.th').forEach(function(t){var i=t.querySelector('iframe');i.style.transform='scale('+(t.clientWidth/1280)+')'})}f();addEventListener('resize',f)})()</script></body></html>`;
  }

  const render = (lead, n) => { const L = LAYOUTS[n]; if (!L) throw new Error('modelo inexistente: ' + n); return L.render(lead); };
  const has = n => !!LAYOUTS[n];
  // auxiliares compartilhados com os arquivos de layout (layouts/*.js)
  const h = { data, head, tail, img, bgUrl, esc, logoImg, chips, socialRow, hoursList, stars, fmtRating, ratingBadge, reviewCards, ribbon, credits, clean };
  return { t1, t2, t3, t4, t5, t6, render, has, register, applicable, similarity, diversity, stats, LAYOUTS, h, chooser, customChooser, groupOf, GROUPS, esc, FAMILIES, rank, modelsOf, contentIssues, instagramProfile };
})();
if (typeof module !== 'undefined') { module.exports = TPL; require('./layouts/segmentos.js')(TPL); }
