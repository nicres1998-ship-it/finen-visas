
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
let destination = '';
let sector = '';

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
    (!destination || (offer.destination || 'Estados Unidos') === destination) &&
    (!experience.checked || offer.requirements === 'La orden indica que no se exige experiencia previa.'));
}

function renderChips(container, names, active, onSelect, counts) {
  container.replaceChildren();
  for (const name of ['', ...names]) {
    const label = name || 'Todos';
    const button = make('button', counts ? label + ' · ' + counts(name) : label, 'chip');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === active));
    button.onclick = () => {
      onSelect(name);
      update();
      [...container.children].find(item => item.getAttribute('aria-pressed') === 'true')?.focus();
    };
    container.append(button);
  }
}

function listPositions() {
  const query = finenJobSlug(search.value);
  const matching = FINEN_CATALOG.filter(job =>
    (!destination || job.countries.includes(destination) || offersFor(job).length > 0) &&
    (!experience.checked || offersFor(job).length > 0) &&
    (!query || finenJobSlug([job.title, job.desc, job.sector, ...offersFor(job).flatMap(offer => [offer.company, offer.city, offer.title])].join(' ')).includes(query)));
  const visible = matching.filter(job => !sector || sector === job.sector);
  renderChips(destinationBar, destinations, destination, value => { destination = value; });
  renderChips(sectorBar, sectors, sector, value => { sector = value; },
    name => matching.filter(job => !name || job.sector === name).length);
  const offerCount = visible.reduce((sum, job) => sum + offersFor(job).length, 0);
  count.textContent = visible.length + ' puestos · ' + offerCount + ' ofertas de empleadores' +
    (destination === 'Europa' && offerCount === 0 ? ' · Sin ofertas confirmadas para Europa en el catálogo.' : '');
  positions.replaceChildren();
  if (!visible.length) positions.append(make('p', 'No se encontraron puestos con estos filtros.'));
  for (const name of sectors) {
    const group = visible.filter(job => job.sector === name);
    if (!group.length) continue;
    const block = make('section', '', 'sector-group');
    const cards = make('div', '', 'cards');
    block.append(make('h2', name + ' · ' + group.length), cards);
    for (const job of group) {
      const link = make('a', '', 'position');
      link.href = '#' + job.slug;
      if (job === currentJob()) link.setAttribute('aria-current', 'true');
      const offers = offersFor(job);
      link.append(make('strong', job.title), make('p', job.desc));
      if (offers.length) {
        for (const offer of offers) {
          link.append(make('span', offer.company + ' · ' + offer.city + ' · ' + offer.pay + ' USD', 'price'));
        }
      } else {
        link.append(make('span', 'Perfil del puesto · Sin oferta de empleador confirmada'));
      }
      cards.append(link);
    }
    positions.append(block);
  }
}

function showProfile(scroll = false) {
  const job = currentJob();
  profile.hidden = !job;
  profile.replaceChildren();
  if (!job) return;
  const heading = make('div', '', 'profile-head');
  const close = make('a', 'Cerrar ficha', 'close-profile');
  close.href = '#';
  heading.append(close, make('p', job.sector, 'category'), make('h2', job.title), make('p', job.desc),
    make('p', job.countries.join(' · '), 'countries'));
  const offers = make('section', '', 'content');
  offers.append(make('h3', 'Ofertas asociadas'));
  const available = offersFor(job);
  if (!available.length) offers.append(make('p', 'Sin ofertas de empleadores para el filtro seleccionado.'));
  for (const offer of available) offers.append(offerCard(offer));
  if (available.length) offers.querySelector('details').open = true;
  const sharing = make('section', '', 'content');
  sharing.innerHTML = finenJobShare(job);
  const action = make('a', 'Consultar por WhatsApp con FINEN', 'contact profile-contact');
  action.href = 'https://wa.me/522711299509?text=' + encodeURIComponent('Hola, FINEN. Me interesa el puesto de ' + job.title + '.');
  sharing.append(action);
  profile.append(heading, offers, section('Actividades del puesto', job.activities),
    section('Requisitos del puesto', job.requirements), section('Prestaciones y condiciones', job.benefits), sharing);
  if (scroll) profile.scrollIntoView({block:'start'});
}

function update(scroll = false) {
  showProfile(scroll);
  listPositions();
}

for (const [number, label] of [[FINEN_CATALOG.length,'puestos'], [sectors.length,'sectores'],
  [FINEN_CATALOG.reduce((total, job) => total + job.offers.length, 0),'ofertas de EE. UU.']]) {
  const item = make('div');
  item.append(make('strong', String(number)), make('span', label));
  document.querySelector('#stats').append(item);
}
search.addEventListener('input', listPositions);
experience.addEventListener('change', () => update());
window.addEventListener('hashchange', () => update(Boolean(currentJob())));
update(Boolean(currentJob()));
