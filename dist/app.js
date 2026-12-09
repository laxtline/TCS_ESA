'use strict';

const documents = window.NQT_LIBRARY;
const collections = Object.fromEntries(documents.map(doc => [doc.id, doc]));
const categories = {
  papers: { title: 'Question Papers', icon: '▤', description: 'Practice full-length papers by section.' },
  coding: { title: 'Coding Practice', icon: '‹/›', description: 'Solve programming PYQs and build your DSA skills.' },
  aptitude: { title: 'Aptitude & CS', icon: '⊞', description: 'Review reasoning, maths, verbal skills, and CS basics.' },
  interview: { title: 'HR Interview', icon: '◌', description: 'Rehearse common questions with sample answers.' },
};
const questions = new Map();
for (const doc of documents) {
  for (const block of doc.blocks) {
    if (block.type === 'question') questions.set(block.id, { doc, block });
  }
}

function readList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return new Set(Array.isArray(list) ? list.filter(id => questions.has(id)) : []);
  } catch {
    return new Set();
  }
}

const saved = readList('nqt-saved');
const practiced = readList('nqt-practiced');
const search = document.querySelector('#search-input');
const view = document.querySelector('#view');
const notice = document.querySelector('#notice');
const pageSize = 14;
let page = 1;
let activeSection = '';
let route = [];

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function entries(doc) {
  return doc.blocks.filter(block => block.type === 'question');
}

function heading(title, description = '', eyebrow = '') {
  return '<header class="page-head">' +
    (eyebrow ? '<p class="eyebrow">' + escapeHTML(eyebrow) + '</p>' : '') +
    '<h1>' + escapeHTML(title) + '</h1>' +
    (description ? '<p>' + escapeHTML(description) + '</p>' : '') +
    '</header>';
}

function record(href, title, subtitle, label) {
  return '<a class="record" href="' + escapeHTML(href) + '"><span><strong>' +
    escapeHTML(title) + '</strong><small>' + escapeHTML(subtitle) +
    '</small></span><span class="record-label">' + escapeHTML(label) + '</span></a>';
}

function collectionRecord(doc) {
  const count = entries(doc).length;
  const sections = new Set(entries(doc).map(block => block.section).filter(Boolean)).size;
  const summary = count + ' questions' + (sections ? ' · ' + sections + ' sections' : '');
  return record('#document/' + doc.id, doc.title, summary, 'Open collection');
}

function questionRecord({ doc, block }) {
  return record('#document/' + doc.id + '/' + block.id, block.title,
    [doc.title, block.section].filter(Boolean).join(' · '), 'Open question');
}

function home() {
  const tracks = Object.entries(categories).map(([id, category]) => {
    const docs = documents.filter(doc => doc.category === id);
    const label = id === 'papers' ? docs.length + ' papers' :
      docs.reduce((sum, doc) => sum + entries(doc).length, 0) + ' questions';
    return '<a href="#' + id + '" class="track ' + id + '"><span class="track-icon" aria-hidden="true">' +
      escapeHTML(category.icon) + '</span><h3>' + escapeHTML(category.title) + '</h3><p>' +
      escapeHTML(category.description) + '</p><span class="track-meta">' + label + '</span></a>';
  }).join('');

  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow">TCS NQT PREPARATION</p>
      <h1 id="hero-title">Prepare for TCS NQT <span>one question at a time.</span></h1>
      <p>Work through previous-year questions, coding problems, and interview prompts at your own pace.</p>
      <a class="button light" href="#papers">Start with question papers</a>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="orbit"></div><div class="orbit inner"></div>
      <div class="study-sheet back"></div>
      <div class="study-sheet front">
        <span class="sheet-header"></span>
        <span class="sheet-line"><i>✓</i><b></b></span>
        <span class="sheet-line"><i>✓</i><b></b></span>
        <span class="sheet-line"><i></i><b></b></span>
      </div>
      <span class="art-tile code">‹/›</span><span class="art-tile star">✦</span><span class="art-spark">✧</span>
    </div>
  </section>
  <section aria-labelledby="tracks-title">
    <header class="section-head"><div><h2 id="tracks-title">Pick a study track</h2><p>Choose the section you want to work on today.</p></div></header>
    <div class="track-grid">${tracks}</div>
  </section>
  <section aria-labelledby="featured-title">
    <header class="section-head"><div><h2 id="featured-title">Jump into practice</h2></div></header>
    <div class="record-list">${collectionRecord(collections['morning-2024'])}${collectionRecord(collections.verified)}</div>
  </section>`;
}

function browse(category) {
  const track = categories[category];
  return heading(track.title, track.description) + '<div class="record-list">' +
    documents.filter(doc => doc.category === category).map(collectionRecord).join('') + '</div>';
}

function searchPage(query) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = haystack => terms.every(term => haystack.toLowerCase().includes(term));
  const docs = documents.filter(doc => matches(doc.title));
  const results = [...questions.values()].filter(({ doc, block }) =>
    matches([block.title, block.section, block.text, doc.title].join(' ')));
  const plural = results.length === 1 ? 'question' : 'questions';
  return heading('Search results', results.length + ' ' + plural + ' for “' + query + '”') +
    (docs.length ? '<h2 class="section-divider">Collections</h2><div class="record-list">' + docs.map(collectionRecord).join('') + '</div>' : '') +
    (results.length ? '<h2 class="section-divider">Questions</h2><div class="record-list">' +
      pageSlice(results).map(questionRecord).join('') + '</div>' + pagination(results.length) :
      '<p class="empty">Try a shorter search or a topic such as arrays, probability, or verbal ability.</p>');
}

function pageSlice(list) {
  page = Math.max(1, Math.min(page, Math.ceil(list.length / pageSize)));
  return list.slice((page - 1) * pageSize, page * pageSize);
}

function pagination(count) {
  const pages = Math.ceil(count / pageSize);
  if (pages <= 1) return '';
  return '<nav class="pagination" aria-label="Pages">' +
    '<button type="button" class="button outline" data-page="' + (page - 1) + '"' + (page === 1 ? ' disabled' : '') + '>Previous</button>' +
    '<span>Page ' + page + ' of ' + pages + '</span>' +
    '<button type="button" class="button outline" data-page="' + (page + 1) + '"' + (page === pages ? ' disabled' : '') + '>Next</button></nav>';
}

function questionCard(block, target) {
  return '<article id="' + block.id + '" class="question' + (target ? ' is-target' : '') + '" tabindex="-1">' +
    (block.section ? '<p class="section-name">' + escapeHTML(block.section) + '</p>' : '') +
    '<h3>' + escapeHTML(block.heading) + '</h3><div class="markdown">' + block.html + '</div>' +
    '<div class="question-actions">' + toggleButton('saved', block.id) + toggleButton('practiced', block.id) + '</div></article>';
}

function toggleButton(action, id) {
  const pressed = (action === 'saved' ? saved : practiced).has(id);
  const label = action === 'saved' ? (pressed ? 'Saved' : 'Save question') : (pressed ? 'Practiced' : 'Mark as practiced');
  return '<button type="button" class="button outline" data-action="' + action + '" data-id="' + id +
    '" aria-pressed="' + pressed + '">' + label + '</button>';
}

function reader(doc, targetId) {
  const all = entries(doc);
  const sections = [...new Set(all.map(block => block.section).filter(Boolean))];
  const selection = doc.blocks.filter(block => block.type === 'question' &&
    (!activeSection || block.section === activeSection));
  const visible = pageSlice(selection);
  const staticBlocks = doc.blocks.filter(block => block.type !== 'question' && (!activeSection || block.section === activeSection));
  const sectionFilter = sections.length ? '<label for="section-filter">Section</label><select id="section-filter">' +
    '<option value="">All sections</option>' + sections.map(section => '<option' + (section === activeSection ? ' selected' : '') +
      '>' + escapeHTML(section) + '</option>').join('') + '</select>' : '';
  const visibleSections = new Set(visible.map(block => block.section));
  const introduction = staticBlocks.filter(block => block.type !== 'section' && block.html)
    .map(block => '<div class="question markdown">' + block.html + '</div>').join('');
  const sectionNotes = new Map(staticBlocks.filter(block => block.type === 'section').map(block => [block.section, block.html]));
  const category = categories[doc.category];
  let lastSection = null;
  const cards = visible.map(block => {
    const showNotes = lastSection !== block.section && sectionNotes.get(block.section);
    lastSection = block.section;
    return (showNotes ? '<div class="question markdown">' + showNotes + '</div>' : '') + questionCard(block, block.id === targetId);
  }).join('');
  const extraSections = [...sectionNotes].filter(([section, html]) =>
    html && !visibleSections.has(section) && !all.some(block => block.section === section))
    .map(([section, html]) => '<div class="question"><h2 class="section-divider">' + escapeHTML(section) +
      '</h2><div class="markdown">' + html + '</div></div>').join('');
  return '<a class="back" href="#' + (category ? doc.category : 'home') + '">' + (category ? 'All ' + escapeHTML(category.title.toLowerCase()) : 'Study overview') + '</a>' +
    '<div class="reader-head">' + heading(doc.title, '', category?.title || 'Source information') +
    '<p><a class="back" href="' + escapeHTML(doc.source) + '" target="_blank" rel="noopener">View original on GitHub</a></p></div>' +
    (all.length ? '<div class="reader-toolbar">' + sectionFilter + '<small>' + selection.length + ' questions</small></div>' : '') +
    (page === 1 ? introduction : '') + cards + (page === 1 ? extraSections : '') + pagination(selection.length);
}

function savedPage() {
  const results = [...saved].map(id => questions.get(id));
  return heading('Saved Questions', 'Revisit the questions you save while practicing.') +
    (results.length ? '<div class="record-list">' + pageSlice(results).map(questionRecord).join('') + '</div>' + pagination(results.length) :
      '<p class="empty">Your saved list is empty. Open any question and choose “Save question” to add it here.</p>');
}

function aboutPage() {
  return heading('About Me') +
    '<div class="record-list">' +
    record('https://github.com/laxtline', 'LAXT-LINE on GitHub', '@laxtline', 'View profile') +
    record('https://nqt-study-hub.suryakant-pr-0124.chatgpt.site/', 'NQT Study Hub', 'Live website', 'Open site') +
    '</div><h2 class="section-divider">Contributions</h2><div class="record-list">' +
    record('https://github.com/laxtline/TCS_ESA', 'TCS_ESA', 'laxtline/TCS_ESA', 'View on GitHub') +
    '</div>';
}

function updateSidebar() {
  const count = document.querySelector('#saved-count');
  count.textContent = saved.size;
  count.hidden = saved.size === 0;
  document.querySelector('#sidebar-progress').textContent = practiced.size +
    (practiced.size === 1 ? ' question practiced' : ' questions practiced');
}

function render() {
  const [kind, id, targetId] = route;
  const doc = kind === 'document' && Object.hasOwn(collections, id) ? collections[id] : null;
  let markup;
  if (doc) markup = reader(doc, targetId);
  else if (kind === 'search' && id) markup = searchPage(id);
  else if (kind === 'saved') markup = savedPage();
  else if (kind === 'about') markup = aboutPage();
  else if (Object.hasOwn(categories, kind)) markup = browse(kind);
  else markup = home();
  view.innerHTML = markup;
  const active = doc?.category || kind || 'home';
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const title = view.querySelector('h1')?.textContent;
  document.title = (view.querySelector('.hero') ? 'TCS NQT Practice' : title) + ' | NQT Study Hub';
  updateSidebar();
}

function readRoute() {
  const parts = location.hash.slice(1).split('/');
  try {
    return parts.map(decodeURIComponent);
  } catch {
    return ['home'];
  }
}

function navigate() {
  if (location.hash === '#main') return;
  route = readRoute();
  const [kind, id, target] = route;
  activeSection = '';
  page = 1;
  if (kind === 'document' && Object.hasOwn(collections, id) && target) {
    const index = entries(collections[id]).findIndex(block => block.id === target);
    if (index >= 0) page = Math.floor(index / pageSize) + 1;
  }
  search.value = kind === 'search' ? id || '' : '';
  render();
  if (target && questions.has(target)) {
    const selected = document.getElementById(target);
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({ block: 'start' });
  } else {
    window.scrollTo(0, 0);
  }
}

document.querySelector('#search-form').addEventListener('submit', event => {
  event.preventDefault();
  const query = search.value.trim();
  location.hash = query ? 'search/' + encodeURIComponent(query) : 'home';
});

search.addEventListener('search', () => {
  if (!search.value && route[0] === 'search') location.hash = 'home';
});

document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.altKey && !event.metaKey &&
      !event.target.closest('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    search.focus();
  }
});

view.addEventListener('change', event => {
  if (event.target.id !== 'section-filter') return;
  activeSection = event.target.value;
  page = 1;
  render();
  document.querySelector('#section-filter')?.focus();
});

view.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.page) {
    page = Number(button.dataset.page);
    render();
    view.querySelector('h1')?.setAttribute('tabindex', '-1');
    view.querySelector('h1')?.focus();
    view.scrollIntoView();
    return;
  }
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (!questions.has(id) || !['saved', 'practiced'].includes(action)) return;
  const list = action === 'saved' ? saved : practiced;
  if (list.has(id)) list.delete(id);
  else list.add(id);
  let persisted = true;
  try {
    localStorage.setItem('nqt-' + action, JSON.stringify([...list]));
  } catch {
    persisted = false;
  }
  button.outerHTML = toggleButton(action, id);
  document.querySelector('[data-id="' + id + '"][data-action="' + action + '"]')?.focus();
  notice.textContent = persisted ? (list.has(id) ? 'Question ' + action + '.' : 'Question removed from ' + action + '.') :
    'Your change is saved for this visit.';
  updateSidebar();
});

window.addEventListener('hashchange', navigate);
navigate();
