import { stackInsights, libraryInsights, examples, openStackInsight, renderInsightChart } from './final-eck-insights.js?v=eck-preview-20261214e';
import { mountInsightStack } from './final-eck-stack.js?v=eck-mobile-20261215';
import { mountAssistantRow } from './final-eck-assistant.js?v=eck-assistant-row-20261210';
import { targetButtonsMarkup } from './final-eck-mvp-buttons.js?v=eck-target-navigation-20261207';
import { storiesMarkup, mvpChipsMarkup, enableChipDrag, sectionsMarkup, dockMarkup } from './final-eck-mvp-home.js?v=eck-credit-20261215';
import { mountEckEntry } from './final-eck-glow.js?v=eck-lens-20261215';

const icons = {
  'chat-ai': 'assets/figma/final-eck/chat-ai.svg',
  'chat-clock': 'assets/figma/final-eck/chat-clock.svg',
  'chat-message': 'assets/figma/final-eck/chat-message.svg',
  close: 'assets/figma/final-eck/close.svg',
  crown: 'assets/figma/final-eck/crown.svg',
  'greeting-star': 'assets/figma/final-eck/greeting-star.svg',
  'mvp-chat': 'assets/figma/final-eck/mvp-button-chat.svg',
  paperclip: 'assets/figma/final-eck/paperclip.svg',
  'send-arrow': 'assets/figma/final-eck/send-arrow.svg'
};
const threadGlyphs = { chat: 'chat-message', task: 'chat-clock', insight: 'chat-ai' };
const icon = name => `<img src="${icons[name]}" alt="">`;
const scrollEdge = position => `<div class="eck-mvp-scroll-edge ${position}" aria-hidden="true"><span></span></div>`;
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const digests = [
  ['weekly', 'Итоги недели', 'Анна, неделя для вашего мебельного', true],
  ['yuan', 'Курс юаня', 'На 0,12 ₽ ниже вчерашнего уровня', true],
  ['marketplaces', 'Неделя на маркетплейсах', 'Поступило 690 000 ₽: WB 480 000 ₽', false]
];
const examplePrefix = 'final-eck-example-';
const assistantThreadId = 'final-eck-target-assistant';
const assistantTitle = 'АИ-Ассистент';

const [balanceInsight] = stackInsights;

const taskExamples = [
  { id: 'yuan', title: 'Курс юаня', description: 'Проверять курс юаня и присылать краткую сводку об изменениях', repeat: 'Ежедневно', time: '09:00' },
  { id: 'final-eck-sales', title: 'Отчёт по продажам', description: 'Подготовить еженедельный отчёт по продажам для команды маркетинга', repeat: 'Ежемесячно', time: '14:00' },
  { id: 'final-eck-competitors', title: 'Анализ конкурентов', description: 'Собрать данные о ценах и акциях конкурентов на рынке', repeat: 'Каждую пятницу', time: '17:00' }
];
const tabs = [
  ['chats', 'АИ-Чаты'], ['tasks', 'Задачи'], ['insights', 'Инсайты']
];

const ui = window.Spotlight;
const store = window.SpotlightThreadStore;
const regular = window.SpotlightRegular;
const stage = document.getElementById('stage');
const root = document.documentElement;
document.title = document.querySelector('meta[name="apple-mobile-web-app-title"]')?.content ||
  (root.dataset.eckPresentation === 'phone' ? 'Единый центр коммуникаций' : 'финальный ECK ABM');
const landing = document.createElement('section');
landing.className = 'final-eck';
landing.setAttribute('aria-label', 'Единый центр коммуникаций');
landing.setAttribute('data-preserve-typography', '');
landing.innerHTML = `
  <div class="final-eck-controls">
    <button type="button" class="final-eck-control" aria-label="Альфа-Интеллект Про" disabled>${icon('crown')}</button>
    <button type="button" class="final-eck-control" aria-label="К АИ-Чатам" aria-controls="eck-library" data-eck-action="chats">${icon('chat-message')}</button>
    <button type="button" class="final-eck-control" aria-label="Закрыть" data-eck-action="close">${icon('close')}</button>
    ${scrollEdge('eck-mvp-home-top')}
  </div>
  <div class="final-eck-hero">
    <div class="final-eck-hero-art" aria-hidden="true"><div class="final-eck-glow"></div></div>
    <div class="final-eck-hero-content">
      <h1 class="final-eck-greeting" data-surface-key="eck-greeting"><span>Доброе утро, Анна! ${icon('greeting-star')}</span><br>С чем помочь сегодня?</h1>
      <div class="final-eck-chips" data-surface-key="eck-chips" aria-label="Быстрые действия">
        <div class="final-eck-chip-scroll">
          ${mvpChipsMarkup}
        </div>
      </div>
      <div class="final-eck-composer">
        <button type="button" class="final-eck-prompt" data-eck-action="compose">Спросите что угодно</button>
        <div class="final-eck-composer-actions">
          <button type="button" class="final-eck-attach" aria-label="Прикрепить файл" disabled>${icon('paperclip')}</button>
          <button type="button" class="final-eck-send" aria-label="Открыть поле сообщения" data-eck-action="compose">${icon('send-arrow')}</button>
        </div>
      </div>
    </div>
  </div>
  ${targetButtonsMarkup}
  <div class="final-eck-library" id="eck-library">
    <div class="final-eck-library-header">
      ${scrollEdge('final-eck-library-edge')}
      <h2 id="eck-chats-title" tabindex="-1">АИ-Чаты</h2>
      <div class="final-eck-tabs seg-track" role="tablist" aria-label="Разделы ЕЦК">
        ${tabs.map(([id, title]) => `<button type="button" class="seg-item" id="eck-tab-${id}" role="tab" aria-controls="eck-pane-${id}" aria-selected="false" tabindex="-1" data-eck-tab="${id}">${title}</button>`).join('')}
      </div>
    </div>
    ${tabs.map(([id]) => `<div class="final-eck-pane" id="eck-pane-${id}" role="tabpanel" aria-labelledby="eck-tab-${id}" data-eck-pane="${id}" hidden></div>`).join('')}
  </div>`;
document.getElementById('mainLayer').append(landing);
const controls = landing.querySelector('.final-eck-controls');
const library = document.getElementById('eck-library');
const libraryHeader = library.querySelector('.final-eck-library-header');
const chatHeading = library.querySelector('#eck-chats-title');
const usesAssistantList = () => root.hasAttribute('data-eck-assistant-list');
const hero = landing.querySelector('.final-eck-hero');
const heroContent = hero.querySelector('.final-eck-hero-content');
const composer = hero.querySelector('.final-eck-composer');
const homeChips = hero.querySelector('.final-eck-chip-scroll');
const shell = document.getElementById('spotlightShell');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let previousScrollTop = 0;
let variant;
let pendingScroll;
const savedScroll = { target: 0, mvp: 0 };

const scrollEdgeOpacity = scrollTop => Math.min(1, Math.max(0, scrollTop / 24));

function updateScrollEdge(animateDock = false) {
  const scrollTop = landing.scrollTop;
  const pinned = variant === 'target' && landing.clientHeight > 0 && scrollTop >= libraryScrollTop() - .5;
  updateDock(animateDock);
  const opacity = scrollEdgeOpacity(scrollTop);
  if (opacity !== scrollEdgeOpacity(previousScrollTop)) {
    controls.style.setProperty('--final-eck-scroll-edge-opacity', opacity);
  }
  landing.toggleAttribute('data-eck-library-pinned', pinned);
  previousScrollTop = scrollTop;
}
landing.addEventListener('scroll', () => updateScrollEdge(true), { passive: true });

function mountInnerScrollEdge(view, scroller) {
  view.insertAdjacentHTML('beforeend', scrollEdge('eck-mvp-inner-top'));
  const edge = view.lastElementChild;
  function syncEdge() {
    edge.style.setProperty('--eck-edge-opacity', scrollEdgeOpacity(scroller.scrollTop));
  }
  scroller.addEventListener('scroll', syncEdge, { passive: true });
  syncEdge();
}

const stack = mountInsightStack(library, ui, openLandingThread);
mountAssistantRow(library, balanceInsight.headline);
const focusedHero = hero.cloneNode(true);
focusedHero.classList.add('final-eck-focus');
focusedHero.setAttribute('data-preserve-typography', '');
focusedHero.querySelector('.final-eck-composer').remove();
const chatView = document.getElementById('chatView');
chatView.prepend(focusedHero);
chatView.insertAdjacentHTML('beforeend', scrollEdge('eck-mvp-support-top') + scrollEdge('eck-mvp-support-bottom'));
mountInnerScrollEdge(chatView, document.getElementById('chatScroll'));
mountInnerScrollEdge(document.getElementById('directoryView'), document.getElementById('directoryContent'));
const focusedChips = focusedHero.querySelector('.final-eck-chip-scroll');
enableChipDrag(homeChips, focusedChips);
for (const chips of [homeChips, focusedChips]) {
  chips.querySelectorAll('[data-eck-prompt]').forEach(button => window.SpotlightEckSendTap?.(button));
}
shell.insertAdjacentHTML('beforeend', scrollEdge('eck-mvp-home-bottom') + dockMarkup);
const dock = shell.querySelector('.final-eck-mvp-dock');
const dockLabel = dock.querySelector('span');
dockLabel.classList.add('final-eck-compact-label');
const compactRim = '<span class="final-eck-dock-rim" aria-hidden="true"></span>';
dock.insertAdjacentHTML('beforeend', compactRim);
const directoryInput = document.querySelector('#directoryView .page-input');
const directoryLabel = dockLabel.cloneNode(true);
directoryLabel.setAttribute('aria-hidden', 'true');
directoryInput.append(directoryLabel);
directoryInput.insertAdjacentHTML('beforeend', compactRim);
const threadInput = chatView.querySelector('#chatInput');
const threadLabel = dockLabel.cloneNode(false);
threadLabel.setAttribute('aria-hidden', 'true');
threadInput.parentElement.append(threadLabel);
function syncThreadLabel() {
  const copy = window.SpotlightTypography.format(threadInput.placeholder);
  if (threadLabel.textContent !== copy) threadLabel.textContent = copy;
}
syncThreadLabel();
new MutationObserver(syncThreadLabel).observe(threadInput, { attributeFilter: ['placeholder'] });
const chatsButton = controls.querySelector('[data-eck-action="chats"]');
const chatsGlyph = chatsButton.querySelector('img');
let mvpChatHeading;
let mvpChatListButton;
let mvpChatRows;
let mvpChatPanel;
let mvpButtons;
let mvpSupportPanel;
let mvpStories;
let mvpSections;

// The dock sits above the scroll container, so wheel input over it needs to reach Home.
dock.addEventListener('wheel', event => {
  const mode = event.deltaMode;
  const delta = event.deltaY;
  if (!delta || event.ctrlKey || dock.inert) return;
  const scale = shell.getBoundingClientRect().width / shell.offsetWidth;
  let distance = delta / scale;
  if (mode === WheelEvent.DOM_DELTA_LINE) {
    distance = delta * (parseFloat(getComputedStyle(dock).lineHeight) || 24);
  } else if (mode === WheelEvent.DOM_DELTA_PAGE) {
    distance = delta * landing.clientHeight;
  }
  event.preventDefault();
  landing.scrollTop += distance;
}, { passive: false });

function setDockVisible(visible) {
  const active = document.activeElement;
  dock.toggleAttribute('data-visible', visible);
  if (composer.inert !== visible) composer.inert = visible;
  if (dock.inert === visible) dock.inert = !visible;
  if (visible && composer.contains(active)) dock.focus({ preventScroll: true });
  if (!visible && active === dock) composer.querySelector('.final-eck-prompt').focus({ preventScroll: true });
}

function updateDock(animate = false) {
  const active = landing.clientHeight && stage.classList.contains('is-spotlight') && !stage.classList.contains('is-subview');
  if (!active) {
    dock.inert = true;
    dock.removeAttribute('data-scroll-transition');
    return;
  }

  // Let the tall field scroll naturally until the landing clips its bottom edge.
  const visible = landing.scrollTop > 0 &&
    composer.getBoundingClientRect().bottom <= landing.getBoundingClientRect().top;
  if (visible !== dock.hasAttribute('data-visible')) {
    dock.toggleAttribute('data-scroll-transition', animate);
  }
  setDockVisible(visible);
}

function restoreVariantScroll() {
  if (pendingScroll === undefined || !landing.clientHeight) return;
  if (variant === 'target' && !usesAssistantList()) stack.refreshLayout();
  landing.scrollTop = pendingScroll;
  pendingScroll = undefined;
  updateScrollEdge();
}

function syncMvpStories() {
  if (!mvpStories) return;
  mvpStories.hidden = variant !== 'mvp' || root.dataset.eckStories === 'off';
  // Fetch the visible covers on the dashboard, before the sheet starts moving.
  if (!mvpStories.hidden) {
    for (const image of mvpStories.querySelectorAll('img[loading="lazy"]')) image.loading = 'eager';
  }
  updateDock();
}

function isMvpButtons() {
  return variant === 'mvp' && root.dataset.eckDisplay === 'buttons';
}

function isMvpWithoutThreads() {
  return variant === 'mvp' && root.hasAttribute('data-eck-without-threads');
}

function syncMvpDisplay() {
  if (variant !== 'mvp') return;
  const buttons = isMvpButtons();
  const withoutThreads = isMvpWithoutThreads();
  mvpButtons.hidden = !buttons;
  mvpChatPanel.hidden = withoutThreads;
  if (buttons) mvpChatHeading.textContent = mvpChatListButton.textContent.trim();
  else mvpChatHeading.replaceChildren(mvpChatListButton);
  mvpSections.querySelectorAll('[data-eck-mvp-list-section]').forEach(section => { section.hidden = buttons; });
  if (withoutThreads) {
    chatsButton.setAttribute('aria-controls', 'chatView');
    chatsButton.setAttribute('aria-label', 'Открыть АИ-Чат');
    chatsGlyph.src = icons['chat-message'];
  } else {
    chatsButton.setAttribute('aria-controls', buttons ? 'eck-mvp-chats' : 'directoryView');
    chatsButton.setAttribute('aria-label', buttons ? 'К АИ-Чатам' : 'Открыть АИ-Чаты');
    chatsGlyph.src = icons[buttons ? 'mvp-chat' : 'chat-message'];
  }
  renderMvpChats();
  updateDock();
}

function syncVariant() {
  const next = root.dataset.eckVariant === 'mvp' ? 'mvp' : 'target';
  if (variant === next) return;
  const previousVariant = variant;
  if (variant && landing.clientHeight) savedScroll[variant] = previousScrollTop;
  variant = next;
  const mvp = variant === 'mvp';
  if (mvp && !mvpChatRows) {
    heroContent.insertAdjacentHTML('beforeend', storiesMarkup);
    landing.insertAdjacentHTML('beforeend', sectionsMarkup(ui));
    mvpStories = hero.querySelector('.final-eck-mvp-stories');
    mvpSections = landing.querySelector('.final-eck-mvp-sections');
    mvpButtons = mvpSections.querySelector('[data-eck-mvp-buttons]');
    mvpChatPanel = mvpSections.querySelector('#eck-mvp-chats');
    mvpChatHeading = mvpChatPanel.querySelector('#eck-mvp-chats-title');
    mvpChatListButton = mvpChatHeading.querySelector('button');
    mvpChatRows = landing.querySelector('[data-eck-mvp-chat-rows]');
    mvpSupportPanel = landing.querySelector('#eck-mvp-support');
  }
  if (mvpSections) mvpSections.hidden = !mvp;
  syncMvpStories();
  dock.hidden = false;
  if (mvp) {
    stack.finishEntry();
    syncMvpDisplay();
  } else {
    chatsButton.setAttribute('aria-controls', library.id);
    chatsButton.setAttribute('aria-label', 'К АИ-Чатам');
    chatsGlyph.src = icons['chat-message'];
  }
  pendingScroll = savedScroll[variant];
  restoreVariantScroll();
  if (previousVariant) entry.changeVariant();
}

function renderMvpChats() {
  const buttons = isMvpButtons();
  const withoutThreads = isMvpWithoutThreads();
  mvpSupportPanel.hidden = buttons;
  mvpChatRows.innerHTML = withoutThreads ? '' : ui.eckMvpChatRows(buttons ? undefined : 3);
}

const tabButtons = Array.from(landing.querySelectorAll('[data-eck-tab]'));
const panels = Object.fromEntries(tabs.map(([id]) => [id, landing.querySelector(`[data-eck-pane="${id}"]`)]));

function libraryScrollTop() {
  const pinTop = parseFloat(getComputedStyle(libraryHeader).top) || 0;
  return Math.max(0, library.offsetTop - pinTop);
}

let activeTab;
function selectTab(id) {
  const changed = activeTab !== id;
  // Once pinned, keep the header in place and reveal the next list from its first row.
  const scrollTop = Math.min(landing.scrollTop, libraryScrollTop());
  activeTab = id;
  tabButtons.forEach(tab => {
    const selected = tab.dataset.eckTab === id;
    tab.classList.toggle('is-active', selected);
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[tab.dataset.eckTab].hidden = !selected;
  });
  if (usesAssistantList()) {
    panels.chats.removeAttribute('role');
    panels.chats.removeAttribute('aria-labelledby');
  } else {
    panels.chats.setAttribute('role', 'tabpanel');
    panels.chats.setAttribute('aria-labelledby', tabButtons[0].id);
  }
  if (changed && landing.scrollTop !== scrollTop) landing.scrollTop = scrollTop;
  updateScrollEdge();
}

function syncAssistantList() {
  const libraryWasPinned = landing.hasAttribute('data-eck-library-pinned');
  stack.finishEntry();
  stack.reset();
  if (!usesAssistantList()) stack.refreshLayout();
  selectTab('chats');
  renderLibrary();
  if (variant === 'target' && libraryWasPinned) landing.scrollTop = libraryScrollTop();
  updateScrollEdge();
}

function scrollToChats() {
  selectTab('chats');
  const top = libraryScrollTop();
  (usesAssistantList() ? chatHeading : tabButtons[0]).focus({ preventScroll: true });
  landing.scrollTo({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

function scrollToMvpChats() {
  if (!isMvpButtons() || isMvpWithoutThreads() || !landing.clientHeight || !stage.matches('.is-spotlight:not(.is-subview)')) return false;
  const section = mvpChatPanel;
  const clearance = parseFloat(getComputedStyle(landing).scrollPaddingTop) +
    parseFloat(getComputedStyle(section).scrollMarginTop);
  mvpChatHeading.focus({ preventScroll: true });
  landing.scrollTo({ top: Math.max(0, section.offsetTop - clearance), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  return true;
}

function unreadDot(unread, label) {
  return unread ? `<i class="final-eck-unread" role="img" aria-label="${label}"></i>` : '';
}

function libraryRow(target, id, title, preview, kind, unread) {
  return `<button type="button" class="final-eck-chat" data-eck-${target}="${escape(id)}">
    <span class="final-eck-chat-icon">${icon(threadGlyphs[kind])}</span>
    <span class="final-eck-chat-copy"><span class="final-eck-chat-title">${escape(title)}</span><span class="final-eck-chat-preview">${escape(preview)}</span></span>
    ${unreadDot(unread, target === 'task' ? 'Есть новый результат' : 'Есть непрочитанное')}
  </button>`;
}

function taskRow(task, record) {
  const reminder = record?.reminder;
  const title = reminder?.title || task.title;
  const schedule = [reminder?.repeat || task.repeat, reminder?.day, reminder?.time || task.time].filter(Boolean).join(' · ');
  const preview = schedule || (reminder?.phase === 'saved' ? 'Расписание не задано' : 'Продолжите настройку задачи');
  return libraryRow('task', task.id, title, preview, 'task', record?.unread);
}

function messagePreview(record) {
  const message = record.messages.at(-1);
  if (!message?.help) return message?.text || record.draft;
  const fragment = document.createElement('template');
  fragment.innerHTML = message.text;
  return fragment.content.textContent.trim();
}

function customRecords(records) {
  return records.filter(record => record.id !== assistantThreadId && !record.id.startsWith('sample-') && !record.id.startsWith(examplePrefix) && !record.id.startsWith('final-eck-mvp-') && !digests.some(([id]) => id === record.taskId));
}

function isDemoTask(record) {
  return taskExamples.some(task => task.id === record.id);
}

// Both builds use the same thread IDs, order and previews.
function chatRows(records = customRecords(store.list())) {
  const row = record => ({
    id: record.id, title: record.title, preview: messagePreview(record),
    kind: ui.threadKind(record), unread: record.unread
  });
  const recent = records.filter(record =>
    (!isDemoTask(record) || record.taskRun) && (record.messages.length || record.draft)
  ).map(row);
  const samples = examples.map((_, index) => store.get(examplePrefix + index)).filter(Boolean).map(row);
  const reports = digests.flatMap(([id, title, preview, unread]) => {
    const record = regular.taskRecord(id);
    return record ? [{ id: record.id, title, preview, kind: 'task', unread: unread && record.unread }] : [];
  });
  return [...recent, ...samples, ...reports];
}

function renderLibrary() {
  const records = store.list();
  const newRecords = customRecords(records);
  panels.chats.innerHTML = chatRows(newRecords).map(({ id, title, preview, kind, unread }) =>
    libraryRow('thread', id, title, preview, kind, unread)
  ).join('');

  if (usesAssistantList()) return;
  const newTasks = newRecords.filter(record => !isDemoTask(record) && (record.reminder || record.type === 'regular'))
    .map(record => taskRow(record, record));
  const demoTasks = taskExamples.filter(task => regular.hasTask(task.id) && !store.wasDeleted(task.id))
    .map(task => taskRow(task, regular.taskRecord(task.id)));
  panels.tasks.innerHTML = [...newTasks, ...demoTasks].join('');
  panels.insights.innerHTML = libraryInsights.map(({ id, headline, description }, index) => {
    const unread = index === 0 && !records.some(record => record.insightKey === `final-eck-${balanceInsight.id}`);
    return libraryRow('insight', id, headline, description, 'insight', unread);
  }).join('');
}

function openTask(id) {
  const existing = regular.taskRecord(id);
  if (existing) {
    ui.openSavedThread(existing.id);
    return;
  }
  const task = taskExamples.find(example => example.id === id && id !== 'yuan');
  if (!task) return;
  const record = store.create(task.title, 'regular', task.id);
  store.update(record.id, { reminder: {
    phase: 'saved', title: task.title, repeat: task.repeat, time: task.time,
    bodyInstruction: task.description, instruction: task.description
  } });
  store.append(record.id, 'assistant', `${task.description}. Расписание — ${task.repeat.toLowerCase()} в ${task.time} по Москве.`, false);
  ui.openSavedThread(record.id);
}

store.seed(examples.map(([title]) => title), examples.map(([, preview]) => preview), examplePrefix);
selectTab('chats');
renderLibrary();

let renderQueued = false;
window.addEventListener('spotlight-hub:threads-changed', () => {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    renderLibrary();
    if (variant === 'mvp') renderMvpChats();
  });
});

const actions = {
  close: ui.dismiss,
  chats: () => {
    if (variant !== 'mvp') scrollToChats();
    else if (isMvpWithoutThreads()) ui.openEckMvpHistory();
    else if (!scrollToMvpChats()) ui.openEckMvpChats();
  },
  compose: ui.openChat
};

function openLandingThread(change, button) {
  const motion = window.SpotlightNativeNavigation;
  if (variant === 'target' && motion?.openEckThreadFromHome) {
    return motion.openEckThreadFromHome(change, button);
  }
  return change();
}

function openAssistantThread() {
  const record = store.get(assistantThreadId) || store.create(assistantTitle, 'assistant', assistantThreadId);
  const reports = stackInsights.filter(insight => !record.messages.some(message => message.reportTopic === insight.id));
  if (reports.length || record.title !== assistantTitle) {
    const messages = reports.map(insight => ({
      kind: 'assistant',
      text: `<h2>${escape(insight.headline)}</h2>${insight.news.map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}`,
      help: true,
      reportTopic: insight.id
    }));
    store.update(record.id, {
      title: assistantTitle,
      messages: [...messages, ...record.messages],
      proactiveFollowUps: stackInsights.flatMap(insight =>
        insight.followUps.map(followUp => ({ ...followUp, reportTopic: insight.id }))
      )
    });
  }
  ui.openSavedThread(record.id);
}

function handleEckClick(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const { eckAction, eckPrompt, eckTab, eckThread, eckTask, eckInsight } = button.dataset;
  if (eckAction) actions[eckAction]();
  else if (eckPrompt) ui.sendFromHome(eckPrompt, button);
  else if (eckTab) selectTab(eckTab);
  else if (button.hasAttribute('data-eck-open-assistant')) openLandingThread(openAssistantThread, button);
  else if (eckThread) openLandingThread(() => ui.openSavedThread(eckThread), button);
  else if (eckTask) openLandingThread(() => openTask(eckTask), button);
  else if (eckInsight) {
    const insight = libraryInsights.find(item => item.id === eckInsight);
    if (insight) openLandingThread(() => openStackInsight(ui, insight), button);
  }
}
landing.addEventListener('click', handleEckClick);
focusedHero.addEventListener('click', handleEckClick);
dock.addEventListener('click', handleEckClick);
focusedHero.addEventListener('pointerdown', event => {
  // Let the action run before native focus moves away and shifts the chip.
  if (event.button === 0 && event.target.closest('.final-eck-chip')) event.preventDefault();
});

landing.querySelector('.final-eck-tabs').addEventListener('keydown', event => {
  const index = tabs.findIndex(([id]) => id === activeTab);
  const offsets = { ArrowLeft: -1, ArrowRight: 1, Home: -index, End: tabs.length - 1 - index };
  if (!Object.hasOwn(offsets, event.key)) return;
  event.preventDefault();
  const next = (index + offsets[event.key] + tabs.length) % tabs.length;
  selectTab(tabs[next][0]);
  tabButtons[next].focus({ preventScroll: true });
});

const entry = mountEckEntry({
  hero, focusedHero, stage, shell, landing, chatView, stack, reducedMotion,
  getVariant: () => variant, usesAssistantList,
  resetHome() {
    landing.scrollTop = 0;
    pendingScroll = undefined;
    selectTab('chats');
    homeChips.scrollLeft = 0;
  },
  updateHome() {
    restoreVariantScroll();
    updateDock();
  }
});

window.SpotlightEckLanding = {
  syncGradient: entry.syncGradient,
  chatRows,
  renderInsightChart,
  scrollToChats,
  scrollToMvpChats,
  restoreTargetLanding() {
    if (!usesAssistantList()) stack.reset({ preserveScroll: true });
    updateScrollEdge();
  }
};
syncVariant();
window.addEventListener('spotlight-hub:eck-variant', syncVariant);
window.addEventListener('spotlight-hub:eck-assistant-list', syncAssistantList);
window.addEventListener('spotlight-hub:eck-display', syncMvpDisplay);
window.addEventListener('spotlight-hub:eck-threads', syncMvpDisplay);
window.addEventListener('spotlight-hub:eck-stories', syncMvpStories);
new ResizeObserver(() => updateScrollEdge()).observe(landing);
