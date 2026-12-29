
const sectorBar = document.querySelector('#sector');
const destinationBar = document.querySelector('#destinations');
const search = document.querySelector('#search');
const experience = document.querySelector('#experience');
const positions = document.querySelector('#positions');
const profile = document.querySelector('#profile');
const count = document.querySelector('#count');
const sectors = [...new Set(FINEN_CATALOG.map(job => job.sector))];
const destinations = [...new Set(FINEN_CATALOG.flatMap(job => job.countries))];
const currentJob = () => FINEN_CATALOG.find(job => job.slug === location.hash.slice(1));
let destination = location.hash ? '' : 'Estados Unidos';
let sector = '';
const abbreviations = {'Estados Unidos':'US', 'Europa':'EUR', 'Canadá':'CAN'};
const offerDestination = offer => offer.destination || 'Estados Unidos';
const seats = offer => Number(offer.facts['Personas solicitadas']) || 0;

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


function offerCard(offer) {
  const card = make('details', '', 'offer');
  const summary = make('summary');
  summary.append(make('strong', offer.company), make('span', offer.title + ' · ' + offer.city), make('b', offer.pay + ' USD'));
  card.append(summary);
  const info = make('div', '', 'offer-body');
  const facts = make('dl');
  for (const [label, value] of Object.entries(offer.facts)) {
    const row = make('div');
    row.append(make('dt', label), make('dd', value));
    facts.append(row);
  }
  info.append(facts);
  if (offer.duties) info.append(make('h4', 'Funciones'), make('p', offer.duties));
  if (offer.requirements) info.append(make('h4', 'Requisitos'), make('p', offer.requirements));
  card.append(info);
  return card;
}


function offersFor(job) {
  return job.offers.filter(offer =>
    (!destination || offerDestination(offer) === destination) &&
    (!experience.checked || offer.requirements === 'La orden indica que no se exige experiencia previa.'));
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

function countCards(jobs, query) {
  return jobs.reduce((total, job) => {
    const count = matchingOffers(job, query).length;
    return total + (count || (destination !== 'Estados Unidos' && !experience.checked ? 1 : 0));
  }, 0);
}

function listPositions() {
  const query = finenJobSlug(search.value);
  const matching = FINEN_CATALOG.filter(job =>
    (!destination || job.countries.includes(destination) || offersFor(job).length > 0) &&
    (destination !== 'Estados Unidos' || offersFor(job).length > 0) &&
    (!experience.checked || offersFor(job).length > 0) &&
    (!query || finenJobSlug([job.title, job.desc, job.sector, ...offersFor(job).flatMap(offer => [offer.company, offer.city, offer.title])].join(' ')).includes(query)));
  const visible = matching.filter(job => !sector || sector === job.sector);
  renderChips(destinationBar, ['Estados Unidos','Europa','Canadá'], destination, value => { destination = value; });
  renderChips(sectorBar, sectors, sector, value => { sector = value; },
    name => countCards(matching.filter(job => !name || job.sector === name), query));
  const offerCount = visible.reduce((sum, job) => sum + matchingOffers(job, query).length, 0);
  count.textContent = offerCount + ' ofertas de empleadores' + (destination === 'Estados Unidos' ? '' : ' · ' + visible.length + ' perfiles') +
    (destination === 'Europa' && offerCount === 0 ? ' · Sin ofertas confirmadas para Europa en el catálogo.' : '');
  positions.replaceChildren();

  for (const name of sectors) {
    const group = visible.filter(job => job.sector === name);
    if (!group.length) continue;
    const block = make('section', '', 'sector-group');
    const cards = make('div', '', 'cards');
    block.append(make('h2', name + ' · ' + group.length), cards);
    for (const job of group) {
      const offers = matchingOffers(job, query);
      for (const offer of offers) cards.append(publicOffer(job, offer));
      if (!offers.length && destination !== 'Estados Unidos' && !experience.checked) {
        const link = make('a', '', 'position');
        link.href = '#' + job.slug;
        link.append(make('strong', job.title), make('p', job.desc), make('span', 'Perfil · Sin plazas confirmadas'));
        cards.append(link);
      }
    }
    if (!cards.childElementCount) continue;
    block.querySelector('h2').textContent = name + ' · ' + cards.childElementCount;
    positions.append(block);
  }
  if (!positions.childElementCount) positions.append(make('p', 'No se encontraron resultados con estos filtros.'));
}

function publicOffer(job, offer) {
  const card = make('article', '', 'position offer-public');
  const head = make('div', '', 'offer-top');
  head.append(make('span', job.sector, 'category'), make('strong', offer.pay.replace('/h','') + ' USD / hora', 'price'));
  card.append(head, make('h3', offer.title), make('p', offer.company + ' · ' + offer.city + ' · ' + abbreviations[offerDestination(offer)]));
  const facts = make('dl', '', 'offer-grid');
  const start = offer.facts.Inicio;
  const finish = offer.facts.Fin;
  const exp = offer.requirements?.match(/(\d+) meses/)?.[0] ||
    (offer.requirements?.includes('no se exige') ? 'Sin experiencia' : 'Por confirmar');
  for (const [label,value] of [
    ['Temporada', [start, finish !== 'Por confirmar' ? finish : ''].filter(Boolean).join(' – ') || 'Por confirmar'],
    ['Horario', Number(offer.facts['Horas semanales']) ? offer.facts['Horas semanales'] + ' h/semana' : 'Por confirmar'],
    ['Plazas', seats(offer) ? String(seats(offer)) : 'Por confirmar'],
    ['Experiencia', exp]
  ]) {
    const item = make('div');
    item.append(make('dt',label),make('dd',value));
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
    make('p', job.countries.join(' · '), 'countries'));
  const offers = make('section', '', 'content');
  offers.append(make('h3', 'Ofertas asociadas'));
  const requested = new URLSearchParams(location.search).get('oferta');
  const available = requested ? offersFor(job).filter(offer => offer.slug === requested) : offersFor(job);
  if (!available.length) offers.append(make('p', 'Sin ofertas de empleadores para el filtro seleccionado.'));
  for (const offer of available) offers.append(offerCard(offer));
  if (available.length) offers.querySelector('details').open = true;
  const sharing = make('section', '', 'content');
  sharing.innerHTML = finenJobShare(job);
  const action = make('a', 'Consultar por WhatsApp con FINEN', 'contact profile-contact');
  action.href = 'https://wa.me/522711299509?text=' + encodeURIComponent('Hola, FINEN. Me interesa el puesto de ' + job.title + (requested && available.length ? ' con ' + available[0].company : '') + '.');
  sharing.append(action);
  profile.append(heading, offers, section('Actividades del puesto', job.activities),
    section('Requisitos del puesto', job.requirements), section('Prestaciones y condiciones', job.benefits), sharing);
  if (scroll) profile.scrollIntoView({block:'start'});
}

function update(scroll = false) {
  showProfile(scroll);
  listPositions();
}

const allOffers = FINEN_CATALOG.flatMap(job => job.offers);
const stats = document.querySelector('#stats');
for (const [number,label] of [
  [allOffers.reduce((sum,offer) => sum + seats(offer),0),'plazas con cifra registrada'],
  ...['Estados Unidos','Europa','Canadá'].map(name => [allOffers.filter(offer => offerDestination(offer) === name).reduce((sum,offer) => sum + seats(offer),0),abbreviations[name] + ' · plazas registradas'])
]) {
  const item = make('div');
  item.append(make('strong', String(number)), make('span', label));
  stats.append(item);
}
const pending = allOffers.filter(offer => !seats(offer)).length;
if (pending) stats.after(make('p', pending + ' ofertas con número de plazas por confirmar.', 'pending-seats'));
search.addEventListener('input', listPositions);
experience.addEventListener('change', () => update());
window.addEventListener('hashchange', () => update(Boolean(currentJob())));
update(Boolean(currentJob()));
