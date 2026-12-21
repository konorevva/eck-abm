const managers = ['Менеджеры', 'assets/figma/final-eck/mvp-button-manager.svg', 'data-open-managers aria-controls="directoryView"'];
const call = ['Звонок', 'assets/figma/final-eck/mvp-button-call.svg', 'data-open-call aria-haspopup="dialog"'];
const mvpActions = [
  ['Поддержка', 'assets/figma/final-eck/mvp-button-support.svg', 'data-contact-chat="support"'],
  managers,
  call,
  ['Письма', 'assets/figma/final-eck/mvp-button-mail.svg', 'data-eck-mail-folders']
];
const targetActions = [
  managers,
  call,
  ['Уведомления', 'assets/figma/final-eck/bell.svg', 'class="hub-reminder-action" aria-controls="directoryView"']
];

function buttonsMarkup(actions, attributes) {
  return `
  <section class="final-eck-shortcuts final-eck-mvp-buttons" ${attributes} aria-label="Связь с банком">
    ${actions.map(([label, icon, action]) => `
      <button type="button" ${action}>
        <img src="${icon}" alt="">
        <span>${label}</span>
      </button>`).join('<span class="final-eck-mvp-button-divider" aria-hidden="true"></span>')}
  </section>`;
}

export const mvpButtonsMarkup = buttonsMarkup(mvpActions, 'data-eck-mvp-buttons hidden');
export const targetButtonsMarkup = buttonsMarkup(targetActions, 'data-eck-target-buttons');
