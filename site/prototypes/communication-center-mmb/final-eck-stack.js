import { stackInsights, weeklyBalances, openStackInsight } from './final-eck-insights.js?v=eck-preview-20261214e';

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (from, to, progress) => from + (to - from) * progress;
const cardGap = 8;

export function mountInsightStack(before, ui, openLandingThread) {
  const landing = before.closest('.final-eck');
  const stage = landing.closest('#stage');
  const root = document.documentElement;
  const controls = landing.querySelector('.final-eck-controls');
  const stack = document.createElement('section');
  stack.className = 'eck-stack';
  stack.setAttribute('aria-label', 'Финансовые показатели');
  stack.innerHTML = `
    <div id="eck-stack-cards">
      ${stackInsights.map(({ value, headline, previewHeadline = headline, description, followUps }, index) => `<article class="eck-stack-card">
        <div class="eck-stack-face">
          <div class="eck-stack-value">${index === 0
            ? `<span class="eck-stack-counter" aria-hidden="true"><span class="eck-stack-counter-digits">${weeklyBalances.at(-1)}</span> 000 ₽</span><span class="eck-stack-counter-label">${value}</span>`
            : value}</div>
          ${index === 0 ? '<img class="eck-stack-graph" src="assets/figma/final-eck/revenue-graph.svg?v=eck-soft-revenue-20261207" width="195" height="51" alt="">' : ''}
          <h2><button type="button" class="eck-stack-news" data-card="${index}" aria-label="${previewHeadline}">${previewHeadline}</button></h2>
          <p>${description}</p>
        </div>
        <div class="eck-stack-actions">
          ${followUps.map(({ question }, action) => `<button type="button" class="eck-stack-action" data-card="${index}" data-action="${action}"><img src="assets/figma/final-eck/insight-action.svg" alt="">${question}</button>`).join('')}
        </div>
      </article>`).join('')}
    </div>`;
  before.before(stack);

  const counter = stack.querySelector('.eck-stack-counter-digits');
  const revenue = weeklyBalances.at(-1);
  const graph = stack.querySelector('.eck-stack-graph');
  const cards = [...stack.querySelectorAll('.eck-stack-card')];
  const faces = cards.map(card => card.querySelector('.eck-stack-face'));
  const firstNews = faces[0].querySelector('.eck-stack-news');
  const actions = cards.map(card => card.querySelector('.eck-stack-actions'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let heights = [272, 272, 272];
  let cover = 201;
  let progress = 0;
  let animation = 0;
  let revenueFrame = 0;
  let animateScroll = false;
  let feedbackRevision = 0;
  const tapControl = window.SpotlightEckTapHaptic?.(stack, () => {
    if (progress === 0 && !animation) expandStack(true);
  });

  function cancelOpenFeedback() { feedbackRevision++; }

  for (const event of ['spotlight-hub:navigation', 'spotlight-hub:eck-variant', 'spotlight-hub:eck-assistant-list', 'pagehide']) {
    window.addEventListener(event, cancelOpenFeedback);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelOpenFeedback();
  });

  function setCollapsedControl() {
    firstNews.setAttribute('aria-label', `${stackInsights[0].headline}. Раскрыть стопку карточек`);
    firstNews.setAttribute('aria-controls', 'eck-stack-cards');
    firstNews.setAttribute('aria-expanded', 'false');
    if (tapControl) tapControl.hidden = false;
  }

  // The rear surfaces unfold into the second and third articles.
  function paint(value) {
    progress = value;
    stack.style.setProperty('--stack-progress', progress);
    const foldedY = [0, cover - 84, cover - 64];
    const foldedH = [cover, 93, 83];
    let expandedY = 0;
    for (const [i, card] of cards.entries()) {
      card.style.top = mix(foldedY[i], expandedY, progress) + 'px';
      card.style.height = mix(foldedH[i], heights[i], progress) + 'px';
      expandedY += heights[i] + cardGap;
    }
    stack.style.height = mix(cover + 19, expandedY - cardGap, progress) + 'px';
    const open = progress === 1;
    for (const [i, group] of actions.entries()) {
      if (group.inert !== !open) group.inert = !open;
      if (i > 0 && faces[i].inert !== !open) faces[i].inert = !open;
    }
  }

  const topInset = () => Math.max(controls.offsetHeight, parseFloat(getComputedStyle(landing).scrollPaddingTop) || 0);
  const stackScrollTop = () => Math.max(0, stack.offsetTop - topInset());

  function measure() {
    if (!landing.clientHeight || !stack.offsetWidth) return;
    stack.style.setProperty('--stack-progress', 0);
    cover = faces[0].offsetHeight;
    stack.style.setProperty('--stack-progress', 1);
    heights = faces.map((face, i) => face.offsetHeight + actions[i].offsetHeight);
    paint(progress);
  }
  setCollapsedControl();
  paint(0);
  measure();
  new ResizeObserver(measure).observe(landing, { box: 'border-box' });
  document.fonts.ready.then(measure);

  function paintRevenue(progress) {
    const value = String(Math.floor(mix(1, revenue, progress)));
    if (counter.firstChild.data !== value) counter.firstChild.data = value;
    graph.style.setProperty('--revenue-progress', progress);
  }

  function finishEntry() {
    cancelAnimationFrame(revenueFrame);
    revenueFrame = 0;
    stack.removeAttribute('data-revenue-entry-pending');
    paintRevenue(1);
  }

  function prepareEntry() {
    cancelAnimationFrame(revenueFrame);
    revenueFrame = 0;
    stack.setAttribute('data-revenue-entry-pending', '');
    paintRevenue(0);
  }

  function playEntry(opening) {
    if (reducedMotion.matches) {
      finishEntry();
      return;
    }
    stack.removeAttribute('data-revenue-entry-pending');
    function tick() {
      if (opening.playState === 'finished' || opening.playState === 'idle') {
        finishEntry();
        return;
      }
      const time = opening.effect.getComputedTiming().progress;
      if (time !== null) {
        paintRevenue(time * (1 + .2 * (1 - time)));
      }
      revenueFrame = requestAnimationFrame(tick);
    }
    revenueFrame = requestAnimationFrame(tick);
  }

  function expandStack(interactive) {
    if (tapControl) tapControl.hidden = true;
    firstNews.setAttribute('aria-expanded', 'true');
    const revision = feedbackRevision;

    const scrollTo = stackScrollTop();
    const startScroll = landing.scrollTop;
    const started = performance.now();
    const scrollDistance = Math.abs(scrollTo - startScroll);
    animateScroll = scrollDistance > 0;
    const scrollDuration = scrollDistance ? Math.min(450, 255 + scrollDistance * .34) : 0;
    const duration = reducedMotion.matches ? 0 : Math.max(240, scrollDuration);
    function tick(now) {
      const t = duration ? clamp((now - started) / duration) : 1;
      const eased = scrollDistance ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
      paint(eased);
      if (animateScroll) landing.scrollTop = mix(startScroll, scrollTo, eased);
      animation = t < 1 ? requestAnimationFrame(tick) : 0;
      if (!animation) {
        animateScroll = false;
        firstNews.setAttribute('aria-label', stackInsights[0].headline);
        firstNews.removeAttribute('aria-controls');
        firstNews.removeAttribute('aria-expanded');
        if (interactive && revision === feedbackRevision && !document.hidden && stack.isConnected &&
            stage?.matches('.is-spotlight:not(.is-subview)') &&
            root.dataset.eckVariant === 'target' && !root.hasAttribute('data-eck-assistant-list')) {
          window.dispatchEvent(new CustomEvent('spotlight-hub:chat-feedback', {detail: 'stack-opened'}));
        }
      }
    }
    tick(started);
  }

  // A new scroll takes over immediately, while the cards can finish resizing.
  const releaseScroll = () => { animateScroll = false; };
  landing.addEventListener('wheel', releaseScroll, { passive: true });
  landing.addEventListener('pointerdown', releaseScroll, { passive: true });
  stack.addEventListener('click', event => {
    const card = event.target.closest('.eck-stack-card');
    if (!card || animation) return;
    if (progress === 0) {
      expandStack(event.isTrusted);
      return;
    }
    const action = event.target.closest('.eck-stack-action');
    const insight = stackInsights[cards.indexOf(card)];
    const opener = action || card.querySelector('.eck-stack-news');
    openLandingThread(() => openStackInsight(ui, insight, action ? Number(action.dataset.action) : undefined), opener);
  });

  return {
    prepareEntry,
    playEntry,
    finishEntry,
    refreshLayout: measure,
    reset({ preserveScroll = false } = {}) {
      if (!progress && !animation) return;
      cancelOpenFeedback();
      cancelAnimationFrame(animation);
      animation = 0;
      releaseScroll();

      const keepPosition = preserveScroll && landing.clientHeight > 0;
      const oldHeight = stack.offsetHeight;
      const previousScroll = landing.scrollTop;
      const libraryTop = before.offsetTop - topInset();
      const returnFocus = keepPosition && stack.contains(document.activeElement);
      setCollapsedControl();
      paint(0);

      if (keepPosition && previousScroll >= libraryTop) {
        landing.scrollTop = previousScroll - (oldHeight - stack.offsetHeight);
      } else if (keepPosition && previousScroll > stackScrollTop()) {
        landing.scrollTop = stackScrollTop();
      }
      if (returnFocus) firstNews.focus({ preventScroll: true });
    }
  };
}
