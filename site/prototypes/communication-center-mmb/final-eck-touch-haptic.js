(function () {
  'use strict';

  if (!document.documentElement.hasAttribute('data-eck-final') ||
      new URLSearchParams(location.search).get('haptic') === 'off' ||
      !/\biPhone\b/.test(navigator.userAgent) ||
      !('switch' in HTMLInputElement.prototype) ||
      window.webkit?.messageHandlers?.eckHaptics ||
      typeof navigator.vibrate === 'function') return;

  function makeSwitch() {
    // The label forwards a trusted tap while leaving pan gestures to the scroll view.
    const label = document.createElement('label');
    label.className = 'eck-safari-tap';
    label.setAttribute('aria-hidden', 'true');

    const control = document.createElement('input');
    control.type = 'checkbox';
    control.setAttribute('switch', '');
    control.tabIndex = -1;
    label.append(control);

    return label;
  }

  window.SpotlightEckTapHaptic = function (parent, activate) {
    const label = makeSwitch();
    const control = label.firstElementChild;
    label.addEventListener('click', event => {
      event.stopPropagation();
      if (!event.isTrusted) event.preventDefault();
    });
    control.addEventListener('change', event => {
      if (event.isTrusted) activate();
    });

    parent.append(label);
    return label;
  };
  // The physical switch has already pulsed when the send handler runs.
  let directSend = false;
  window.SpotlightEckDirectSend = function (send) {
    directSend = true;
    try { send(); } finally { directSend = false; }
  };
  window.SpotlightEckSendTap = function (button) {
    if (!button || button.querySelector('.eck-safari-tap')) return;
    button.classList.add('eck-send-tap');
    window.SpotlightEckTapHaptic(button, () => window.SpotlightEckDirectSend(() => button.click()));
  };
  window.SpotlightEckSendTap(document.getElementById('contactSend'));

  // Keep the original dashboard click (including the gesture used for focus).
  // Only the switch's forwarded click should stop here.
  for (const id of ['entrySpotlight', 'entrySearch']) {
    const button = document.getElementById(id);
    if (!button) continue;
    const label = makeSwitch();
    label.firstElementChild.addEventListener('click', event => event.stopPropagation());
    // The tab caption is updated via lastChild when switching variants.
    button.prepend(label);
  }

  // Older WebKit can provide feedback from a label activation without a tap.
  // Newer versions may silently ignore it. Never generate a tap on a real action.
  const reply = makeSwitch();
  reply.className = 'eck-reply-pulse';
  reply.addEventListener('click', event => event.stopPropagation());
  document.body.append(reply);
  window.addEventListener('spotlight-hub:chat-feedback', event => {
    if (document.hidden) return;
    if (event.detail === 'assistant' || (event.detail === 'user' && !directSend)) reply.click();
  });
})();
