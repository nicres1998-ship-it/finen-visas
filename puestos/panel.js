const category = document.querySelector('#sector');
const search = document.querySelector('#search');
const positions = document.querySelector('#positions');
const profile = document.querySelector('#profile');
const count = document.querySelector('#count');
const sectors = [...new Set(FINEN_CATALOG.map(job => job.sector))];
const currentJob = () => FINEN_CATALOG.find(job => job.slug === location.hash.slice(1));

for (const name of sectors) category.add(new Option(name, name));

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

function listPositions() {
  const filter = finenJobSlug(search.value);
  const visible = FINEN_CATALOG.filter(job =>
    (!category.value || category.value === job.sector) &&
    (!filter || finenJobSlug([job.title, job.desc, job.sector].join(' ')).includes(filter)));
  count.textContent = visible.length + ' de ' + FINEN_CATALOG.length + ' puestos';
  positions.replaceChildren();
  for (const sector of sectors) {
    const group = visible.filter(job => job.sector === sector);
    if (!group.length) continue;
    const block = make('section');
    block.append(make('h2', sector));
    for (const job of group) {
      const link = make('a', job.title, 'position');
      link.href = '#' + job.slug;
      link.style.setProperty('--accent', job.color);
      if (job === currentJob()) link.setAttribute('aria-current', 'true');
      block.append(link);
    }
    positions.append(block);
  }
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

function showProfile(scroll) {
  const job = currentJob();
  if (!job) {
    profile.style.removeProperty('--accent');
    profile.replaceChildren(make('h2', 'Selecciona un puesto'), make('p', 'Consulta sus actividades, requisitos, destinos y ofertas de empleadores.'));
    listPositions();
    return;
  }
  profile.style.setProperty('--accent', job.color);
  const heading = make('div', '', 'profile-head');
  heading.append(make('span', job.sector, 'category'), make('h2', job.title), make('p', job.desc));
  const countries = make('p', job.countries.join(' · '), 'countries');
  heading.append(countries);
  const offers = make('section', '', 'content');
  offers.append(make('h3', 'Ofertas asociadas'));
  if (!job.offers.length) offers.append(make('p', 'Por ahora no hay una oferta de empleador asociada a este puesto.'));
  for (const offer of job.offers) offers.append(offerCard(offer));
  if (job.offers.length) offers.querySelector('details').open = true;
  const sharing = make('section', '', 'content');
  sharing.innerHTML = finenJobShare(job);
  const action = make('a', 'Consultar por WhatsApp con FINEN', 'contact profile-contact');
  const message = 'Hola, FINEN. Me interesa el puesto de ' + job.title + '.';
  action.href = 'https://wa.me/522711299509?text=' + encodeURIComponent(message);
  sharing.append(action);
  profile.replaceChildren(heading, offers, section('Actividades del puesto', job.activities),
    section('Requisitos del puesto', job.requirements), section('Prestaciones y condiciones', job.benefits), sharing);
  if (scroll && matchMedia('(max-width: 760px)').matches) profile.scrollIntoView({block:'start'});
  listPositions();
}
search.addEventListener('input', listPositions);
category.addEventListener('change', listPositions);
window.addEventListener('hashchange', () => showProfile(true));
showProfile(Boolean(currentJob()));
