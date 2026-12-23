const search = document.querySelector('#search');
const searchForm = document.querySelector('#search-form');
const results = document.querySelector('#results');
const status = document.querySelector('#status');
const empty = document.querySelector('#empty');
const categories = document.querySelector('#categories');
const allCategory = document.querySelector('#all-category');
const categoryPrevious = document.querySelector('#category-scroll-previous');
const categoryNext = document.querySelector('#category-scroll-next');
const resetButton = document.querySelector('#reset-button');
const emptyMessage = document.querySelector('#empty-message');
const sort = document.querySelector('#sort');
const pager = document.querySelector('#pagination');
const pageSelect = document.querySelector('#page-select');
const previous = document.querySelector('#previous-page');
const next = document.querySelector('#next-page');
const retry = document.querySelector('#retry-load');
const inspirationBook = document.querySelector('#inspiration-book');
const bookCover = document.querySelector('#book-cover');
const bookAnswer = document.querySelector('#book-answer');
const openInspiration = document.querySelector('#open-inspiration');
const anotherInspiration = document.querySelector('#another-inspiration');
const inspirationStatus = document.querySelector('#inspiration-status');
const inspirationMeta = document.querySelector('#inspiration-meta');
const inspirationLink = document.querySelector('#inspiration-link');
const inspirationSummary = document.querySelector('#inspiration-summary');
const inspirationAction = document.querySelector('#inspiration-action');
let worksheets = [], categoryLabels = [], matches = [];
let searchConfig, searchPromise, catalogPromise;
let selectedCategory = '', matchMode = 'all', pageNumber = 1, pageSize = 12, debounceMs = 180;
let ready = false, composing = false, revision = 0, timer, currentInspiration;

function pickInspiration() {
  const choices = worksheets.filter((item) => item.ep !== currentInspiration?.ep);
  return choices[Math.floor(Math.random() * choices.length)] || worksheets[0];
}

function renderInspiration(item) {
  const href = item.articleUrl || item.worksheetUrl;
  inspirationMeta.textContent = `${item.ep} · ${item.category}`;
  inspirationLink.href = href;
  inspirationLink.textContent = item.title;
  inspirationLink.setAttribute('aria-label', `${item.title}：${item.articleUrl ? '閱讀文章' : '開啟互動式學習單'}`);
  inspirationSummary.textContent = item.summary || '';
  inspirationAction.href = href;
}

function revealInspiration(announce = true) {
  currentInspiration = pickInspiration();
  renderInspiration(currentInspiration);
  inspirationBook.classList.add('is-open');
  bookCover.inert = true;
  bookCover.setAttribute('aria-hidden', 'true');
  bookAnswer.inert = false;
  bookAnswer.setAttribute('aria-hidden', 'false');
  if (announce) inspirationStatus.textContent = `今天的靈感：${currentInspiration.title}`;
}

function revealAnotherInspiration() {
  anotherInspiration.disabled = true;
  inspirationBook.classList.remove('is-open');
  const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360;
  window.setTimeout(() => {
    revealInspiration();
    anotherInspiration.disabled = false;
  }, delay);
}

function appendHighlightedText(element, text, terms) {
  if (!terms.length) { element.textContent = text; return; }
  const source = text.toLocaleLowerCase('zh-Hant');
  let cursor = 0;
  while (cursor < text.length) {
    const nextMatch = terms
      .map((term) => ({ term, index: source.indexOf(term.toLocaleLowerCase('zh-Hant'), cursor) }))
      .filter((match) => match.index !== -1)
      .sort((a, b) => a.index - b.index || b.term.length - a.term.length)[0];
    if (!nextMatch) break;
    const { index: matchIndex, term } = nextMatch;
    element.append(document.createTextNode(text.slice(cursor, matchIndex)));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(matchIndex, matchIndex + term.length);
    element.append(mark);
    cursor = matchIndex + term.length;
  }
  element.append(document.createTextNode(text.slice(cursor)));
}

function createResult(match) {
  const { item, reasons, highlightTerms } = match;
  const article = document.createElement('article');
  article.className = 'result-row';
  const epCell = document.createElement('div');
  epCell.className = 'result-cell result-ep';
  epCell.textContent = item.ep.replace('EP', '');
  const mainCell = document.createElement('div');
  mainCell.className = 'result-cell result-main';
  const title = document.createElement('h3');
  title.className = 'result-title';
  const titleLink = document.createElement('a');
  titleLink.href = item.articleUrl || item.worksheetUrl;
  titleLink.setAttribute('aria-label', item.title + (item.articleUrl ? "：閱讀文章" : "：開啟互動式學習單"));
  appendHighlightedText(titleLink, item.title, highlightTerms);
  title.append(titleLink);
  const summary = document.createElement('p');
  summary.className = 'result-summary';
  appendHighlightedText(summary, item.summary || '', highlightTerms);
  if (item.guide) {
    const question = document.createElement('p');
    question.className = 'reader-question';
    const extended = area === '家庭' && Object.keys(item.guide.topics)[0] !== area;
    appendHighlightedText(question, (extended ? '家庭延伸練習 · ' : '') + item.guide.question, highlightTerms);
    mainCell.append(question);
  }
  mainCell.append(title, summary);
  if (reasons.length) {
    const matchDetail = document.createElement('p');
    matchDetail.className = 'result-match';
    matchDetail.textContent = `MATCH / 符合：${reasons.slice(0, 3).join('、')}`;
    mainCell.append(matchDetail);
  }
  const links = document.createElement('div');
  links.className = 'result-cell result-links';
  const worksheetLink = document.createElement('a');
  worksheetLink.href = item.worksheetUrl;
  worksheetLink.textContent = '學習單';
  const worksheetArrow = document.createElement('span');
  worksheetArrow.className = 'action-arrow';
  worksheetArrow.setAttribute('aria-hidden', 'true');
  worksheetArrow.textContent = '↗︎';
  worksheetLink.append(worksheetArrow);
  if (item.worksheetUrl) links.append(worksheetLink);
  if (item.articleUrl) {
    const articleLink = document.createElement("a");
    articleLink.href = item.articleUrl; articleLink.textContent = "閱讀文章"; links.prepend(articleLink);
  }
  if (item.videoUrl) {
    const videoLink = document.createElement('a');
    videoLink.href = item.videoUrl;
    videoLink.textContent = '影片';
    const videoArrow = document.createElement('span');
    videoArrow.className = 'action-arrow';
    videoArrow.setAttribute('aria-hidden', 'true');
    videoArrow.textContent = '↗︎';
    videoLink.append(videoArrow);
    videoLink.target = '_blank';
    videoLink.rel = 'noopener noreferrer';
    links.append(videoLink);
  }
  article.append(epCell, mainCell, links);
  return article;
}

function updateCategoryState() {
  for (const button of document.querySelectorAll('.category-button')) {
    const active = button.dataset.category === selectedCategory;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function updateCategoryScrollControls() {
  const maximum = categories.scrollWidth - categories.clientWidth;
  categoryPrevious.disabled = categories.scrollLeft <= 2;
  categoryNext.disabled = categories.scrollLeft >= maximum - 2;
}

function scrollCategories(direction) {
  const card = categories.querySelector('.category-button');
  const distance = card ? card.getBoundingClientRect().width + 10 : categories.clientWidth * .75;
  categories.scrollBy({ left: direction * distance, behavior: 'smooth' });
}

let categoryDrag, suppressCategoryClick = false;
categories.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch' || event.target.closest('.category-button')) return;
  categoryDrag = { id: event.pointerId, startX: event.clientX, startScroll: categories.scrollLeft, moved: false };
  categories.setPointerCapture(event.pointerId);
});
categories.addEventListener('pointermove', (event) => {
  if (!categoryDrag || categoryDrag.id !== event.pointerId) return;
  const distance = event.clientX - categoryDrag.startX;
  if (Math.abs(distance) > 6) {
    categoryDrag.moved = true;
    categories.classList.add('is-dragging');
    categories.scrollLeft = categoryDrag.startScroll - distance;
  }
});
function finishCategoryDrag(event) {
  if (!categoryDrag || categoryDrag.id !== event.pointerId) return;
  suppressCategoryClick = categoryDrag.moved;
  categoryDrag = undefined;
  categories.classList.remove('is-dragging');
  updateCategoryScrollControls();
  window.setTimeout(() => { suppressCategoryClick = false; }, 0);
}
categories.addEventListener('pointerup', finishCategoryDrag);
categories.addEventListener('pointercancel', finishCategoryDrag);
categories.addEventListener('click', (event) => {
  if (suppressCategoryClick) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
categories.addEventListener('scroll', updateCategoryScrollControls, { passive: true });
categories.addEventListener('keydown', (event) => {
  if (event.target !== categories || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  scrollCategories(event.key === 'ArrowLeft' ? -1 : 1);
});
categoryPrevious.addEventListener('click', () => scrollCategories(-1));
categoryNext.addEventListener('click', () => scrollCategories(1));
window.addEventListener('resize', updateCategoryScrollControls);

let area = '', concern = '', help = '';
const byId = id => document.getElementById(id);
const uniqueLabels = values => [...new Set(values.filter(Boolean))];
function inArea(item) {
  return !area || Boolean(item.guide?.topics[area]);
}
function inConcern(item) {
  return inArea(item) && (!concern || item.guide.topics[area] === concern);
}
function fitsGuide(item) {
  return inConcern(item) && (!help || item.guide?.help.includes(help));
}

function choices(id, labels, selected, choose) {
  const group = byId(id);
  const focused = group.contains(document.activeElement);
  group.replaceChildren(...labels.map(label => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label || '不限';
    if (selected !== null) button.setAttribute('aria-pressed', String(selected === label));
    button.onclick = () => choose(label);
    return button;
  }));
  if (focused) group.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

function renderGuide() {
  const areas = uniqueLabels(worksheets.flatMap(item => Object.keys(item.guide?.topics || {})));
  choices('areas', ['', ...areas], area, label => {
    area = label;
    concern = help = '';
    applyGuide();
  });
  byId('concern-line').hidden = !area;
  const topics = uniqueLabels(worksheets.map(item => item.guide?.topics[area]));
  choices('concerns', ['', ...topics], concern, label => {
    concern = label;
    help = '';
    applyGuide();
  });
  const available = worksheets.filter(inConcern);
  const options = uniqueLabels(available.flatMap(item => item.guide?.help || []));
  choices('helps', ['', ...options], help, label => {
    help = label;
    applyGuide();
  });
  const examples = worksheets.filter(item => fitsGuide(item) && (!selectedCategory || item.category === selectedCategory)).map(item => item.guide?.question).filter(Boolean);
  choices('examples', examples.slice(0, 3), null, question => {
    search.value = question;
    applyGuide();
    byId('results-title').focus();
  });
}

function applyGuide() {
  byId('clear-guide').textContent = '清除條件';
  selectedCategory = '';
  updateCategoryState();
  renderGuide();
  refresh();
}
function clearFilters(category = '') {
  area = concern = help = search.value = '';
  selectedCategory = category;
  byId('clear-guide').textContent = category ? '清除章節篩選' : '清除條件';
  sort.value = 'recommended';
  updateCategoryState();
  renderGuide();
  refresh();
}
byId('clear-guide').onclick = () => clearFilters();

function renderCategories() {
  const counts = new Map(categoryLabels.map((label) => [label, 0]));
  worksheets.forEach((item) => counts.set(item.category, (counts.get(item.category) || 0) + 1));
  const createCategoryButton = (label) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `category-button${label ? '' : ' category-all'}`;
    button.dataset.category = label;
    const name = document.createElement('span');
    name.className = 'category-name';
    name.textContent = label || '全部靈感';
    button.title = name.textContent;
    const count = document.createElement('span');
    count.className = 'category-count';
    count.textContent = `${label ? counts.get(label) : worksheets.length} 篇`;
    button.append(name, count);
    button.setAttribute('aria-label', `${name.textContent}，${count.textContent}`);
    button.addEventListener('click', () => { clearFilters(label); byId('results-title').focus(); });
    return button;
  };
  categories.replaceChildren(...categoryLabels.map(createCategoryButton));
  allCategory.replaceChildren(createCategoryButton(''));
  updateCategoryState();
  requestAnimationFrame(updateCategoryScrollControls);
}

function renderPage() {
  byId('see-results').textContent = '查看 ' + matches.length + ' 筆結果 ↓';
  byId('results-title').textContent = [selectedCategory, area, concern, help].filter(Boolean).join(' ／ ') || (search.value.trim() ? '搜尋結果' : 'LIBRARY / 所有生活靈感');
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  pageNumber = Math.max(1, Math.min(pageNumber, pageCount));
  const start = (pageNumber - 1) * pageSize;
  results.replaceChildren(...matches.slice(start, start + pageSize).map(createResult));
  status.textContent = matches.length
    ? (matchMode === 'related' ? '相關內容 ' : '') + '第 ' + (start + 1) + '–' + Math.min(start + pageSize, matches.length) + ' 筆，共 ' + matches.length + ' 筆'
    : '找到 0 筆內容';
  emptyMessage.textContent = selectedCategory && search.value.trim()
    ? '找不到同時符合搜尋文字與主題的內容，請換個說法或改選主題。'
    : '找不到符合的內容，請換個說法或重設篩選。';
  empty.hidden = matches.length !== 0;
  pager.hidden = pageCount <= 1;
  pageSelect.replaceChildren(...Array.from({ length: pageCount }, (_, index) => {
    const option = document.createElement('option');
    option.value = String(index + 1);
    option.textContent = '第 ' + (index + 1) + ' 頁 / 共 ' + pageCount + ' 頁';
    return option;
  }));
  pageSelect.value = String(pageNumber);
  previous.disabled = pageNumber === 1;
  next.disabled = pageNumber === pageCount;
  results.setAttribute('aria-busy', 'false');
}

function fetchJSON(url) {
  return fetch(url, { cache: 'no-store' }).then((response) => {
    if (!response.ok) throw new Error(url + ': HTTP ' + response.status);
    return response.json();
  });
}

function loadSearch() {
  if (!searchPromise) searchPromise = fetchJSON('data/search-index.json').then((data) => {
    searchConfig = data.config;
    worksheets = worksheets.map((item) => ({ ...item, searchTerms: data.terms[item.ep] || {} }));
  }).catch((error) => { searchPromise = undefined; throw error; });
  return searchPromise;
}

async function refresh() {
  clearTimeout(timer);
  const request = ++revision;
  if (!ready) return;
  const query = search.value.trim();
  pageNumber = 1;
  retry.hidden = true;
  pager.hidden = true;
  empty.hidden = true;
  results.setAttribute('aria-busy', 'true');
  try {
    if (query) {
      status.textContent = '正在搜尋…';
      await loadSearch();
      if (request !== revision) return;
      ({ matches, matchMode } = SearchCore.searchWorksheets(worksheets.filter(fitsGuide), query, selectedCategory, searchConfig));
    } else {
      matchMode = 'all';
      matches = worksheets.filter(fitsGuide).filter((item) => !selectedCategory || item.category === selectedCategory)
        .map((item) => ({ item, reasons: [], highlightTerms: [] }));
    }
    const direction = sort.value === 'oldest' ? 1 : -1;
    if (!query || sort.value !== 'recommended') matches.sort((a, b) => direction * (Number(a.item.ep.slice(2)) - Number(b.item.ep.slice(2))));
    renderPage();
  } catch (error) {
    if (request !== revision) return;
    results.replaceChildren();
    results.setAttribute('aria-busy', 'false');
    status.textContent = '搜尋資料載入失敗。請重試，或重設搜尋以瀏覽內容。';
    retry.hidden = false;
    empty.hidden = false;
    emptyMessage.textContent = '目前無法完成搜尋。';
  }
}

function changePage(number) {
  pageNumber = number;
  renderPage();
  document.querySelector('#results-title').focus({ preventScroll: true });
  document.querySelector('.result-section').scrollIntoView({ block: 'start' });
}

function loadCatalog() {
  if (catalogPromise) return catalogPromise;
  status.textContent = '正在載入內容…';
  retry.hidden = true;
  catalogPromise = fetchJSON('data/catalog.json').then((catalog) => {
    worksheets = catalog.items;
    categoryLabels = catalog.categories;
    pageSize = catalog.pageSize;
    debounceMs = catalog.searchDebounceMs;
    ready = true;
    renderCategories();
    renderGuide();
    inspirationBook.setAttribute('aria-busy', 'false');
    openInspiration.disabled = false;
    return refresh();
  }).catch(() => {
    catalogPromise = undefined;
    status.textContent = '內容索引載入失敗，請重試。';
    retry.hidden = false;
  });
  return catalogPromise;
}
function scheduleSearch() {
  clearTimeout(timer);
  ++revision;
  if (!composing) timer = setTimeout(refresh, debounceMs);
}
search.addEventListener('compositionstart', () => { composing = true; clearTimeout(timer); ++revision; });
search.addEventListener('compositionend', () => { composing = false; scheduleSearch(); });
search.addEventListener('input', scheduleSearch);
searchForm.addEventListener('submit', (event) => { event.preventDefault(); if (!composing) { refresh(); byId('results-title').focus(); } });
sort.addEventListener('change', refresh);
previous.addEventListener('click', () => changePage(pageNumber - 1));
next.addEventListener('click', () => changePage(pageNumber + 1));
pageSelect.addEventListener('change', () => changePage(Number(pageSelect.value)));
resetButton.addEventListener('click', () => { clearFilters(); search.focus(); });
retry.addEventListener('click', () => { if (ready) refresh(); else loadCatalog(); });
openInspiration.addEventListener('click', () => revealInspiration());
anotherInspiration.addEventListener('click', revealAnotherInspiration);
loadCatalog();
