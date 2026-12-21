import { mvpButtonsMarkup } from './final-eck-mvp-buttons.js?v=eck-call-half-20261207';

const stories = [
  ['Налог на прибыль: что нового в 2027', 'assets/figma/final-eck/mvp-story-tax.png', ['Налог', 'на прибыль:', 'что нового', 'в 2027']],
  ['Изменение ключевой ставки', 'assets/figma/final-eck/mvp-story-summit.png'],
  ['Аналитика расходов в апреле', 'assets/figma/final-eck/mvp-story-expenses.png', ['Аналитика', 'расходов', 'в апреле']],
  ['Через три дня платеж по кредиту', 'assets/figma/final-eck/mvp-story-tax.png', ['Через три', 'дня платеж', 'по кредиту']]
];

export const storiesMarkup = `
  <ul class="final-eck-mvp-stories" role="list" aria-label="Сторис" tabindex="0">
    ${stories.map(([label, cover, lines]) => `
      <li class="final-eck-mvp-story">
        <span class="final-eck-mvp-story-cover">
          <img src="${cover}" alt="${label}" loading="lazy" draggable="false">
          ${lines ? `<span class="final-eck-mvp-story-caption" aria-hidden="true">${lines.join('<br>')}</span>` : ''}
        </span>
      </li>`).join('')}
  </ul>`;

export const mvpChipsMarkup = `
  <button type="button" class="final-eck-chip" data-eck-prompt="Расскажи про тариф">Расскажи про тариф</button>
  <button type="button" class="final-eck-chip" data-eck-prompt="Покажи реквизиты">Покажи реквизиты</button>
  <button type="button" class="final-eck-chip" data-eck-prompt="Скачать выписку">Скачай выписку</button>`;

export function enableChipDrag(...rails) {
  for (const rail of rails) {
    let drag;
    rail.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.pointerType === 'touch' || rail.scrollWidth <= rail.clientWidth) return;
      drag = {
        pointer: event.pointerId,
        startX: event.clientX,
        scale: rail.getBoundingClientRect().width / rail.clientWidth,
        startScroll: rail.scrollLeft
      };
    });
    rail.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.pointer) return;
      const distance = event.clientX - drag.startX;
      if (!rail.hasPointerCapture(event.pointerId)) {
        if (Math.abs(distance) < 6) return;
        rail.setPointerCapture(event.pointerId);
        rail.setAttribute('data-dragging', '');
      }
      rail.scrollLeft = drag.startScroll - distance / drag.scale;
    });
    const stopDrag = event => {
      if (event.pointerId !== drag?.pointer) return;
      drag = undefined;
      rail.removeAttribute('data-dragging');
    };
    rail.addEventListener('pointerup', stopDrag);
    rail.addEventListener('pointercancel', stopDrag);
    rail.addEventListener('lostpointercapture', stopDrag);
    rail.addEventListener('pointerleave', event => {
      if (!rail.hasPointerCapture(event.pointerId)) stopDrag(event);
    });
  }
}

const chevron = '<img src="assets/figma/2026-09-29/chevron-section.svg" alt="">';
export function sectionsMarkup(ui) {
  return `
    <div class="final-eck-mvp-sections" data-eck-motion-section="mvp-library">
      ${mvpButtonsMarkup}
      <section class="final-eck-mvp-panel final-eck-mvp-support" id="eck-mvp-support" aria-label="Поддержка" hidden>
        <div class="final-eck-mvp-rows">${ui.eckMvpSupportRow()}</div>
      </section>
      <section class="final-eck-mvp-panel" id="eck-mvp-chats" aria-labelledby="eck-mvp-chats-title">
        <h2 class="final-eck-mvp-panel-title" id="eck-mvp-chats-title" tabindex="-1">
          <button type="button" data-open-chats aria-controls="directoryView">АИ-Чаты ${chevron}</button>
        </h2>
        <div class="final-eck-mvp-rows" data-eck-mvp-chat-rows></div>
      </section>
      <section class="final-eck-mvp-panel" aria-labelledby="eck-mvp-calls-title" data-eck-mvp-list-section>
        <h2 class="final-eck-mvp-panel-title" id="eck-mvp-calls-title">Звонок</h2>
        <div class="final-eck-mvp-rows">${ui.eckMvpCallRows()}</div>
      </section>
      <button type="button" class="eck-mvp-simple-link" data-open-managers aria-controls="directoryView">
        <span class="eck-mvp-row-icon"><img src="assets/figma/final-eck/mvp-button-manager.svg" alt=""></span>
        <span class="eck-mvp-row-title">Менеджеры</span>
      </button>
      <button type="button" class="eck-mvp-simple-link" data-eck-mail-folders aria-controls="directoryView">
        <span class="eck-mvp-row-icon"><img src="assets/figma/final-eck/mvp-button-mail.svg" alt=""></span>
        <span class="eck-mvp-row-title">Письма</span>
      </button>
      <section class="final-eck-mvp-panel final-eck-mvp-managers" aria-labelledby="eck-mvp-managers-title" data-eck-mvp-list-section>
        <h2 class="final-eck-mvp-panel-title" id="eck-mvp-managers-title">
          <button type="button" data-open-managers aria-controls="directoryView">Менеджеры ${chevron}</button>
        </h2>
        <div class="final-eck-mvp-rows">${ui.eckMvpManagerRows()}</div>
      </section>
      <section class="final-eck-mvp-panel" aria-labelledby="eck-mvp-letters-title" data-eck-mvp-list-section>
        <h2 class="final-eck-mvp-panel-title" id="eck-mvp-letters-title">Письма</h2>
        <div class="final-eck-mvp-rows final-eck-mvp-letters">${ui.eckMvpMailFolderRows()}</div>
      </section>
    </div>`;
}

export const dockMarkup = `
  <button type="button" class="final-eck-mvp-dock" data-eck-action="compose" hidden>
    <img src="assets/figma/final-eck/paperclip.svg" alt="">
    <span>Спросите что угодно</span>
  </button>`;
