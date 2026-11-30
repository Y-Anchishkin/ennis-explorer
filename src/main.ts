import './style.css';
import { registerSW } from 'virtual:pwa-register';

import historyData from './content/history.json';
import developmentsData from './content/developments.json';
import safetyData from './content/safety.json';
import servicesData from './content/services.json';
import newcomersData from './content/newcomers.json';
import wordsData from './content/words.json';
import type { Development, DevStatus, Guide, SafetyContent, ServicesContent, Source, Story, Word, WordsContent } from './types';
import { esc, findWord, plain, richText } from './text';
import { load, save } from './storage';
import { canSpeak, speak, stopSpeaking } from './speech';
import { LAYERS, backToCentre, focusOn, initMap, isLayerOn, locateMe, refreshSize, setLayer, type LayerId } from './map';

const history = historyData as Story[];
const developments = developmentsData as Development[];
const safety = safetyData as SafetyContent;
const services = servicesData as ServicesContent;
const guides = newcomersData as Guide[];
const words = wordsData as WordsContent;

registerSW({ immediate: true });

// ---------- Settings that the phone remembers ----------
let showUk = load('showUk', true);
let bigText = load('bigText', false);
let savedWords = new Set<string>(load<string[]>('savedWords', []));

function applySettings() {
  document.body.classList.toggle('show-uk', showUk);
  document.body.classList.toggle('big-text', bigText);
  $('#btn-uk').setAttribute('aria-pressed', String(showUk));
  $('#btn-text').setAttribute('aria-pressed', String(bigText));
}

// ---------- Small helpers ----------
function $<T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error('Missing element ' + sel);
  return el;
}

const uk = (s?: string) => (s ? `<div class="uk-hint" lang="uk">${esc(s)}</div>` : '');
const tel = (phone: string) => `<a class="tel" href="tel:${phone.replace(/\s/g, '')}">📞 ${esc(phone)}</a>`;
const listenBtn = (text: string, label = 'Listen') =>
  canSpeak ? `<button type="button" class="btn btn-ghost" data-say="${esc(plain(text))}">🔊 ${label}</button>` : '';

function sourcesHtml(list: Source[], checked = '28 November 2026'): string {
  return `<details class="sources"><summary>Where is this from? <span class="uk-hint-inline" lang="uk">Джерела</span></summary>
    <ul>${list.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join('')}</ul>
    <p class="small">Information checked on ${esc(checked)}. Things can change — check the links.</p></details>`;
}

// ---------- Tabs ----------
type Tab = 'map' | 'history' | 'changes' | 'safety' | 'new' | 'words';
const TABS: { id: Tab; icon: string; label: string; labelUk: string }[] = [
  { id: 'map', icon: '🗺️', label: 'Map', labelUk: 'Мапа' },
  { id: 'history', icon: '🏛️', label: 'History', labelUk: 'Історія' },
  { id: 'changes', icon: '🏗️', label: 'Changes', labelUk: 'Зміни' },
  { id: 'safety', icon: '🆘', label: 'Safety', labelUk: 'Безпека' },
  { id: 'new', icon: '🏠', label: 'New here', labelUk: 'Новим' },
  { id: 'words', icon: '📖', label: 'Words', labelUk: 'Слова' },
];

let currentTab: Tab = 'map';

function showTab(tab: Tab) {
  stopSpeaking();
  currentTab = tab;
  for (const t of TABS) {
    $(`#tab-${t.id}`).hidden = t.id !== tab;
    $(`[data-tab="${t.id}"]`).setAttribute('aria-current', t.id === tab ? 'page' : 'false');
  }
  if (tab === 'map') {
    initMap($('#map'));
    requestAnimationFrame(refreshSize);
    requestAnimationFrame(updateChipsMore);
  } else {
    window.scrollTo(0, 0);
  }
  if (location.hash !== '#' + tab) history_replace(tab);
}
function history_replace(tab: Tab) {
  window.history.replaceState(null, '', '#' + tab);
}

// ---------- The sheet (pop-up panel from the bottom) ----------
const sheet = () => $('#sheet');
const sheetPanel = () => $('.sheet');
let lastFocus: HTMLElement | null = null;
// The element the person tapped last (set by the click handler). Used to return focus after "Back".
let opener: HTMLElement | null = null;
// When a word opens from inside a story, we remember the story, so "Back" can return to it:
// its HTML, where it was scrolled to (I2) and which word was tapped (B3).
const sheetStack: { html: string; scrollTop: number; focusIndex: number }[] = [];
// true while the open sheet has its own entry in the browser history (I1: phone Back closes it)
let sheetInHistory = false;

// B2: while the sheet is open, the page behind it can't be focused or tapped
const BEHIND_SHEET = ['.skip', '.topbar', '#offline', 'main', '#nav'];
function setPageInert(inert: boolean) {
  for (const sel of BEHIND_SHEET) document.querySelector<HTMLElement>(sel)?.toggleAttribute('inert', inert);
}

function openSheet(html: string, keepPrevious = false, addHistoryEntry = true) {
  const body = $('#sheet-body');
  if (keepPrevious && !sheet().hidden) {
    const all = [...body.querySelectorAll('*')];
    sheetStack.push({ html: body.innerHTML, scrollTop: sheetPanel().scrollTop, focusIndex: opener ? all.indexOf(opener) : -1 });
    html = `<button type="button" class="btn btn-ghost btn-small back-btn" id="sheet-back">‹ Back <span class="uk-hint-inline" lang="uk">Назад</span></button>` + html;
  } else {
    if (sheet().hidden) {
      lastFocus = document.activeElement as HTMLElement | null;
      // Browsers skip history entries added before the person tapped anything (the welcome),
      // so Back would leave the app. Only add one after a tap.
      if (addHistoryEntry) {
        window.history.pushState({ sheet: true }, '');
        sheetInHistory = true;
      }
    }
    sheetStack.length = 0;
  }
  body.innerHTML = html;
  sheet().hidden = false;
  sheetPanel().scrollTop = 0;
  document.body.classList.add('sheet-open');
  setPageInert(true);
  $('#sheet-close').focus();
}
function sheetBack() {
  const prev = sheetStack.pop();
  if (prev === undefined) return closeSheet();
  const body = $('#sheet-body');
  body.innerHTML = prev.html;
  sheetPanel().scrollTop = prev.scrollTop;
  const target = body.querySelectorAll<HTMLElement>('*')[prev.focusIndex];
  (target ?? $('#sheet-close')).focus({ preventScroll: true });
}
/** keepHistoryEntry: used when we leave the sheet to go to another tab ("Show on map"). */
function closeSheet(opts: { fromHistory?: boolean; keepHistoryEntry?: boolean } = {}) {
  if (sheet().hidden) return;
  stopSpeaking();
  sheetStack.length = 0;
  sheet().hidden = true;
  document.body.classList.remove('sheet-open');
  setPageInert(false);
  if (sheetInHistory && !opts.fromHistory && !opts.keepHistoryEntry) window.history.back();
  sheetInHistory = false;
  // B3: return focus to what opened the sheet; if that is gone or hidden, to the current tab button
  const back = lastFocus && lastFocus !== document.body && lastFocus.isConnected && lastFocus.getClientRects().length ? lastFocus : null;
  (back ?? $(`[data-tab="${currentTab}"]`)).focus();
}

// I1: the phone's Back button closes the sheet instead of leaving the app
window.addEventListener('popstate', () => {
  if (!sheet().hidden) return closeSheet({ fromHistory: true });
  const fromHash = location.hash.slice(1) as Tab;
  if (TABS.some((t) => t.id === fromHash) && fromHash !== currentTab) showTab(fromHash);
});

// B2: keep keyboard focus inside the open sheet (Tab after the last control goes back to the first)
function trapFocus(e: KeyboardEvent) {
  const items = [...$('.sheet').querySelectorAll<HTMLElement>('button, a[href], summary, [tabindex]:not([tabindex="-1"])')].filter(
    (el) => (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length > 0),
  );
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (e.shiftKey && (active === first || !$('.sheet').contains(active))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || !$('.sheet').contains(active))) {
    e.preventDefault();
    first.focus();
  }
}

const STATUS: Record<DevStatus, { label: string; uk: string; icon: string }> = {
  done: { label: 'Finished', uk: 'Завершено', icon: '✅' },
  'in-progress': { label: 'Work going on', uk: 'Триває', icon: '🚧' },
  planned: { label: 'Planned', uk: 'Заплановано', icon: '🕓' },
  cancelled: { label: 'Stopped', uk: 'Скасовано', icon: '✖️' },
};

function storyHtml(s: Story, kind: 'history' | 'dev' | 'help' | 'note', layer: LayerId): string {
  const d = kind === 'dev' ? (s as Development) : undefined;
  const fullText = s.easy + (s.more ? ' ' + s.more : '');
  const h = s as Partial<{ address: string; phone: string; hours: string; date: string }>;
  return `
    <h2 id="sheet-title">${esc(s.title)}</h2>
    ${uk(s.titleUk)}
    ${d ? `<p class="badge badge-${d.status}">${STATUS[d.status].icon} ${STATUS[d.status].label} <span class="uk-hint-inline" lang="uk">${STATUS[d.status].uk}</span> · ${esc(d.when)}</p>` : ''}
    ${h.date ? `<p class="badge badge-note">⚠️ ${esc(h.date)}</p>` : ''}
    <div class="actions">${listenBtn(fullText)}</div>
    <p class="story">${richText(s.easy)}</p>
    ${
      s.more
        ? `<button type="button" class="btn btn-ghost" data-more aria-expanded="false">📖 Read more <span class="uk-hint-inline" lang="uk">Детальніше</span></button>
           <p class="story more" hidden>${richText(s.more)}</p>`
        : ''
    }
    ${s.visit ? `<div class="visit"><strong>Visit</strong><p>${richText(s.visit)}</p></div>` : ''}
    ${h.address ? `<div class="visit"><p>📍 ${esc(h.address)}</p>${h.hours ? `<p>🕘 ${esc(h.hours)}</p>` : ''}${h.phone ? `<p>${tel(h.phone)}</p>` : ''}</div>` : ''}
    ${s.lat !== undefined ? `<button type="button" class="btn" data-show-map="${kind}" data-id="${esc(s.id)}" data-layer="${layer}">🗺️ Show on map</button>` : ''}
    ${s.approx ? '<p class="small">📍 The pin shows the area, not the exact building.</p>' : ''}
    ${sourcesHtml(s.sources)}
    <p class="small tip">Tip: tap a <span class="word-sample">green word</span> to see what it means.</p>`;
}

function openStory(kind: 'history' | 'dev' | 'help' | 'note', id: string) {
  const list: Record<typeof kind, Story[]> = {
    history,
    dev: developments,
    help: safety.helpPlaces,
    note: safety.notes,
  };
  const layers: Record<typeof kind, LayerId> = { history: 'history', dev: 'changes', help: 'help', note: 'notes' };
  const s = list[kind].find((x) => x.id === id);
  if (s) openSheet(storyHtml(s, kind, layers[kind]));
}

function wordHtml(w: Word): string {
  const saved = savedWords.has(w.en);
  return `
    <h2 id="sheet-title" class="word-title">${esc(w.en)}</h2>
    <div class="actions">${canSpeak ? `<button type="button" class="btn btn-ghost" data-say="${esc(w.en)}" data-slow>🔊 Listen</button>` : ''}
      <button type="button" class="btn ${saved ? 'btn-saved' : 'btn-ghost'}" data-save-word="${esc(w.en)}" aria-pressed="${saved}">${saved ? '⭐ Saved' : '☆ Save word'}</button></div>
    <p class="meaning">${esc(w.simple)}</p>
    <p class="uk-big" lang="uk">🇺🇦 ${esc(w.uk)}</p>
    ${w.example ? `<p class="example">“${esc(w.example)}” ${canSpeak ? `<button type="button" class="icon-btn" data-say="${esc(w.example)}" aria-label="Listen to the example">🔊</button>` : ''}</p>` : ''}`;
}

function openWord(en: string, fromStory = false) {
  const w = findWord(en);
  if (w) openSheet(wordHtml(w), fromStory);
}

// ---------- Screens ----------
function cardList(items: Story[], kind: 'history' | 'dev', extra?: (s: Story) => string): string {
  return items
    .map(
      (s) => `<button type="button" class="card" data-open="${kind}" data-id="${esc(s.id)}">
        <span class="card-title">${esc(s.title)}</span>
        ${uk(s.titleUk)}
        ${extra ? extra(s) : ''}
        <span class="card-text">${esc(plain(s.easy).split('. ')[0])}.</span>
        <span class="card-more" aria-hidden="true">›</span>
      </button>`,
    )
    .join('');
}

function renderHistory() {
  $('#tab-history').innerHTML = `
    <h1>History of Ennis</h1>${uk('Історія Енніса')}
    <p class="intro">Short stories about old places in Ennis. Tap a story to read it. Tap 🔊 to listen.</p>
    <div class="cards">${cardList(history, 'history', (s) => (s.lat !== undefined ? '<span class="chip">📍 On the map</span>' : ''))}</div>`;
}

function renderChanges() {
  const order: DevStatus[] = ['done', 'in-progress', 'planned', 'cancelled'];
  const groups = order
    .map((st) => {
      const items = developments.filter((d) => d.status === st);
      if (!items.length) return '';
      return `<h2 class="group-title">${STATUS[st].icon} ${STATUS[st].label} <span class="uk-hint-inline" lang="uk">${STATUS[st].uk}</span></h2>
        <div class="cards">${cardList(items, 'dev', (s) => `<span class="chip">${esc((s as Development).when)}</span>`)}</div>`;
    })
    .join('');
  $('#tab-changes').innerHTML = `
    <h1>What is changing in Ennis</h1>${uk('Що змінюється в Еннісі')}
    <p class="intro">New buildings, streets and plans. Each story shows the date and where the information comes from.</p>
    ${groups}`;
}

function renderSafety() {
  const e = safety.emergency;
  $('#tab-safety').innerHTML = `
    <h1>Safety and help</h1>${uk('Безпека і допомога')}
    <section class="emergency" aria-labelledby="em-title">
      <h2 id="em-title">Emergency <span class="uk-hint-inline" lang="uk">Екстрена допомога</span></h2>
      <div class="em-buttons">${e.numbers.map((n) => `<a class="em-call" href="tel:${n}">📞 ${n}</a>`).join('')}</div>
      <p>${richText(e.easy)}</p>
      ${listenBtn(e.easy)}
    </section>

    <h2 class="group-title">🆘 Places that help <span class="uk-hint-inline" lang="uk">Де допоможуть</span></h2>
    <div class="cards">
      ${safety.helpPlaces
        .map(
          (h) => `<article class="card card-static">
            <span class="card-title">${esc(h.title)}</span>${uk(h.titleUk)}
            <p>${richText(h.easy)}</p>
            <p class="small">📍 ${esc(h.address)}${h.hours ? `<br>🕘 ${esc(h.hours)}` : ''}</p>
            <div class="actions">${h.phone ? tel(h.phone) : ''}
              <button type="button" class="btn btn-small" data-show-map="help" data-id="${esc(h.id)}" data-layer="help">🗺️ Map</button></div>
            ${sourcesHtml(h.sources)}
          </article>`,
        )
        .join('')}
      ${safety.noPinHelp
        .map(
          (h) => `<article class="card card-static">
            <span class="card-title">${esc(h.title)}</span>${uk(h.titleUk)}
            <p>${richText(h.easy)}</p>
            ${h.phone ? `<div class="actions">${tel(h.phone)}</div>` : ''}
            ${sourcesHtml(h.sources)}
          </article>`,
        )
        .join('')}
      <article class="card card-static">
        <span class="card-title">💊 Pharmacies and ❤️ defibrillators</span>${uk('Аптеки і дефібрилятори')}
        <p>There are ${services.pharmacies.length} pharmacies and ${services.defibrillators.length} public defibrillators (AED) on the map. In an emergency, call 112 first — they will tell you what to do.</p>
        <div class="actions">
          <button type="button" class="btn btn-small" data-layer-on="pharmacy">💊 Show pharmacies</button>
          <button type="button" class="btn btn-small" data-layer-on="aed">❤️ Show defibrillators</button>
        </div>
        <p class="small">From OpenStreetMap, checked ${esc(services.checked)}. The list may not be complete.</p>
      </article>
    </div>

    <h2 class="group-title">⚠️ Good to know <span class="uk-hint-inline" lang="uk">Варто знати</span></h2>
    <p class="intro">${esc(safety.aboutNotes)}</p>
    <div class="cards">
      ${safety.notes
        .map(
          (n) => `<article class="card card-static card-note">
            <span class="card-title">${esc(n.title)}</span>${uk(n.titleUk)}
            <span class="chip">${esc(n.date)}</span>
            <p>${richText(n.easy)}</p>
            ${n.lat !== undefined ? `<div class="actions"><button type="button" class="btn btn-small" data-show-map="note" data-id="${esc(n.id)}" data-layer="notes">🗺️ Map</button></div>` : ''}
            ${sourcesHtml(n.sources)}
          </article>`,
        )
        .join('')}
      <article class="card card-static">
        <span class="card-title">What do the crime numbers say?</span>${uk('Що кажуть цифри про злочинність?')}
        <p>${richText(safety.crimeContext.easy)}</p>
        ${sourcesHtml(safety.crimeContext.sources)}
      </article>
    </div>

    <h2 class="group-title">✅ Simple safety tips <span class="uk-hint-inline" lang="uk">Прості поради</span></h2>
    <ul class="tips">${safety.tips.map((t) => `<li>${richText(t)}</li>`).join('')}</ul>`;
}

function renderNew() {
  $('#tab-new').innerHTML = `
    <h1>New in Ennis</h1>${uk('Нові в Еннісі')}
    <p class="intro">Simple guides for your first weeks in Ennis.</p>
    <div class="guides">
      ${guides
        .map(
          (g) => `<details class="guide">
            <summary><span class="guide-icon" aria-hidden="true">${g.icon}</span><span><span class="card-title">${esc(g.title)}</span>${uk(g.titleUk)}</span></summary>
            <ul>${g.points.map((p) => `<li>${richText(p)}</li>`).join('')}</ul>
            ${listenBtn(g.points.join(' '))}
            ${sourcesHtml(g.sources)}
          </details>`,
        )
        .join('')}
      <details class="guide">
        <summary><span class="guide-icon" aria-hidden="true">📲</span><span><span class="card-title">Put this app on your phone</span>${uk('Встановити застосунок на телефон')}</span></summary>
        <ul>
          <li><strong>iPhone:</strong> open this page in Safari. Tap the Share button (a square with an arrow), then “Add to Home Screen”.</li>
          <li><strong>Android:</strong> open this page in Chrome. Tap the menu (⋮), then “Install app” or “Add to Home screen”.</li>
          <li>After you open it once with internet, the stories work without internet too. The map shows the parts you looked at before.</li>
        </ul>
        <button type="button" class="btn" id="btn-install" hidden>📲 Install app</button>
      </details>
    </div>`;
  if (deferredInstall) $('#btn-install').hidden = false;
}

function dayIndex(n: number) {
  const d = new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return day % n;
}

function renderWords() {
  const all = [...words.glossary].sort((a, b) => a.en.localeCompare(b.en));
  const today = all[dayIndex(all.length)];
  const mine = all.filter((w) => savedWords.has(w.en));
  const wordBtn = (w: Word) =>
    `<button type="button" class="word-row" data-word="${esc(w.en)}"><span>${savedWords.has(w.en) ? '⭐ ' : ''}${esc(w.en)}</span><span class="uk-small" lang="uk">${esc(w.uk)}</span></button>`;
  $('#tab-words').innerHTML = `
    <h1>Learn English words</h1>${uk('Вивчай англійські слова')}
    <section class="today">
      <p class="small">Word of the day <span class="uk-hint-inline" lang="uk">Слово дня</span></p>
      <button type="button" class="today-word" data-word="${esc(today.en)}">${esc(today.en)}</button>
      <p>${esc(today.simple)}</p>
    </section>

    <button type="button" class="btn btn-wide" id="btn-practice">🃏 Practise ${mine.length ? 'my saved words' : 'words'} <span class="uk-hint-inline" lang="uk">Повторити</span></button>

    <h2 class="group-title">⭐ My words <span class="uk-hint-inline" lang="uk">Мої слова</span></h2>
    ${mine.length ? `<div class="word-list">${mine.map(wordBtn).join('')}</div>` : '<p class="intro">No saved words yet. Tap a green word in a story, then tap “Save word”.</p>'}

    <h2 class="group-title">💬 Useful phrases <span class="uk-hint-inline" lang="uk">Корисні фрази</span></h2>
    <div class="phrases">${words.phrases
      .map(
        (p) => `<div class="phrase"><div><p class="phrase-en">${esc(p.en)}</p><p class="uk-small" lang="uk">${esc(p.uk)}</p></div>
        ${canSpeak ? `<button type="button" class="icon-btn" data-say="${esc(p.en)}" aria-label="Listen: ${esc(p.en)}">🔊</button>` : ''}</div>`,
      )
      .join('')}</div>

    <h2 class="group-title">🔤 All words (A–Z) <span class="uk-hint-inline" lang="uk">Усі слова</span></h2>
    <div class="word-list">${all.map(wordBtn).join('')}</div>`;
}

// Flash cards: English first, tap to see the meaning
const FEW_WORDS = 3;
function startPractice(useAll = false) {
  const pool = useAll ? [] : words.glossary.filter((w) => savedWords.has(w.en));
  const list = (pool.length ? pool : words.glossary).slice().sort(() => Math.random() - 0.5);
  let i = 0;
  let flipped = false;
  // I5: with only 1–2 saved words, offer to practise all words
  const few =
    pool.length > 0 && pool.length < FEW_WORDS
      ? `<p class="small">You have only ${pool.length} saved word${pool.length === 1 ? '' : 's'}.</p>
         <button type="button" class="btn btn-ghost btn-small" id="flash-all">🃏 Practise all words <span class="uk-hint-inline" lang="uk">Усі слова</span></button>`
      : '';
  openSheet(`
    <h2 id="sheet-title">Practice <span class="uk-hint-inline" lang="uk">Повторення</span></h2>
    ${few}
    <p class="small" id="flash-count"></p>
    <button type="button" class="flashcard" id="flash" aria-live="polite"></button>
    <div class="actions">
      ${canSpeak ? `<button type="button" class="btn btn-ghost" id="flash-say" data-slow>🔊 Listen</button>` : ''}
      <button type="button" class="btn" id="flash-next">Next ›</button>
    </div>`);
  // B3: only the card content changes, so focus stays on the card or the Next button
  const draw = () => {
    const w = list[i];
    $('#flash-count').textContent = `${i + 1} / ${list.length}`;
    document.querySelector<HTMLElement>('#flash-say')?.setAttribute('data-say', w.en);
    $('#flash').innerHTML = `<span class="flash-en">${esc(w.en)}</span>
      ${
        flipped
          ? `<span class="flash-uk" lang="uk">${esc(w.uk)}</span><span class="flash-simple">${esc(w.simple)}</span>`
          : '<span class="small">Tap to see the meaning <span class="uk-hint-inline" lang="uk">· Торкніться, щоб побачити переклад</span></span>'
      }`;
  };
  $('#flash').addEventListener('click', () => {
    flipped = !flipped;
    draw();
  });
  $('#flash-next').addEventListener('click', () => {
    i = (i + 1) % list.length;
    flipped = false;
    draw();
  });
  document.querySelector('#flash-all')?.addEventListener('click', () => startPractice(true));
  draw();
}

// ---------- Map screen ----------
function renderMapControls() {
  const scroller = $('#layer-chips');
  const left = scroller.scrollLeft;
  scroller.innerHTML = LAYERS.map(
    (l) => `<button type="button" class="layer-chip" data-layer-toggle="${l.id}" aria-pressed="${isLayerOn(l.id)}" style="--pin:${l.color}">
      ${l.icon} ${l.label}<span class="uk-hint-inline" lang="uk">${l.labelUk}</span></button>`,
  ).join('');
  scroller.scrollLeft = left;
  updateChipsMore();
}

// I3: show a fade and a "›" button when more layer chips are hidden on the right
function updateChipsMore() {
  const scroller = $('#layer-chips');
  const more = scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft > 4;
  scroller.classList.toggle('has-more', more);
  $('#chips-more').hidden = !more;
}

// I4: scroll the row so the chip of a layer is visible (without moving the page)
function showChip(id: LayerId) {
  const scroller = $('#layer-chips');
  const chip = scroller.querySelector<HTMLElement>(`[data-layer-toggle="${id}"]`);
  if (!chip) return;
  scroller.style.scrollBehavior = 'auto';
  scroller.scrollLeft = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
  scroller.style.scrollBehavior = '';
  updateChipsMore();
}

function toast(msg: string) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout((t as unknown as { _t?: number })._t);
  (t as unknown as { _t?: number })._t = window.setTimeout(() => (t.hidden = true), 5000);
}

// ---------- Install button (Android / desktop Chrome) ----------
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}
let deferredInstall: InstallPromptEvent | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e as InstallPromptEvent;
  document.querySelector<HTMLElement>('#btn-install')?.removeAttribute('hidden');
});

// ---------- One click handler for the whole app ----------
document.addEventListener('click', (ev) => {
  const t = ev.target as HTMLElement;
  const el = t.closest<HTMLElement>(
    '[data-tab],[data-open],[data-word],[data-say],[data-more],[data-show-map],[data-save-word],[data-layer-toggle],[data-layer-on],#btn-practice,#chips-more,#btn-install,#sheet-back,#btn-uk,#btn-text,#btn-locate,#btn-centre,#sheet-close,.sheet-backdrop',
  );
  if (!el) return;
  opener = el;

  if (el.dataset.tab) return showTab(el.dataset.tab as Tab);
  if (el.dataset.open) return openStory(el.dataset.open as 'history' | 'dev' | 'help' | 'note', el.dataset.id!);
  if (el.dataset.word) return openWord(el.dataset.word, !!el.closest('#sheet-body') && !el.closest('.word-title'));
  if (el.dataset.say !== undefined) return speak(el.dataset.say, 'slow' in el.dataset);
  if (el.dataset.more !== undefined) {
    const more = el.nextElementSibling as HTMLElement;
    more.hidden = !more.hidden;
    el.setAttribute('aria-expanded', String(!more.hidden));
    el.innerHTML = more.hidden
      ? '📖 Read more <span class="uk-hint-inline" lang="uk">Детальніше</span>'
      : '📕 Show less <span class="uk-hint-inline" lang="uk">Згорнути</span>';
    return;
  }
  if (el.dataset.showMap) {
    closeSheet({ keepHistoryEntry: true });
    showTab('map');
    const layer = el.dataset.layer as LayerId;
    setTimeout(() => {
      focusOn(el.dataset.showMap!, el.dataset.id!, layer);
      renderMapControls();
      showChip(layer);
    }, 100);
    return;
  }
  if (el.dataset.saveWord) {
    const w = el.dataset.saveWord;
    if (savedWords.has(w)) savedWords.delete(w);
    else savedWords.add(w);
    save('savedWords', [...savedWords]);
    // B3: change the same button (not a new one), so focus stays on it
    const on = savedWords.has(w);
    el.classList.toggle('btn-saved', on);
    el.classList.toggle('btn-ghost', !on);
    el.setAttribute('aria-pressed', String(on));
    el.textContent = on ? '⭐ Saved' : '☆ Save word';
    renderWords();
    return;
  }
  if (el.dataset.layerToggle) {
    const id = el.dataset.layerToggle as LayerId;
    setLayer(id, !isLayerOn(id));
    return renderMapControls();
  }
  if (el.dataset.layerOn) {
    const id = el.dataset.layerOn as LayerId;
    setLayer(id, true);
    renderMapControls();
    showTab('map');
    return requestAnimationFrame(() => showChip(id));
  }
  switch (el.id) {
    case 'btn-practice':
      return startPractice();
    case 'chips-more': {
      const scroller = $('#layer-chips');
      scroller.scrollLeft += scroller.clientWidth - 60;
      return;
    }
    case 'btn-install':
      deferredInstall?.prompt();
      return;
    case 'btn-uk':
      showUk = !showUk;
      save('showUk', showUk);
      return applySettings();
    case 'btn-text':
      bigText = !bigText;
      save('bigText', bigText);
      return applySettings();
    case 'btn-locate':
      locateMe().then((r) => {
        if (r === 'far') toast('You are not in Ennis now. The blue dot shows where you are.');
        if (r === 'denied') toast('The app cannot see your location. Allow location in your phone settings.');
        if (r === 'unsupported') toast('This phone cannot share its location.');
      });
      return;
    case 'btn-centre':
      return backToCentre();
    case 'sheet-close':
      return closeSheet();
    case 'sheet-back':
      return sheetBack();
  }
  if (el.classList.contains('sheet-backdrop')) closeSheet();
});

document.addEventListener('keydown', (e) => {
  if (sheet().hidden) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab') trapFocus(e);
});

// ---------- Offline message ----------
function updateOnline() {
  $('#offline').hidden = navigator.onLine;
}
window.addEventListener('online', updateOnline);
window.addEventListener('offline', updateOnline);

// ---------- Welcome (first time only) ----------
function welcome() {
  if (load('welcomed', false)) return;
  openSheet(
    `
    <h2 id="sheet-title">Welcome to Ennis! 👋</h2>
    <p class="uk-big" lang="uk">Ласкаво просимо до Енніса!</p>
    <ul class="tips">
      <li>🗺️ <strong>Map</strong> — places, help and shops.</li>
      <li>🏛️ <strong>History</strong> — short stories about the town.</li>
      <li>🟢 Tap a <span class="word-sample">green word</span> to see what it means in Ukrainian.</li>
      <li>🔊 Tap <strong>Listen</strong> to hear the text.</li>
      <li><strong>Aa</strong> (top) makes the text bigger. <strong>УКР</strong> shows or hides Ukrainian help.</li>
    </ul>
    <button type="button" class="btn btn-wide" id="sheet-close-2">Let's start! <span class="uk-hint-inline" lang="uk">Почнімо!</span></button>`,
    false,
    false,
  );
  $('#sheet-close-2').addEventListener('click', () => closeSheet());
  save('welcomed', true);
}

// ---------- Start ----------
function start() {
  $('#nav').innerHTML = TABS.map(
    (t) => `<button type="button" data-tab="${t.id}" aria-current="false"><span class="nav-icon" aria-hidden="true">${t.icon}</span>
      <span class="nav-label">${t.label}</span><span class="nav-uk" lang="uk">${t.labelUk}</span></button>`,
  ).join('');
  renderHistory();
  renderChanges();
  renderSafety();
  renderNew();
  renderWords();
  renderMapControls();
  $('#layer-chips').addEventListener('scroll', updateChipsMore, { passive: true });
  window.addEventListener('resize', updateChipsMore);
  applySettings();
  updateOnline();
  const fromHash = location.hash.slice(1) as Tab;
  showTab(TABS.some((t) => t.id === fromHash) ? fromHash : 'map');
  welcome();
}

start();
