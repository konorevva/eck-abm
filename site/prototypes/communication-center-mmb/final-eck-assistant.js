export function mountAssistantRow(before, preview) {
  const panel = document.createElement('section');
  panel.className = 'eck-assistant final-eck-mvp-panel final-eck-mvp-support';
  panel.setAttribute('aria-labelledby', 'eck-assistant-title');
  panel.innerHTML = `
    <button type="button" class="eck-mvp-row" data-eck-open-assistant aria-controls="chatView"
      aria-labelledby="eck-assistant-title" aria-describedby="eck-assistant-preview">
      <span class="eck-mvp-row-icon" aria-hidden="true"><span class="eck-assistant-mascot"></span></span>
      <span class="eck-mvp-row-copy">
        <span class="eck-mvp-row-title" id="eck-assistant-title">АИ-Ассистент</span>
        <span class="eck-mvp-row-preview" id="eck-assistant-preview"></span>
      </span>
    </button>`;
  panel.querySelector('#eck-assistant-preview').textContent = preview;
  before.before(panel);
}
