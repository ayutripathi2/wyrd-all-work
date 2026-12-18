// All work, redesigned around three questions:
//   1. What is late or blocked right now?
//   2. What must move today (due today / tomorrow), and who owns it?
//   3. What is waiting on the client — nudge, don't work?
// Real data from data/ (untouched). Relative paths → works on GitHub Pages.

const STATUS = { todo: 'To do', in_progress: 'In progress', client_review: 'With client',
                 blocked: 'Blocked', done: 'Done' };
const PRIO = { urgent: 0, high: 1, normal: 2, low: 3 };
const GROUPS = [
  { key: 'late',   title: '🔴 Late & blocked',      why: 'This hurts today if you ignore it' },
  { key: 'soon',   title: '🟠 Due today / tomorrow', why: 'Must move now — owners shown on every row' },
  { key: 'client', title: '🟡 With the client',      why: 'Waiting on them — nudge, don’t work' },
  { key: 'later',  title: '⚪ Later',                why: 'Real work, but not today’s fire' },
  { key: 'done',   title: '✅ Done',                 why: 'Out of the way, one click if you need it' },
];
const PAGE = 12; // rows per group before "show more" (matters when overloaded)

let today, items = [], people = {}, clients = [];
let state = 'normal';           // normal | empty | overloaded
let focus = '';                 // '' | late | soon | client (answer-card filter)
const shown = {};               // group key -> rows currently shown
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const days = it => Math.round((new Date(it.due) - today) / 864e5);
function groupOf(it) {
  if (it.status === 'done') return 'done';
  if (it.status === 'blocked' || days(it) < 0) return 'late';
  if (it.status === 'client_review') return 'client';
  if (days(it) <= 1) return 'soon';
  return 'later';
}
function dueText(it) {
  const d = days(it);
  if (it.status === 'done') return ['done', ''];
  if (d < 0) return [`${-d}d late`, 'due-late'];
  if (d === 0) return ['Today', 'due-today'];
  if (d === 1) return ['Tomorrow', 'due-soon'];
  const date = new Date(it.due);
  const label = d <= 6
    ? date.toLocaleDateString('en-GB', { weekday: 'short' })
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return [`${label} · in ${d}d`, ''];
}
const byUrgency = (a, b) =>
  days(a) - days(b) || PRIO[a.priority] - PRIO[b.priority] || a.id.localeCompare(b.id);

function currentItems() {
  if (state === 'empty') return [];
  if (state === 'normal') return items;
  // Overloaded: 5x, generated from the real items so filters still mean something.
  return ['A', 'B', 'C', 'D', 'E'].flatMap(suffix =>
    items.map(it => suffix === 'A' ? it : { ...it, id: `${it.id}-${suffix}` }));
}
function filtered(list) {
  const q = $('#f-search').value.trim().toLowerCase();
  const client = $('#f-client').value, owner = $('#f-owner').value, status = $('#f-status').value;
  return list.filter(it =>
    (!focus || groupOf(it) === focus) &&
    (!client || it.client === client) &&
    (!owner || it.owners.includes(owner)) &&
    (!status || it.status === status) &&
    (!q || `${it.title} ${it.client} ${it.brand} ${it.type} ${it.id}`.toLowerCase().includes(q)));
}

function rowHtml(it) {
  const [due, dueClass] = dueText(it);
  const owners = it.owners.map(o =>
    `<span class="avatar" title="${esc(people[o]?.name || o)}${people[o] ? ' · ' + esc(people[o].role) : ''}">${esc(o)}</span>`).join('');
  const prio = (it.priority === 'urgent' || it.priority === 'high')
    ? `<span class="tag tag-${it.priority}">${it.priority}</span>` : '';
  return `<article class="row g-${groupOf(it)}">
    <div>
      <div class="row-title">${esc(it.title)}</div>
      <div class="row-meta">${esc(it.client)} · ${esc(it.brand)} · ${esc(it.type)} ·
        <span class="mono">${esc(it.id)}</span> · due ${esc(it.due)}</div>
    </div>
    <div class="row-side">
      ${prio}<span class="tag tag-${it.status}">${STATUS[it.status]}</span>
      <span class="owners">${owners}</span>
      <span class="due ${dueClass}">${due}</span>
    </div>
  </article>`;
}

function render() {
  const all = currentItems();
  const list = filtered(all);

  // Answer strip counts come from the full current dataset, not the filtered view,
  // so the three answers stay stable while you filter.
  const count = k => all.filter(it => groupOf(it) === k).length;
  $('#count-late').textContent = count('late');
  $('#count-soon').textContent = count('soon');
  $('#count-client').textContent = count('client');
  const late = all.filter(it => groupOf(it) === 'late');
  const worst = late.length ? Math.max(...late.map(it => -days(it))) : 0;
  const blocked = all.filter(it => it.status === 'blocked').length;
  $('#sub-late').textContent = late.length
    ? `${blocked} blocked · worst is ${worst}d late` : 'Nothing late. Breathe.';
  const dueToday = all.filter(it => groupOf(it) === 'soon' && days(it) === 0).length;
  $('#sub-soon').textContent = `${dueToday} due today · owners on every row`;
  $('#sub-client').textContent = count('client') ? 'Nudge, don’t work' : 'Nobody owes you a reply';

  const anyFilter = focus || $('#f-search').value || $('#f-client').value ||
                    $('#f-owner').value || $('#f-status').value;
  $('#f-clear').hidden = !anyFilter;
  $('#filter-count').textContent = anyFilter ? `Showing ${list.length} of ${all.length}` : `${all.length} jobs`;
  document.querySelectorAll('.answer').forEach(b =>
    b.classList.toggle('is-active', b.dataset.focus === focus));
  document.querySelectorAll('.client-link').forEach(b =>
    b.classList.toggle('is-active', b.dataset.client === $('#f-client').value && !!b.dataset.client));
  document.querySelectorAll('.state-switch button').forEach(b =>
    b.classList.toggle('is-active', b.dataset.state === state));

  const groupsEl = $('#groups'), emptyEl = $('#empty-slot');
  if (!list.length) {
    groupsEl.innerHTML = '';
    emptyEl.innerHTML = state === 'empty'
      ? `<div class="empty"><p class="big">No work at all. Suspicious. 🎉</p>
         <p>This is the empty state: the data came back with zero jobs. Nothing is late,
            nothing is blocked, nobody is waiting. Enjoy it while it lasts.</p>
         <button class="btn" data-reset-state>Back to normal data</button></div>`
      : `<div class="empty"><p class="big">Nothing matches those filters</p>
         <p>The work exists — your filters are hiding it. Clear them to see everything again.</p>
         <button class="btn" data-clear-filters>Clear filters</button></div>`;
    return;
  }
  emptyEl.innerHTML = '';

  groupsEl.innerHTML = GROUPS.map(g => {
    const rows = list.filter(it => groupOf(it) === g.key).sort(byUrgency);
    if (!rows.length) return '';
    // Cap rows only when overloaded — in normal state nothing urgent hides.
    const limit = state === 'overloaded' ? (shown[g.key] || PAGE) : Infinity;
    const visible = rows.slice(0, limit);
    const more = rows.length > limit
      ? `<button class="btn btn-ghost show-more" data-more="${g.key}">
           Show more — ${rows.length - limit} still hidden</button>` : '';
    const body = `<div class="rows">${visible.map(rowHtml).join('')}</div>${more}`;
    const head = `<div class="group-head"><h2>${g.title}</h2>
      <span class="g-count">${rows.length}</span><span class="g-why">${g.why}</span></div>`;
    // Done is collapsed by default: finished work should never compete with live work.
    return g.key === 'done' && !focus && !$('#f-status').value
      ? `<details class="group done-group"><summary>${head}</summary>${body}</details>`
      : `<section class="group">${head}${body}</section>`;
  }).join('');

  syncHash();
}

function syncHash() {
  const p = new URLSearchParams();
  if (state !== 'normal') p.set('state', state);
  if (focus) p.set('focus', focus);
  if ($('#f-client').value) p.set('client', $('#f-client').value);
  if ($('#f-owner').value) p.set('owner', $('#f-owner').value);
  if ($('#f-status').value) p.set('status', $('#f-status').value);
  if ($('#f-search').value) p.set('q', $('#f-search').value);
  history.replaceState(null, '', p.size ? `#${p}` : location.pathname);
}
function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (['empty', 'overloaded'].includes(p.get('state'))) state = p.get('state');
  if (['late', 'soon', 'client'].includes(p.get('focus'))) focus = p.get('focus');
  $('#f-client').value = p.get('client') || '';
  $('#f-owner').value = p.get('owner') || '';
  $('#f-status').value = p.get('status') || '';
  $('#f-search').value = p.get('q') || '';
}
function clearFilters() {
  focus = '';
  ['#f-search', '#f-client', '#f-owner', '#f-status'].forEach(s => $(s).value = '');
  Object.keys(shown).forEach(k => delete shown[k]);
  render();
}

async function init() {
  const [work, pc] = await Promise.all([
    fetch('data/work-items.json').then(r => r.json()),
    fetch('data/people-and-clients.json').then(r => r.json()),
  ]);
  today = new Date(work.today + 'T00:00:00');
  items = work.items;
  people = Object.fromEntries(pc.people.map(p => [p.initials, p]));
  clients = pc.clients.map(c => c.name);

  $('#today-label').textContent =
    today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#subtitle').textContent =
    `${items.length} jobs across ${clients.length} clients. The old screen showed all of them ` +
    `at the same volume. This one answers three questions first.`;

  $('#f-client').innerHTML = '<option value="">All clients</option>' +
    clients.map(c => `<option>${esc(c)}</option>`).join('');
  $('#f-owner').innerHTML = '<option value="">Everyone</option>' +
    pc.people.map(p => `<option value="${p.initials}">${esc(p.name)} (${p.initials})</option>`).join('');
  $('#client-links').innerHTML = clients.map(c => {
    const mine = items.filter(it => it.client === c);
    const late = mine.filter(it => groupOf(it) === 'late').length;
    return `<button type="button" class="client-link" data-client="${esc(c)}">${esc(c)}
      ${late ? `<span class="late-dot" title="${late} late or blocked">● ${late}</span>` : ''}
      <span class="count">${mine.length}</span></button>`;
  }).join('');

  readHash();
  render();
}

// Events
document.querySelectorAll('.answer').forEach(b => b.addEventListener('click', () => {
  focus = focus === b.dataset.focus ? '' : b.dataset.focus; // click again to unfocus
  render();
  $('#groups').scrollIntoView({ behavior: 'smooth', block: 'start' });
}));
document.querySelectorAll('.state-switch button').forEach(b => b.addEventListener('click', () => {
  state = b.dataset.state;
  Object.keys(shown).forEach(k => delete shown[k]);
  render();
}));
['#f-search', '#f-client', '#f-owner', '#f-status'].forEach(s =>
  $(s).addEventListener('input', render));
$('#f-clear').addEventListener('click', clearFilters);
document.addEventListener('click', e => {
  const link = e.target.closest('.client-link');
  if (link) {
    $('#f-client').value = $('#f-client').value === link.dataset.client ? '' : link.dataset.client;
    render();
  }
  const more = e.target.closest('[data-more]');
  if (more) { shown[more.dataset.more] = (shown[more.dataset.more] || PAGE) + 24; render(); }
  if (e.target.closest('[data-clear-filters]')) clearFilters();
  if (e.target.closest('[data-reset-state]')) { state = 'normal'; render(); }
});

// Theme (remembered, same key as Part 2 so the two parts feel like one product)
const themeBtn = $('#theme-toggle');
function paintTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeBtn.textContent = dark ? '☀️ Light' : '🌙 Dark';
  themeBtn.setAttribute('aria-pressed', String(dark));
}
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('wyrd-theme', next); } catch (e) {}
  paintTheme();
});
paintTheme();

init().catch(err => {
  $('#subtitle').textContent =
    'Could not load data/ — serve this folder over HTTP (python3 -m http.server), not file://.';
  console.error(err);
});
