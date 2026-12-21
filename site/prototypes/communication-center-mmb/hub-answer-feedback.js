/* Feedback assets extracted from Sptl.fig, 133:691/711/714. */
(function () {
  'use strict';
  var base = new URL('.', document.currentScript.src);
  var icons = {
    'thumb-up': 'assets/figma/feedback/thumb-up.svg',
    'thumb-down': 'assets/figma/feedback/thumb-down.svg',
    'copy': 'assets/figma/feedback/copy.svg'
  };
  var labels = {'thumb-up': 'Полезный ответ', 'thumb-down': 'Неполезный ответ', copy: 'Копировать ответ'};
  var finalEck = document.documentElement.hasAttribute('data-eck-final');
  var chat = document.getElementById('chatView');
  var messages = document.getElementById('chatMessages');
  var toast = document.createElement('div');
  toast.className = 'hub-feedback-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.getElementById('stage').appendChild(toast);
  var hideTimer, navigationVersion=0;
  window.addEventListener('spotlight-hub:navigation',function(){navigationVersion++;});
  function hide(){clearTimeout(hideTimer);toast.classList.remove('is-visible');}
  toast.addEventListener('click',hide);
  window.addEventListener('spotlight-hub:navigation',hide);
  function notify(text, rating = false) {
    toast.classList.toggle('is-rating', finalEck && rating);
    clearTimeout(hideTimer);
    toast.textContent = text;
    toast.classList.add('is-visible');
    window.SpotlightDialogControls?.update();
    hideTimer = setTimeout(hide, finalEck && rating ? 1800 : 5000);
  }
  window.addEventListener('spotlight-hub:toast',function(event){notify(event.detail);});

  function actionButton(action) {
    var button = document.createElement('button');
    button.type = 'button';
    button.dataset.feedback = action;
    button.setAttribute('aria-label', labels[action]);
    if (action !== 'copy') button.setAttribute('aria-pressed', 'false');
    var icon = document.createElement('img');
    icon.alt = '';
    icon.src = new URL(icons[action], base).href;
    button.appendChild(icon);
    return button;
  }

  function attachTouchFeedback(row) {
    if (!window.SpotlightEckTapHaptic) return;
    row.querySelectorAll('button[data-feedback]').forEach(function (button) {
      if (!Object.hasOwn(labels, button.dataset.feedback) || button.parentElement.classList.contains('eck-answer-tap')) return;
      var area = document.createElement('span');
      area.className = 'eck-answer-tap';
      button.replaceWith(area);
      area.append(button);
      window.SpotlightEckTapHaptic(area, function () { activateAnswerAction(button, true); });
    });
  }

  function sync() {
    if (finalEck && chat.classList.contains('is-contact')) return;
    messages.querySelectorAll('.chat-message.assistant:not(.is-loading)').forEach(prepare);
  }

  function prepare(answer) {
    if (finalEck && answer.querySelector('.experiment-operator-message,.experiment-operator-wait')) return;
    var followups = answer.querySelector('.detail-actions,.hub-insight-prompts');
    var feedback = answer.querySelector('.hub-answer-feedback');
    if (feedback) {
      // A generated statement already has its own voting and download controls.
      if (finalEck && !feedback.querySelector('[data-feedback="copy"]')) {
        var download = feedback.querySelector('[data-statement-download]');
        feedback.insertBefore(actionButton('copy'), download);
      }
      attachTouchFeedback(feedback);
      return;
    }
    if (!finalEck && !followups?.querySelector('button')) return;
    var row = document.createElement('div');
    row.className = 'hub-answer-feedback';
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Оценка ответа');
    ['thumb-up', 'thumb-down', 'copy'].forEach(function (action) { row.append(actionButton(action)); });
    if (followups) followups.before(row);
    else answer.append(row);
    attachTouchFeedback(row);
  }

  // Reserve the action row before the reveal measures the finished answer.
  if (finalEck) window.SpotlightAnswerFeedback = { prepare };

  function copyWithSelection(text) {
    var previousFocus = document.activeElement;
    var selection = document.getSelection();
    var ranges = Array.from({length: selection?.rangeCount || 0}, function (_, index) {
      return selection.getRangeAt(index).cloneRange();
    });
    var field = document.createElement('textarea');
    field.readOnly = true;
    field.value = text;
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;font-size:16px';
    document.body.append(field);
    try {
      field.focus({preventScroll: true});
      field.select();
      field.setSelectionRange(0, field.value.length);
      return document.execCommand('copy');
    } finally {
      field.remove();
      if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll: true});
      if (ranges.length) {
        selection.removeAllRanges();
        ranges.forEach(function (range) { selection.addRange(range); });
      }
    }
  }

  async function copyAnswer(answer) {
    var copy = answer.cloneNode(true);
    copy.querySelectorAll('.hub-answer-feedback,.detail-actions,.hub-insight-prompts,[aria-hidden="true"]').forEach(function (node) { node.remove(); });
    // Keep explicit line breaks and separate blocks without copying action labels.
    copy.querySelectorAll('br').forEach(function (node) { node.replaceWith('\n'); });
    copy.querySelectorAll('dt').forEach(function (node) { node.append(': '); });
    copy.querySelectorAll('p,h1,h2,h3,li,dd,.hub-file-name').forEach(function (node) { node.append('\n\n'); });
    var text = copy.textContent.trim();
    if (!text) return false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) { /* Try the fallback for a blocked Clipboard API or local HTTP. */ }
    }
    return copyWithSelection(text);
  }

  function emitAnswerHaptic(kind, trusted) {
    if (finalEck && trusted && !document.hidden && chat.matches('.is-active:not(.is-contact)')) {
      window.dispatchEvent(new CustomEvent('spotlight-hub:chat-feedback', {detail: kind}));
    }
  }

  async function activateAnswerAction(button, trusted) {
    var row = button?.closest('.hub-answer-feedback');
    if (!row || button.disabled || !Object.hasOwn(labels, button.dataset.feedback)) return;
    if (button.dataset.feedback === 'copy') {
      var requestVersion=navigationVersion;
      var copied = false;
      try {
        copied = await copyAnswer(button.closest('.chat-message'));
      } catch (_) {}
      if (requestVersion !== navigationVersion) return;
      if (copied) emitAnswerHaptic('answer-copied', trusted);
      notify(copied ? 'Ответ скопирован' : 'Не удалось скопировать ответ');
    } else {
      var selected = button.getAttribute('aria-pressed') !== 'true';
      row.querySelectorAll('[aria-pressed]').forEach(function (node) { node.setAttribute('aria-pressed',String(node === button && selected)); });
      if (selected) {
        notify('Спасибо за оценку!', true);
        emitAnswerHaptic('answer-rated', trusted);
      } else if (toast.classList.contains('is-rating')) hide();
    }
  }

  messages.addEventListener('click', function (event) {
    activateAnswerAction(event.target.closest('button[data-feedback]'), event.isTrusted);
  });
  new MutationObserver(sync).observe(messages,{childList:true,subtree:true});
  sync();
})();
