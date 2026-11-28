'use strict';
/* ===== SegmentCatalog + SegmentClassifier =====
   Catálogo central de segmentos usado pelo Smart Image Engine.
   Cada segmento: id, nome, grupo de textos do template, categorias do Google Maps,
   sinônimos em português, palavras de busca por seção (inglês), palavras em português,
   imagens por serviço (só entram se o serviço estiver confirmado nos dados) e exclusões.
   Para adicionar um segmento basta incluir uma linha em CATALOG. */

const COMMON_EX = ['logo', 'icon', 'cartoon', 'illustration', 'drawing', 'clipart', 'vector', 'diagram', 'map', 'chart', 'screenshot', 'meme', 'poster', 'sign', 'text', 'protest', 'war', 'army', 'soldier', 'police', 'blood', 'injury', 'accident', 'fire', 'ruins', 'abandoned', 'nude', 'naked', 'bikini', 'lingerie', 'sexy', 'weapon', 'gun', 'funeral', 'grave', 'cemetery', 'painting', 'museum', 'statue', 'old photo', 'vintage photo', 'black and white', 'monochrome', 'historic', 'history', '19th', '18th', 'century', 'archive', 'scan', 'stamp', 'coin', 'flag', 'politician', 'election', 'president', 'minister', 'senator', 'portrait of', 'mugshot', 'trump', 'obama', 'signage', 'billboard', 'neon', 'advertisement', 'llp', 'logo', 'brand'];

// S(id, nome, grupo, tiposGoogle, sinônimos, {hero, about, gallery}, serviços [[regexPT, buscaEN]], exclusões, palavrasPT)
const S = (id, name, group, types, syn, kw, svc = [], ex = [], pt = []) => ({ id, name, group, types, syn, kw, svc, ex, pt });

const CATALOG = [
  S('advocacia', 'Advocacia', 'legal', ['lawyer', 'legal_services', 'attorney'], ['advogado', 'advogada', 'advocacia', 'escritorio de advocacia', 'juridico', 'direito'],
    { hero: ['law firm office', 'lawyer office desk', 'law library books'], about: ['corporate meeting room', 'lawyer consultation', 'business handshake office'], gallery: ['justice scales', 'legal books', 'signing contract', 'law office interior', 'gavel'] },
    [['trabalhist', 'labor documents office'], ['famil|divorc|pensao|guarda', 'family together home'], ['empresarial|societ|contrat', 'business meeting contract'], ['imobiliar|usucapi|imove', 'house keys contract'], ['previdenc|aposentad|inss', 'senior couple documents'], ['criminal|penal', 'courthouse building'], ['consumidor', 'customer shopping receipt'], ['tributar|fiscal', 'tax documents calculator']],
    ['prison', 'jail', 'handcuffs', 'arrest', 'crime'], ['escritorio', 'juridico', 'lei']),
  S('contabilidade', 'Contabilidade', 'legal', ['accounting', 'accountant'], ['contabilidade', 'contador', 'contadora', 'contabil', 'escritorio contabil', 'assessoria contabil'],
    { hero: ['accounting office', 'accountant working desk', 'financial planning desk'], about: ['business team meeting office', 'office desk laptop'], gallery: ['financial documents', 'calculator documents', 'financial report charts paper', 'accountant laptop', 'business consultation'] },
    [['folha|pessoal|rh', 'payroll office'], ['imposto|tribut|fiscal|irpf', 'tax documents calculator'], ['abertura|empresa|cnpj|mei', 'small business owner'], ['planejamento', 'financial planning']], [], ['contabil', 'financas']),
  S('imobiliaria', 'Imobiliária', 'realestate', ['real_estate_agency', 'real_estate_agent'], ['imobiliaria', 'imoveis', 'corretor', 'corretora de imoveis', 'corretagem'],
    { hero: ['modern house exterior', 'luxury living room interior', 'apartment building modern'], about: ['real estate agent clients', 'house keys handover'], gallery: ['modern kitchen interior', 'bedroom interior', 'house with garden', 'apartment balcony', 'living room sofa'] },
    [['locac|aluguel', 'apartment interior'], ['venda|compra', 'house keys'], ['avalia', 'house exterior'], ['lancament|planta', 'apartment building construction']], ['ruins', 'demolition']),
  S('salao_beleza', 'Salão de beleza', 'beauty', ['hair_salon', 'beauty_salon', 'hair_care'], ['salao', 'salao de beleza', 'cabeleireiro', 'cabeleireira', 'cabelo', 'hair', 'studio de beleza', 'escova', 'progressiva'],
    { hero: ['beauty salon interior', 'hair salon', 'hair stylist working'], about: ['hairdresser client', 'beauty salon chairs'], gallery: ['hair coloring', 'haircut woman', 'hair treatment', 'hair styling', 'hair wash salon'] },
    [['color|luzes|mecha|loiro', 'hair coloring'], ['corte', 'haircut woman'], ['escova|progressiva|alisa', 'hair blow dry'], ['tratament|hidrata', 'hair treatment'], ['unha|manicure', 'manicure'], ['maquia', 'makeup artist'], ['sobrancelha', 'eyebrow shaping']], ['wig', 'barber']),
  S('barbearia', 'Barbearia', 'barber', ['barber_shop', 'barber'], ['barbearia', 'barbeiro', 'barber', 'barbershop'],
    { hero: ['barbershop interior', 'barber chair', 'barber cutting hair'], about: ['barber shop', 'barber tools'], gallery: ['beard trim', 'men haircut', 'barber razor', 'barbershop chairs', 'hair clipper'] },
    [['barba', 'beard trim'], ['corte', 'men haircut'], ['sobrancelha', 'barber trimming']], ['woman']),
  S('estetica', 'Clínica de estética', 'beauty', ['spa', 'skin_care_clinic', 'beauty_salon'], ['estetica', 'esteticista', 'spa', 'depilacao', 'massagem', 'limpeza de pele', 'harmonizacao'],
    { hero: ['spa treatment room', 'facial treatment', 'beauty clinic'], about: ['spa relaxing', 'aesthetic clinic'], gallery: ['facial mask', 'massage therapy', 'skin care', 'spa stones', 'beauty treatment'] },
    [['massag', 'massage therapy'], ['limpeza|pele|facial', 'facial treatment'], ['depila', 'spa treatment'], ['drenag|modelad', 'body massage']], ['surgery', 'hospital']),
  S('manicure', 'Esmalteria / manicure', 'beauty', ['nail_salon'], ['manicure', 'pedicure', 'esmalteria', 'unhas', 'nail', 'alongamento de unhas'],
    { hero: ['nail salon', 'manicure'], about: ['nail salon interior'], gallery: ['nail polish', 'manicure hands', 'pedicure', 'nail art', 'nail polish bottles'] }, [], []),
  S('odontologia', 'Odontologia', 'health', ['dentist', 'dental_clinic'], ['dentista', 'odontologia', 'odonto', 'odontologica', 'ortodontia', 'implante dentario', 'clinica odontologica'],
    { hero: ['dental clinic', 'dentist office', 'dental chair'], about: ['dentist patient', 'dental clinic reception'], gallery: ['smile teeth', 'dental tools', 'dentist working', 'dental chair', 'healthy smile'] },
    [['ortodont|aparelho', 'dental braces'], ['implant', 'dental implant model'], ['clarea', 'white smile'], ['limpeza|profilax', 'dentist cleaning']], ['decay', 'rotten', 'surgery blood']),
  S('clinica_medica', 'Clínica médica', 'health', ['doctor', 'medical_clinic', 'hospital', 'health'], ['clinica', 'medico', 'medica', 'consultorio', 'clinica medica', 'pediatra', 'dermatologista', 'cardiologista', 'ginecologista', 'oftalmologista'],
    { hero: ['medical clinic', 'doctor office', 'clinic reception'], about: ['doctor patient consultation', 'medical team'], gallery: ['stethoscope', 'clinic room', 'doctor consultation', 'medical equipment', 'hospital corridor clean'] },
    [['pediatr', 'pediatrician child'], ['dermato', 'dermatology'], ['cardio', 'stethoscope'], ['exame|laborat', 'laboratory']], ['surgery', 'blood', 'covid', 'patient bed']),
  S('fisioterapia', 'Fisioterapia', 'health', ['physiotherapist'], ['fisioterapia', 'fisioterapeuta', 'reabilitacao', 'rpg', 'quiropraxia', 'osteopatia'],
    { hero: ['physiotherapy clinic', 'physical therapy'], about: ['physiotherapist patient'], gallery: ['rehabilitation exercise', 'physiotherapy massage', 'therapy room', 'stretching therapy', 'knee therapy'] }, [], ['surgery']),
  S('psicologia', 'Psicologia', 'health', ['psychologist', 'psychotherapist'], ['psicologo', 'psicologa', 'psicologia', 'terapia', 'psicoterapia', 'terapeuta'],
    { hero: ['therapy room', 'counseling office'], about: ['therapist session', 'calm office'], gallery: ['comfortable armchair', 'counseling', 'notebook pen', 'calm interior plants', 'conversation'] }, [], ['hospital']),
  S('veterinaria', 'Clínica veterinária', 'pet', ['veterinary_care'], ['veterinaria', 'veterinario', 'clinica veterinaria', 'hospital veterinario'],
    { hero: ['veterinary clinic', 'veterinarian dog'], about: ['vet examining cat', 'veterinarian'], gallery: ['dog at vet', 'cat at vet', 'veterinary', 'puppy', 'kitten'] }, [], ['dead', 'injured']),
  S('pet_shop', 'Pet shop', 'pet', ['pet_store', 'pet_care'], ['pet shop', 'petshop', 'pet', 'banho e tosa', 'agropet', 'racao'],
    { hero: ['pet grooming', 'dog grooming salon', 'happy dog'], about: ['pet store', 'dog and cat'], gallery: ['dog bathing', 'pet accessories', 'dog grooming', 'cat', 'puppy'] },
    [['banho|tosa', 'dog grooming'], ['racao|petisco', 'dog food bowl'], ['acessori|brinquedo', 'pet toys'], ['hotel|creche', 'dogs playing']], ['dead', 'injured', 'meat']),
  S('academia', 'Academia', 'fitness', ['gym', 'fitness_center'], ['academia', 'fitness', 'musculacao', 'crossfit', 'treino', 'personal'],
    { hero: ['gym interior', 'fitness center', 'weight training'], about: ['personal trainer', 'gym equipment'], gallery: ['dumbbells', 'treadmill gym', 'workout', 'fitness training', 'kettlebell'] },
    [['crossfit|funcional', 'functional training'], ['spinning|bike', 'spinning class'], ['personal', 'personal trainer'], ['lut|muay|jiu|box', 'boxing training']], ['bodybuilding competition', 'steroid']),
  S('pilates_yoga', 'Pilates e yoga', 'fitness', ['yoga_studio', 'pilates'], ['pilates', 'yoga', 'studio de pilates', 'meditacao'],
    { hero: ['pilates studio', 'yoga class'], about: ['pilates reformer', 'yoga studio'], gallery: ['yoga pose', 'pilates exercise', 'meditation', 'stretching', 'yoga mat'] }, [], []),
  S('restaurante', 'Restaurante', 'food', ['restaurant', 'meal_takeaway', 'meal_delivery', 'food'], ['restaurante', 'comida', 'self service', 'marmitaria', 'churrascaria', 'buffet', 'almoco', 'cozinha'],
    { hero: ['restaurant interior', 'restaurant dining table', 'chef plating food'], about: ['restaurant kitchen chef', 'restaurant'], gallery: ['gourmet dish', 'food plate', 'salad bowl', 'grilled meat', 'dessert plate'] },
    [['churrasc|carne', 'grilled meat'], ['massa|italian', 'pasta dish'], ['japon|sushi', 'sushi'], ['marmit|delivery|entrega', 'food delivery box'], ['peixe|frutos do mar', 'seafood dish']], ['raw meat', 'slaughter']),
  S('pizzaria', 'Pizzaria', 'food', ['pizza_restaurant', 'pizza'], ['pizzaria', 'pizza', 'pizzas', 'forno a lenha'],
    { hero: ['pizza', 'wood fired pizza oven', 'pizza table', 'margherita pizza'], about: ['pizzeria', 'pizza chef', 'pizza dough hands'], gallery: ['pizza slice', 'margherita pizza', 'pizza oven fire', 'pizza dough', 'pepperoni pizza', 'fresh basil tomato', 'mozzarella cheese', 'italian restaurant table', 'pizza box', 'calzone'] },
    [['calzone', 'calzone'], ['doce|chocolate', 'dessert pizza'], ['bebida|refrigerante|vinho', 'wine glass restaurant'], ['delivery|entrega', 'pizza box delivery']], ['frozen', 'supermarket']),
  S('hamburgueria', 'Hamburgueria', 'food', ['hamburger_restaurant', 'fast_food_restaurant'], ['hamburgueria', 'hamburguer', 'burger', 'lanchonete', 'lanches', 'smash'],
    { hero: ['gourmet burger', 'burger fries'], about: ['burger restaurant', 'burger grill'], gallery: ['hamburger', 'french fries', 'cheeseburger', 'milkshake', 'burger grill'] }, [], []),
  S('padaria', 'Padaria', 'food', ['bakery'], ['padaria', 'panificadora', 'pao', 'paes'],
    { hero: ['bakery', 'fresh bread'], about: ['bakery counter', 'baker'], gallery: ['bread loaves', 'croissant', 'pastries', 'baguette', 'coffee and bread'] }, [], []),
  S('cafeteria', 'Cafeteria', 'food', ['cafe', 'coffee_shop'], ['cafeteria', 'cafe', 'coffee', 'cafes especiais'],
    { hero: ['coffee shop interior', 'cafe'], about: ['barista', 'coffee shop counter'], gallery: ['latte art', 'espresso', 'coffee beans', 'cappuccino', 'cake and coffee'] }, [], []),
  S('confeitaria', 'Confeitaria e doceria', 'food', ['confectionery', 'dessert_shop', 'candy_store'], ['confeitaria', 'doceria', 'doces', 'bolos', 'bolo', 'brigadeiro', 'chocolateria'],
    { hero: ['cake shop', 'decorated cake'], about: ['pastry chef', 'confectionery'], gallery: ['cupcakes', 'chocolate cake', 'macarons', 'dessert', 'birthday cake'] }, [], []),
  S('sorveteria', 'Sorveteria e açaí', 'food', ['ice_cream_shop'], ['sorveteria', 'sorvete', 'acai', 'gelato', 'acaiteria'],
    { hero: ['ice cream shop', 'ice cream'], about: ['gelato', 'acai bowl'], gallery: ['ice cream cone', 'acai bowl', 'gelato display', 'sundae', 'ice cream scoops'] }, [], []),
  S('bar', 'Bar e choperia', 'food', ['bar', 'pub', 'night_club'], ['bar', 'choperia', 'boteco', 'pub', 'cervejaria', 'drinks'],
    { hero: ['bar interior', 'pub'], about: ['bartender', 'bar counter'], gallery: ['beer glass', 'cocktail', 'draft beer', 'bar snacks', 'friends toast'] }, [], ['drunk']),
  S('oficina_mecanica', 'Oficina mecânica', 'auto', ['car_repair', 'auto_repair'], ['oficina', 'mecanica', 'mecanico', 'auto center', 'funilaria', 'retifica', 'injecao eletronica', 'suspensao'],
    { hero: ['auto repair shop', 'car workshop garage', 'mechanic repairing car'], about: ['mechanic working', 'car service'], gallery: ['automotive engine', 'car diagnostic', 'mechanic tools', 'car lift garage', 'brake repair'] },
    [['freio', 'brake repair'], ['suspens', 'car suspension'], ['motor|retific', 'car engine repair'], ['eletric|injec|diagnost', 'car diagnostic'], ['oleo|revis', 'oil change'], ['funilar|pintur', 'car body paint'], ['alinhament|balanceament|pneu', 'tire alignment']], ['crash', 'wreck', 'accident']),
  S('lava_jato', 'Lava-rápido e estética automotiva', 'auto', ['car_wash'], ['lava jato', 'lava rapido', 'lavagem', 'estetica automotiva', 'polimento', 'car wash'],
    { hero: ['car wash', 'car detailing'], about: ['car polishing'], gallery: ['car foam wash', 'car interior cleaning', 'car polish', 'clean car', 'car detailing'] }, [], ['crash']),
  S('autopecas', 'Autopeças e pneus', 'auto', ['auto_parts_store', 'tire_shop'], ['autopecas', 'auto pecas', 'pneus', 'borracharia', 'baterias'],
    { hero: ['auto parts store', 'car tires'], about: ['tire shop'], gallery: ['car parts', 'tires stack', 'car battery', 'brake disc', 'motor oil'] }, [], ['crash']),
  S('loja_roupas', 'Loja de roupas', 'retail', ['clothing_store', 'shoe_store', 'boutique'], ['loja de roupas', 'moda', 'boutique', 'roupas', 'vestuario', 'moda feminina', 'moda masculina', 'calcados'],
    { hero: ['clothing store', 'fashion boutique'], about: ['clothing rack', 'boutique interior'], gallery: ['clothes hanging', 'fashion accessories', 'shoes display', 'folded clothes', 'shopping bags'] }, [], ['runway', 'model posing']),
  S('otica', 'Ótica', 'retail', ['optician', 'eyewear_store'], ['otica', 'oculos', 'lentes', 'optometria'],
    { hero: ['eyeglasses store', 'eyewear display'], about: ['optician'], gallery: ['eyeglasses', 'sunglasses', 'glasses frames', 'eye exam', 'eyewear'] }, [], []),
  S('floricultura', 'Floricultura', 'retail', ['florist'], ['floricultura', 'flores', 'florista', 'arranjos'],
    { hero: ['flower shop', 'flower bouquet'], about: ['florist arranging'], gallery: ['roses bouquet', 'flower arrangement', 'tulips', 'sunflowers', 'flowers'] }, [], ['funeral', 'wreath']),
  S('supermercado', 'Supermercado e mercearia', 'retail', ['supermarket', 'grocery_store', 'convenience_store'], ['supermercado', 'mercado', 'mercearia', 'minimercado', 'hortifruti', 'emporio', 'atacadao'],
    { hero: ['supermarket aisle', 'grocery store'], about: ['fresh produce market'], gallery: ['fresh vegetables', 'fruit display', 'grocery shopping', 'shopping cart', 'grocery shelves'] }, [], []),
  S('farmacia', 'Farmácia', 'retail', ['pharmacy', 'drugstore'], ['farmacia', 'drogaria', 'manipulacao'],
    { hero: ['pharmacy', 'pharmacist'], about: ['pharmacy counter'], gallery: ['medicine shelves', 'pharmacist', 'vitamins', 'pills', 'pharmacy'] }, [], ['drugs abuse', 'syringe']),
  S('moveis_decoracao', 'Móveis e decoração', 'retail', ['furniture_store', 'home_goods_store'], ['moveis', 'decoracao', 'colchoes', 'planejados', 'estofados'],
    { hero: ['furniture store', 'modern living room'], about: ['furniture showroom'], gallery: ['sofa', 'dining table', 'bedroom furniture', 'home decor', 'armchair'] }, [], []),
  S('construcao_civil', 'Construção e reformas', 'build', ['general_contractor', 'construction_company', 'roofing_contractor'], ['construtora', 'construcao', 'reforma', 'reformas', 'engenharia', 'pedreiro', 'empreiteira', 'arquitetura'],
    { hero: ['house construction', 'construction site', 'home renovation'], about: ['construction workers', 'architect blueprint'], gallery: ['bricklaying', 'renovated kitchen', 'construction worker', 'house under construction', 'blueprints'] },
    [['telhad', 'roof construction'], ['pintur', 'wall painting'], ['piso|revestiment', 'floor tiles'], ['projet|arquitet', 'architect blueprint']], ['collapse', 'accident', 'demolition']),
  S('material_construcao', 'Material de construção', 'build', ['hardware_store', 'home_improvement_store'], ['material de construcao', 'materiais de construcao', 'ferragens', 'ferragista', 'tintas', 'home center'],
    { hero: ['hardware store', 'building materials'], about: ['hardware store aisle'], gallery: ['tools', 'paint cans', 'bricks', 'cement bags', 'power tools'] }, [], []),
  S('marcenaria', 'Marcenaria', 'build', ['carpenter', 'furniture_maker'], ['marcenaria', 'marceneiro', 'moveis planejados', 'carpintaria'],
    { hero: ['carpentry workshop', 'woodworking'], about: ['carpenter working'], gallery: ['wood furniture', 'custom kitchen cabinets', 'wood planks', 'woodworking tools', 'wooden table'] }, [], []),
  S('servicos_residenciais', 'Elétrica, hidráulica e manutenção', 'build', ['electrician', 'plumber', 'locksmith', 'painter', 'handyman'], ['eletricista', 'encanador', 'hidraulica', 'chaveiro', 'pintor', 'manutencao', 'marido de aluguel', 'serralheria', 'vidracaria', 'gesso', 'climatizacao', 'ar condicionado'],
    { hero: ['electrician working', 'home repair'], about: ['handyman tools'], gallery: ['plumber pipes', 'electrical panel', 'tool belt', 'air conditioner installation', 'house painting'] },
    [['eletric', 'electrician working'], ['encan|hidraul', 'plumber pipes'], ['ar condicionad|climatiz', 'air conditioner installation'], ['serralh', 'metal welding'], ['vidra', 'glass installation'], ['chave', 'locksmith keys']], ['electrocution', 'flood']),
  S('logistica', 'Transporte e logística', 'build', ['moving_company', 'courier_service', 'trucking_company', 'storage'], ['transportadora', 'logistica', 'mudancas', 'fretes', 'carretos', 'entregas', 'motoboy', 'courier'],
    { hero: ['delivery truck', 'logistics warehouse'], about: ['warehouse boxes'], gallery: ['cardboard boxes', 'truck highway', 'delivery van', 'forklift warehouse', 'package delivery'] }, [], ['crash']),
  S('escola', 'Escola e cursos', 'edu', ['school', 'primary_school', 'secondary_school', 'preschool', 'university'], ['escola', 'colegio', 'creche', 'curso', 'cursos', 'reforco escolar', 'educacao infantil'],
    { hero: ['classroom', 'students learning'], about: ['teacher classroom'], gallery: ['books', 'school supplies', 'children reading', 'library', 'students'] }, [], ['protest']),
  S('idiomas', 'Escola de idiomas', 'edu', ['language_school'], ['idiomas', 'ingles', 'espanhol', 'escola de ingles'],
    { hero: ['language class', 'students classroom'], about: ['teacher students'], gallery: ['books', 'study group', 'globe', 'notebook study', 'conversation'] }, [], []),
  S('autoescola', 'Autoescola', 'edu', ['driving_school'], ['autoescola', 'auto escola', 'cfc', 'habilitacao'],
    { hero: ['driving lesson', 'car steering wheel'], about: ['driving instructor'], gallery: ['car driving road', 'steering wheel', 'driving school car', 'road', 'car dashboard'] }, [], ['crash', 'accident']),
  S('hotel_pousada', 'Hotel e pousada', 'lodging', ['lodging', 'hotel', 'inn', 'bed_and_breakfast', 'guest_house', 'campground'], ['hotel', 'pousada', 'hostel', 'chale', 'hospedagem', 'resort'],
    { hero: ['hotel room', 'guest house'], about: ['hotel reception'], gallery: ['hotel bed', 'swimming pool', 'breakfast table', 'hotel bathroom', 'balcony view'] }, [], []),
  S('fotografia', 'Fotografia e vídeo', 'default', ['photographer'], ['fotografo', 'fotografia', 'estudio fotografico', 'filmagem'],
    { hero: ['photography studio', 'photographer camera'], about: ['camera lens'], gallery: ['camera', 'photo studio lights', 'photographer', 'wedding photography', 'lens'] }, [], []),
  S('eventos', 'Eventos e buffet', 'food', ['event_venue', 'banquet_hall', 'caterer', 'wedding_venue'], ['buffet', 'eventos', 'salao de festas', 'festas', 'decoracao de festas', 'cerimonial'],
    { hero: ['event hall', 'party decoration'], about: ['catering'], gallery: ['wedding reception', 'party table', 'catering food', 'balloons decoration', 'event venue'] }, [], []),
  S('informatica', 'Informática e assistência técnica', 'retail', ['electronics_store', 'cell_phone_store', 'computer_store'], ['informatica', 'assistencia tecnica', 'celulares', 'conserto de celular', 'computadores', 'notebook'],
    { hero: ['computer repair', 'electronics repair'], about: ['technician repairing'], gallery: ['smartphone repair', 'laptop repair', 'circuit board', 'computer', 'electronics'] }, [], []),
  S('seguros', 'Corretora de seguros', 'legal', ['insurance_agency'], ['seguros', 'corretora de seguros', 'seguro auto', 'seguro de vida'],
    { hero: ['insurance agent office', 'family protection'], about: ['business consultation'], gallery: ['family car', 'house', 'signing documents', 'handshake', 'happy family'] }, [], ['crash', 'accident']),
  S('consultoria', 'Consultoria e serviços empresariais', 'legal', ['consultant', 'marketing_agency', 'business'], ['consultoria', 'assessoria', 'agencia', 'marketing', 'despachante', 'consultor'],
    { hero: ['business meeting', 'modern office'], about: ['team office'], gallery: ['laptop desk', 'business presentation', 'teamwork', 'office', 'coworking'] }, [], []),
  S('generico', 'Outros (genérico)', 'default', [], [],
    { hero: ['modern office', 'small business'], about: ['customer service', 'team'], gallery: ['handshake', 'office desk', 'store', 'workspace', 'team meeting'] }, [], [])
];
const BY_ID = Object.fromEntries(CATALOG.map(s => [s.id, s]));

/* ---------- SegmentClassifier ---------- */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_ ]+/g, ' ').replace(/\s+/g, ' ').trim();
// plural simples do português: "oficinas" -> "oficina", "pães" -> "pae" (os dois lados passam pela mesma regra)
const sing = w => w.length > 4 ? w.replace(/(oes|aes)$/, 'ao').replace(/(is)$/, 'l').replace(/s$/, '') : w;
const stem = s => norm(s).split(' ').map(sing).join(' ');
const has = (hay, term) => { const t = stem(term); return t && (' ' + hay + ' ').includes(' ' + t + ' '); };

function classify(lead) {
  if (lead && lead.segment && BY_ID[lead.segment]) return { id: lead.segment, score: 99, manual: true };
  const types = (lead.types || []).map(t => String(t).toLowerCase());
  const cat = stem(lead.category || '');
  const desc = stem([lead.details?.summary, lead.brand?.about].filter(Boolean).join(' '));
  const svc = stem((lead.brand?.services || []).join(' '));
  const name = stem(lead.name || '');
  let best = { id: 'generico', score: 0 };
  for (const s of CATALOG) {
    if (s.id === 'generico') continue;
    let sc = 0;
    if (s.types.some(t => types.includes(t))) sc += 6;
    if (s.types.some(t => types[0] === t)) sc += 2;             // tipo principal do Google
    for (const w of [...s.syn, s.name]) {
      if (has(cat, w)) sc += 5;
      if (has(name, w)) sc += 2.5;
      if (has(desc, w)) sc += 1.5;
      if (has(svc, w)) sc += 1;
    }
    if (sc > best.score) best = { id: s.id, score: sc };
  }
  return best.score >= 2.5 ? best : { id: 'generico', score: best.score };
}

// Serviços confirmados nos dados da empresa que têm imagem própria no catálogo
function servicesOf(seg, lead) {
  const txt = norm([...(lead.brand?.services || []), lead.category, lead.details?.summary].filter(Boolean).join(' | '));
  return seg.svc.filter(([re]) => new RegExp(re).test(txt)).map(([re, q]) => ({ key: re.split('|')[0], q }));
}

module.exports = { CATALOG, BY_ID, COMMON_EX, classify, servicesOf, norm };
