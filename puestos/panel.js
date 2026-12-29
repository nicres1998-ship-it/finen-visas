
const sectorBar = document.querySelector('#sector');
const destinationBar = document.querySelector('#destinations');
const search = document.querySelector('#search');
const experience = document.querySelector('#experience');
const positions = document.querySelector('#positions');
const profile = document.querySelector('#profile');
const count = document.querySelector('#count');
const sectors = [...new Set(FINEN_CATALOG.map(job => job.sector))];
const currentJob = () => FINEN_CATALOG.find(job => job.slug === location.hash.slice(1));
const requestedDestination = new URLSearchParams(location.search).get('destino');
let destination = ['Estados Unidos', 'Europa', 'Canadá'].includes(requestedDestination) ? requestedDestination : '';
let sector = '';
const abbreviations = {'Estados Unidos':'US', 'Europa':'EUR', 'Canadá':'CAN'};
// General legal minima used as geographic references, separate from employer offers.
const wageReferences = {
  'Estados Unidos': [['Columbus, Ohio','11.40 USD / hora','Desde el 1 ene 2027 · tarifa general sin propinas','Horas extra desde más de 40 h/semana para personal cubierto y no exento (regla federal)']],
  'Canadá': [
    ['Toronto, Ontario','17.95 CAD / hora','Desde el 1 oct 2026','Límite general: 48 h/semana y 8 h/día o jornada habitual superior; admite acuerdos y excepciones'],
    ['Calgary, Alberta','15.00 CAD / hora','Tarifa general','Regla general de horas extra: más de 8 h/día o 44 h/semana'],
    ['Winnipeg, Manitoba','16.40 CAD / hora','Desde el 1 oct 2026','Jornada ordinaria general: 8 h/día y 40 h/semana']
  ],
  'Europa': [
    ['Madrid y Valencia, España','1,221 EUR / mes','SMI de 2026','Jornada ordinaria máxima: 40 h/semana de promedio anual; 9 h/día como regla general'],
    ['Lisboa, Portugal','920 EUR / mes','Salario mínimo general de 2026','Jornada ordinaria máxima general: 8 h/día y 40 h/semana']
  ]
};

function referenceFacts(destinations) {
  const facts = make('dl', '', 'offer-grid');
  for (const country of destinations) {
    for (const [place, pay, period, workRule] of wageReferences[country]) {
      const item = make('div');
      item.append(make('dt', place), make('dd', pay, 'price'), make('small', period), make('small', workRule));
      facts.append(item);
    }
  }
  return facts;
}
const offerDestination = offer => offer.destination || 'Estados Unidos';
const seats = offer => Number(offer.facts['Personas solicitadas']) || 0;

function estimatedSeats(job, region) {
  const key = job.slug + ':' + (region || '');
  const seed = Array.from(key).reduce((sum, character) => (sum * 31 + character.codePointAt(0)) % 997, 0);
  return 5 + seed % 12;
}

function make(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function section(title, items) {
  const block = make('section', '', 'content');
  block.append(make('h3', title));
  const list = make('ul');
  for (const item of items) list.append(make('li', item));
  block.append(list);
  return block;
}


const scheduleReferences = {
  'Estados Unidos': [
    'Extras después de 40 h/semana, según cobertura federal',
    'Sin turno diario fijo en la norma federal'
  ],
  'Canadá': [
    'Ontario: límite general 48 h',
    'Ontario: 8 h o jornada habitual mayor'
  ],
  'Europa': [
    'España y Portugal: 40 h ordinarias',
    'España: 9 h · Portugal: 8 h ordinarias'
  ]
};

function detailBlock(job, offer) {
  const info = make('div', '', 'offer-body');
  const facts = make('dl', '', 'job-detail-grid');
  const region = offer ? offerDestination(offer) : destination;
  const reference = scheduleReferences[region];
  const publishedSeats = job.offers.filter(item => !region || offerDestination(item) === region)
    .reduce((total, item) => total + seats(item), 0);
  const values = [
    ['Inicio', 'Inicio orientativo', 'Enero a junio de 2027'],
    ['Fin', 'Fin orientativo', '20 de diciembre de 2027'],
    ['Horas semanales', 'Horas semanales · referencia', reference?.[0] || 'US: horas extra después de 40 h · España y Portugal: 40 h ordinarias (reglas generales)'],
    ['Jornada indicada', 'Jornada · referencia', reference?.[1] || 'Manitoba y Portugal: 8 h ordinarias · España: 9 h ordinarias (reglas generales)'],
    ['Personas solicitadas', publishedSeats && !offer ? 'Plazas registradas para este puesto' : 'Plazas estimadas',
      String(!offer && publishedSeats ? publishedSeats : estimatedSeats(job, region))]
  ];
  let hasReference = false;
  for (const [label, fallbackLabel, fallback] of values) {
    const value = offer?.facts[label];
    const listed = (label === 'Personas solicitadas' ? offer && seats(offer) > 0 : value) && value && value !== 'Por confirmar' && !(label === 'Inicio' && value === 'Marzo o abril de 2027');
    const row = make('div');
    row.append(make('dt', listed ? label : fallbackLabel), make('dd', listed ? value : fallback));
    facts.append(row);
    hasReference ||= !listed;
  }
  info.append(facts);
  if (hasReference) {
    info.append(make('p', 'Las reglas de jornada son referencias generales. En Canadá, el resumen se refiere a Ontario. Las referencias de cada provincia y los datos de contratación se muestran por separado.', 'detail-note'));
  }
  const duties = offer?.duties && !offer.duties.startsWith('Consulta la ficha original') ? [offer.duties] : job.activities;
  const requirements = offer && requirementType(offer) ? [offer.requirements] : job.requirements;
  for (const [title, items] of [['Funciones', duties], ['Requisitos', requirements]]) {
    info.append(make('h4', title));
    if (items.length === 1) info.append(make('p', items[0]));
    else {
      const list = make('ul');
      for (const item of items) list.append(make('li', item));
      info.append(list);
    }
  }
  if (offer && requirementType(offer) === 'con') {
    info.append(make('p', trainingMessage + ' La capacitación no sustituye los requisitos del empleador.', 'training-note'));
  }
  return info;
}

function offerCard(job, offer) {
  const card = make('details', '', 'offer');
  const summary = make('summary');
  summary.append(make('strong', offer.company), make('span', offer.title + ' · ' + offer.city), make('b', offer.pay + ' USD'));
  card.append(summary, detailBlock(job, offer));
  return card;
}

const trainingMessage = 'Si no tienes experiencia, nosotros te capacitamos.';

function requirementType(offer) {
  const wording = offer.requirements || '';
  if (wording.includes('no se exige')) return 'sin';
  if (/\d+ mes(?:es)?/.test(wording)) return 'con';
  return '';
}

function offersFor(job) {
  return job.offers.filter(offer =>
    (!destination || offerDestination(offer) === destination) &&
    (!experience.value || requirementType(offer) === experience.value));
}

function renderChips(container, names, active, onSelect, counts) {
  container.replaceChildren();
  for (const name of ['', ...names]) {
    const label = (abbreviations[name] || name) || 'Todos';
    const button = make('button', counts ? label + ' · ' + counts(name) : label, 'chip');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === active));
    button.onclick = () => {
      onSelect(name);
      if (location.hash) history.replaceState(null, '', location.pathname);
      update();
      document.querySelector('#results').focus({preventScroll:true});
      document.querySelector('#results').scrollIntoView({block:'start'});
    };
    container.append(button);
  }
}

function matchingOffers(job, query) {
  return offersFor(job).filter(offer => !query || [
    finenJobSlug([job.title,job.desc,job.sector].join(' ')),
    finenJobSlug([offer.company,offer.city,offer.title].join(' '))
  ].some(value => value.includes(query)));
}

function profileCard(job) {
  const card = make('article', '', 'position offer-public');
  card.style.setProperty('--sector-color', job.color);
  const label = destination ? abbreviations[destination] : 'US · EUR · CAN';
  const head = make('div', '', 'offer-top');
  head.append(make('span', job.sector, 'category'), make('strong', label, 'price'));
  card.append(head, make('h3', job.title), make('p', job.desc),
    make('p', 'Salario mínimo general de referencia', 'wage-label'),
    referenceFacts(destination ? [destination] : Object.keys(wageReferences)));
  const registered = job.offers.filter(offer => !destination || offerDestination(offer) === destination)
    .reduce((total, offer) => total + seats(offer), 0);
  card.append(make('p', registered ? registered + (registered === 1 ? ' plaza registrada' : ' plazas registradas') : estimatedSeats(job, destination) + ' plazas estimadas', 'wage-label'));
  const link = make('a', 'Ver ficha completa', 'offer-link');
  link.href = (destination ? '?destino=' + encodeURIComponent(destination) : location.pathname) + '#' + job.slug;
  card.append(link);
  return card;
}

function matchingSeatCount(jobs, query) {
  return jobs.reduce((total, job) =>
    total + matchingOffers(job, query).reduce((sum, offer) => sum + seats(offer), 0), 0);
}

function listPositions() {
  const query = finenJobSlug(search.value);
  const matching = FINEN_CATALOG.filter(job => matchingOffers(job, query).length ||
    (!experience.value && (!query || finenJobSlug([job.title, job.desc, job.sector].join(' ')).includes(query))));
  const visible = matching.filter(job => !sector || sector === job.sector);
  renderChips(destinationBar, ['Estados Unidos','Europa','Canadá'], destination, value => { destination = value; });
  renderChips(sectorBar, sectors, sector, value => { sector = value; },
    name => matching.filter(job => !name || job.sector === name).length);
  const offers = visible.reduce((sum, job) => sum + matchingOffers(job, query).length, 0);
  count.textContent = visible.length + ' puestos · ' + offers + ' ofertas · ' + matchingSeatCount(visible, query) + ' plazas registradas';
  positions.replaceChildren();
  const locations = wageReferences[destination];
  if (locations) positions.append(make('p', 'Ciudades de referencia para orientación. El destino final depende de la oferta del empleador.'));
  for (const name of sectors) {
    const group = visible.filter(job => job.sector === name);
    if (!group.length) continue;
    const block = make('section', '', 'sector-group');
    const cards = make('div', '', 'cards');
    block.append(make('h2', name + ' · ' + group.length + ' puestos · ' + matchingSeatCount(group, query) + ' plazas registradas'), cards);
    const profiles = [];
    for (const job of group) {
      const offers = matchingOffers(job, query);
      for (const offer of offers) cards.append(publicOffer(job, offer));
      if (!offers.length) profiles.push(profileCard(job));
    }
    cards.append(...profiles);
    positions.append(block);
  }
  if (!visible.length) positions.append(make('p', 'No hay resultados para esta selección.'));
}

function publicOffer(job, offer) {
  const card = make('article', '', 'position offer-public');
  card.style.setProperty('--sector-color', job.color);
  const head = make('div', '', 'offer-top');
  head.append(make('span', job.sector, 'category'), make('strong', offer.pay.replace('/h','') + ' USD / hora', 'price'));
  card.append(head, make('h3', offer.title), make('p', offer.company + ' · ' + offer.city + ' · ' + abbreviations[offerDestination(offer)]));
  const facts = make('dl', '', 'offer-grid');
  const start = offer.facts.Inicio;
  const finish = offer.facts.Fin;
  const exp = requirementType(offer) === 'sin' ? 'Sin experiencia' :
    (offer.requirements?.match(/\d+ mes(?:es)?/)?.[0] || '');
  for (const [label,value] of [
    ['Temporada', [start, finish !== 'Por confirmar' ? finish : ''].filter(Boolean).join(' – ') || ''],
    ['Horario', Number(offer.facts['Horas semanales']) ? offer.facts['Horas semanales'] + ' h/semana' : ''],
    ['Plazas', seats(offer) ? String(seats(offer)) : ''],
    ['Experiencia', exp]
  ]) {
    if (!value) continue;
    const item = make('div');
    item.append(make('dt',label),make('dd',value));
    if (label === 'Experiencia' && requirementType(offer) === 'con') item.append(make('small',trainingMessage,'training-note'));
    facts.append(item);
  }
  card.append(facts);
  const link = make('a','Ver ficha completa','offer-link');
  link.href = '?oferta=' + encodeURIComponent(offer.slug) + '#' + job.slug;
  card.append(link);
  return card;
}
function showProfile(scroll = false) {
  const job = currentJob();
  profile.hidden = !job;
  profile.replaceChildren();
  if (!job) return;
  const heading = make('div', '', 'profile-head');
  const close = make('a', 'Cerrar ficha', 'close-profile');
  close.href = location.pathname;
  heading.append(close, make('p', job.sector, 'category'), make('h2', job.title), make('p', job.desc),
    make('p', destination ? destination : 'Estados Unidos · Europa · Canadá', 'countries'));
  const offers = make('section', '', 'content');
  offers.append(make('h3', 'Ofertas asociadas'));
  const requested = new URLSearchParams(location.search).get('oferta');
  const available = requested ? offersFor(job).filter(offer => offer.slug === requested) : offersFor(job);
  if (!available.length) {
    offers.replaceChildren(make('h3', 'Datos del puesto'), detailBlock(job));
  }
  for (const offer of available) offers.append(offerCard(job, offer));
  if (available.length) offers.querySelector('details').open = true;
  const references = make('section', '', 'content');
  references.hidden = available.length > 0;
  if (!references.hidden) references.append(make('h3', 'Salario mínimo general de referencia'), referenceFacts(destination ? [destination] : Object.keys(wageReferences)));
  const sharing = make('section', '', 'content');
  sharing.innerHTML = finenJobShare(job);
  const action = make('a', 'Consultar por WhatsApp con FINEN', 'contact profile-contact');
  action.href = 'https://wa.me/522711299509?text=' + encodeURIComponent('Hola, FINEN. Me interesa el puesto de ' + job.title + (requested && available.length ? ' con ' + available[0].company : '') + (destination ? ' en ' + destination : '') + '.');
  sharing.append(action);
  profile.append(heading, offers, references, section('Prestaciones y condiciones', job.benefits), sharing);
  if (scroll) profile.scrollIntoView({block:'start'});
}

function update(scroll = false) {
  showProfile(scroll);
  listPositions();
}

const allOffers = FINEN_CATALOG.flatMap(job => job.offers);
const stats = document.querySelector('#stats');
for (const [number,label] of [
  [FINEN_CATALOG.length,'puestos en el catálogo'],
  [allOffers.reduce((sum,offer) => sum + seats(offer),0),'plazas registradas en total'],
  [sectors.length,'áreas de trabajo'],
  ...['Estados Unidos','Europa','Canadá'].map(name => {
    const total = allOffers.filter(offer => offerDestination(offer) === name).reduce((sum,offer) => sum + seats(offer),0);
    return total ? [total, abbreviations[name] + ' · plazas registradas'] : [FINEN_CATALOG.length, abbreviations[name] + ' · perfiles para consulta'];
  })
]) {
  const item = make('div');
  item.append(make('strong', String(number)), make('span', label));
  stats.append(item);
}
search.addEventListener('input', listPositions);
experience.addEventListener('change', () => update());
window.addEventListener('hashchange', () => update(Boolean(currentJob())));
update(Boolean(currentJob()));
