const $ = id => document.getElementById(id);
const menu = document.querySelector('.menu');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  $('navigation').classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
$('navigation').onclick = () => toggleMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('navigation').classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
$('print')?.addEventListener('click', () => window.print());
document.querySelector('.layers')?.addEventListener('click', event => {
  const button = event.currentTarget;
  const stacked = button.parentElement.classList.toggle('stacked');
  button.setAttribute('aria-label', stacked ? 'Separate layers' : 'Stack layers');
  button.querySelector('span').textContent = stacked ? 'Separate layers' : 'Stack layers';
});

function node(name, text) {
  const el = document.createElement(name);
  el.textContent = text;
  return el;
}
const viewer = $('viewer');
let active, opener;
function zoom(on) {
  $('stage').classList.toggle('zoomed', on);
  $('stage').scrollTo(0, 0);
  $('zoom').setAttribute('aria-pressed', on);
  $('zoom').textContent = on ? 'Fit to screen' : 'Zoom to full size';
}
function variant() {
  const image = active.images[$('variant').selectedIndex];
  $('export').src = image.src;
  $('export').alt = active.title + ' — ' + image.label;
  zoom(false);
}
function show(item, button) {
  active = item;
  opener = button;
  $('viewer-title').textContent = item.title;
  $('caption').textContent = item.caption;
  $('source').hidden = item.source.startsWith('#');
  $('source').href = item.source;
  $('variant').replaceChildren(...item.images.map(im => node('option', im.label)));
  variant();
  viewer.showModal();
  viewer.scrollTop = 0;
  $('close').focus();
}
$('variant').onchange = variant;
$('zoom').onclick = () => zoom(!$('stage').classList.contains('zoomed'));
$('close').onclick = () => viewer.close();
viewer.onclose = () => opener?.focus({preventScroll:true});
viewer.onclick = event => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) viewer.close();
};

function gallery(items) {
  const filters = $('filters');
  function render(category) {
    for (const button of filters.children) {
      button.setAttribute('aria-pressed', button.textContent === category);
    }
    const results = items.filter(item => category === 'All' || item.category === category);
    $('collections').replaceChildren(...results.map(item => {
      const button = node('button', '');
      const img = new Image();
      img.alt = '';
      img.loading = 'lazy';
      img.src = '/assets/previews/' + item.id + '.webp';
      const count = item.images.length;
      button.append(img, node('small', count + (count === 1 ? ' image' : ' images')),
        node('strong', item.title));
      button.onclick = () => show(item, button);
      return button;
    }));
  }
  for (const category of new Set(['All', ...items.map(item => item.category)])) {
    const button = node('button', category);
    button.onclick = () => render(category);
    filters.append(button);
  }
  render('All');
}

if ($('maps')) {
  const studies = [...document.querySelectorAll('[data-study]')];
  const ids = studies.map(button => button.dataset.study);
  let module, selection, revision = 0;
  async function select(id) {
    const request = ++revision;
    selection = id;
    for (const button of studies) button.setAttribute('aria-pressed', button.dataset.study === id);
    $('explorer').hidden = !id;
    if (!id) return;
    $('info').textContent = 'Loading study…';
    try {
      module ??= await import('./maps.js');
      if (revision === request) await module.display(id);
    } catch (err) {
      if (revision !== request) return;
      console.error(err);
      $('info').textContent = 'Study unavailable. Retry the study or browse the map gallery below.';
    }
  }
  function followLink() {
    const id = location.hash.slice(1);
    if (ids.includes(id) || ['web-map','lagos-interactive'].includes(id)) {
      select(id === 'web-map' ? 'housing' : id === 'lagos-interactive' ? 'lagos' : id);
      $('maps').scrollIntoView();
    }
    if (id === 'lagos-case') $('projects').scrollIntoView();
  }
  for (const button of studies) button.onclick = () => {
    history.replaceState(null, '', '#' + button.dataset.study);
    select(button.dataset.study);
  };
  $('collapse').onclick = () => {
    history.replaceState(null, '', '#maps');
    studies.find(button => button.dataset.study === selection)?.focus();
    select(null);
  };
  window.addEventListener('hashchange', followLink);
  // A repeated fragment does not trigger hashchange.
  document.querySelector('a[href="#housing"]').addEventListener('click', event => {
    if (location.hash === '#housing' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      $('maps').scrollIntoView();
    }
  });
  followLink();
}

if ($('collections') || document.querySelector('[data-gallery]')) {
  try {
    const items = await fetch('/assets/data/gallery.json').then(r => r.json());
    if ($('collections')) gallery(items);
    for (const button of document.querySelectorAll('[data-gallery]')) {
      button.onclick = () => show(items.find(item => item.id === button.dataset.gallery), button);
    }
  } catch {
    if ($('collections')) $('collections').textContent = 'Gallery unavailable. Reload to try again.';
    for (const button of document.querySelectorAll('[data-gallery]')) button.hidden = true;
  }
}
